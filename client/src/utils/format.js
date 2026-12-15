import { t, currentLocale } from '../i18n';

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const formatTime = (date) => new Date(date).toLocaleTimeString([currentLocale()], { hour: '2-digit', minute: '2-digit' });

/** "Today", "Yesterday", weekday, or date – used for separators and chat list */
export function dayLabel(date) {
  const d = new Date(date);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return t('time.today');
  if (sameDay(d, yesterday)) return t('time.yesterday');
  if (now - d < 6 * 864e5) return d.toLocaleDateString([currentLocale()], { weekday: 'long' });
  return d.toLocaleDateString([currentLocale()], { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

export function listTime(date) {
  if (!date) return '';
  const label = dayLabel(date);
  return label === 'Today' ? formatTime(date) : label;
}

export const isSameDay = (a, b) => sameDay(new Date(a), new Date(b));

export function lastSeenText(user) {
  if (!user) return '';
  if (user.isOnline) return t('time.online');
  if (!user.lastSeen) return '';
  return t('time.lastSeen', { day: dayLabel(user.lastSeen), time: formatTime(user.lastSeen) });
}

export function relativeTime(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return t('time.justNow');
  if (diff < 3600) return t('time.minAgo', { n: Math.floor(diff / 60) });
  if (sameDay(new Date(date), new Date())) return `${t('time.today')} · ${formatTime(date)}`;
  return `${dayLabel(date)} · ${formatTime(date)}`;
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s)+$/u;
export const isEmojiOnly = (text = '') => text.length <= 24 && EMOJI_ONLY.test(text) && /\p{Extended_Pictographic}/u.test(text);

export const initials = (name = '?') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

const COLORS = ['#e17076', '#7bc862', '#65aadd', '#a695e7', '#ee7aae', '#6ec9cb', '#faa774', '#d4a017', '#5c9ded', '#c0699f', '#00a884', '#8e6e5e'];
export function colorFor(seed = '') {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function messagePreview(m, meId) {
  if (!m) return '';
  if (m.deleted) return m.senderId === meId ? t('msg.youDeleted') : t('msg.deleted');
  switch (m.type) {
    case 'image': return `📷 ${m.text || t('msg.photo')}`;
    case 'video': return `🎥 ${m.text || t('msg.video')}`;
    case 'audio': return `🎵 ${t('msg.audio')}`;
    case 'voice': return `🎤 ${t('msg.voice')}${m.media?.duration ? ` (${formatDuration(m.media.duration)})` : ''}`;
    case 'document': return `📄 ${m.media?.fileName || t('msg.document')}`;
    case 'call': return callLabel(m.call, m.senderId === meId);
    default: return m.text;
  }
}

export function callLabel(call, outgoing) {
  if (!call) return t('call.default');
  const kind = call.callType === 'video' ? t('call.video') : t('call.voice');
  if (call.status === 'completed') return `${outgoing ? t('call.outgoing') : t('call.incoming')} · ${kind} · ${formatDuration(call.duration)}`;
  if (call.status === 'rejected') return outgoing ? t('call.declinedYou', { kind }) : t('call.declinedThem', { kind });
  if (call.status === 'busy') return outgoing ? t('call.busyYou') : t('call.missedThem', { kind });
  return outgoing ? `${t('call.outgoing')} · ${kind} · ${t('call.noAnswer')}` : t('call.missedThem', { kind });
}

/** Splits text into strings and link objects (no HTML injection – rendered by React). */
export function linkifyParts(text = '') {
  const parts = [];
  const re = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push({ href: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const mediaUrl = (u) => u || '';
