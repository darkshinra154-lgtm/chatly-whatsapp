#!/usr/bin/env node
/**
 * يترجم نصوص التطبيق من ملف المصدر العربي (client/src/i18n/ar.json) إلى كل لغات العالم.
 *
 * الاستخدام:
 *   npm run language               → يترجم كل اللغات الناقصة (يعيد استخدام الترجمات المحفوظة)
 *   npm run language -- --lang=fr  → لغة واحدة فقط
 *   npm run language -- --force    → إعادة ترجمة كل النصوص حتى الموجودة
 *   npm run language -- --list     → عرض حالة اللغات
 *
 * خدمة الترجمة: Google Translate (نقطة gtx المجانية) مع تحويل تلقائي إلى MyMemory عند الفشل.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'client', 'src', 'i18n', 'ar.json');
const LANGUAGES = path.join(ROOT, 'client', 'src', 'i18n', 'languages.json');
const OUT_DIR = path.join(ROOT, 'client', 'src', 'locales');

const args = process.argv.slice(2);
const force = args.includes('--force');
const listOnly = args.includes('--list');
const langArgs = args.filter((a) => a.startsWith('--lang=')).map((a) => a.split('=')[1]);

const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
const catalog = JSON.parse(fs.readFileSync(LANGUAGES, 'utf8'));
const targets = Object.keys(catalog).filter((c) => c !== 'ar');

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const readLocale = (code) => {
  const file = path.join(OUT_DIR, `${code}.json`);
  try {
    return { file, dict: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch {
    return { file, dict: {} };
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function googleTranslate(text, target, attempt = 1) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=${encodeURIComponent(target)}&dt=t&q=` +
    encodeURIComponent(text);
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChatlyLanguageTool/1.0)' } });
  if (res.status === 429 || res.status >= 500) throw new Error(`google ${res.status}`);
  if (!res.ok) throw new Error(`google ${res.status}`);
  const data = await res.json();
  const out = (data?.[0] || []).map((seg) => seg?.[0] || '').join('');
  if (!out.trim()) throw new Error('google empty');
  return out;
}

async function myMemoryTranslate(text, target) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ar|${encodeURIComponent(target)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`mymemory ${res.status}`);
  const data = await res.json();
  const out = data?.responseData?.translatedText || '';
  if (!out.trim() || /^MYMEMORY WARNING/i.test(out)) throw new Error('mymemory empty');
  return out;
}

async function translate(text, target) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await googleTranslate(text, target);
    } catch (err) {
      if (attempt === 3) {
        try {
          return await myMemoryTranslate(text, target);
        } catch (err2) {
          throw new Error(`both services failed for "${text.slice(0, 40)}": ${err.message} / ${err2.message}`);
        }
      }
      await sleep(400 * attempt * attempt);
    }
  }
}

async function translateLanguage(code) {
  const { file, dict } = readLocale(code);
  const keys = Object.keys(source);
  const missing = keys.filter((k) => force || !dict[k]);
  const done = keys.length - missing.length;
  console.log(`\n🌍 ${code} (${catalog[code]?.native || code}) — ${done}/${keys.length} موجود، ${missing.length} للترجمة`);
  if (!missing.length) {
    console.log('   ✅ مكتمل');
    return 0;
  }

  let ok = 0;
  const CONCURRENCY = 6;
  let index = 0;
  async function worker() {
    while (index < missing.length) {
      const key = missing[index++];
      const text = source[key];
      try {
        dict[key] = await translate(text, code);
        ok++;
        if (ok % 25 === 0) console.log(`   … ${ok}/${missing.length}`);
        await sleep(60); // احترام حدود الخدمة المجانية
      } catch (err) {
        console.warn(`   ⚠ ${key}: ${err.message}`);
        dict[key] = dict[key] || text; // fallback إلى النص العربي بدل المفتاح الخام
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const ordered = {};
  for (const k of keys) ordered[k] = dict[k];
  fs.writeFileSync(file, JSON.stringify(ordered, null, 2) + '\n');
  console.log(`   ✅ تم حفظ ${ok} نصًا في ${path.relative(ROOT, file)}`);
  return missing.length - ok;
}

const status = () => {
  console.log(`المصدر: client/src/i18n/ar.json (${Object.keys(source).length} نصًا)`);
  for (const code of ['ar', ...targets]) {
    const have = code === 'ar' ? Object.keys(source).length : Object.keys(source).filter((k) => readLocale(code).dict[k]).length;
    const total = Object.keys(source).length;
    const bar = '█'.repeat(Math.round((have / total) * 20)).padEnd(20, '░');
    console.log(`  ${code.padEnd(6)} ${catalog[code]?.native?.padEnd(18) || code.padEnd(18)} ${bar} ${have}/${total}`);
  }
};

if (listOnly) {
  status();
  process.exit(0);
}

const requested = langArgs.length ? langArgs.filter((c) => catalog[c] && c !== 'ar') : targets;
const invalid = langArgs.filter((c) => !catalog[c] || c === 'ar');
if (invalid.length) console.warn(`⚠ لغات غير معروفة: ${invalid.join(', ')} (قائمة اللغات في client/src/i18n/languages.json)`);

let failed = 0;
for (const code of requested) failed += await translateLanguage(code);
status();
if (failed > 0) {
  console.warn(`\n⚠ ${failed} نصًا فشلت ترجمتها (خُطّر التراجع إلى العربية). أعد تشغيل الأمر لإعادة المحاولة.`);
  process.exitCode = 1;
} else {
  console.log('\n✅ اكتملت ترجمة نصوص الموقع.');
}
