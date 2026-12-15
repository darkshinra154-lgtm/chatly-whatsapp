/**
 * JSON file database – a drop-in replacement for the Mongoose API surface this app uses.
 *
 * Every collection lives in its own pretty-printed file under DATA_DIR (default `server/data`):
 *   users.json · conversations.json · messages.json · statuses.json · notifications.json · calls.json · reports.json
 *
 * Supports: find/findOne/findById, create, exists, countDocuments, updateOne/updateMany,
 * deleteOne/deleteMany, findOneAndUpdate/findByIdAndUpdate, a small aggregate ($match/$group/$sum),
 * populate with nested populate, schema defaults, per-model document methods, and atomic writes.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const newId = () => crypto.randomBytes(12).toString('hex');
const isValidObjectId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v);
const clone = (v) => (v === undefined || v === null ? v : structuredClone(v));

function getPath(doc, dotted) {
  const parts = String(dotted).split('.');
  let cur = [doc];
  for (const part of parts) {
    const next = [];
    for (const item of cur) {
      if (Array.isArray(item)) {
        for (const el of item) if (el && typeof el === 'object' && part in el) next.push(el[part]);
      } else if (item && typeof item === 'object' && part in item) {
        next.push(item[part]);
      }
    }
    cur = next;
    if (!cur.length) return undefined;
  }
  return cur.length === 1 ? cur[0] : cur;
}

function setPath(doc, dotted, value) {
  const parts = String(dotted).split('.');
  let cur = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] === undefined || cur[parts[i]] === null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

const toTs = (v) => (v instanceof Date ? v.getTime() : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? Date.parse(v) : v);

function eq(a, b) {
  if (a === b) return true;
  if (a instanceof Date || b instanceof Date) return toTs(a) === toTs(b);
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (a && b && typeof a === 'object' && typeof b === 'object') return JSON.stringify(a) === JSON.stringify(b);
  return false;
}

function matchCond(value, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && Object.keys(cond).some((k) => k.startsWith('$'))) {
    for (const [op, arg] of Object.entries(cond)) {
      const inArray = Array.isArray(value);
      switch (op) {
        case '$eq': if (!matchCond(value, arg)) return false; break;
        case '$ne': if (inArray ? value.some((v) => eq(v, arg)) : eq(value, arg)) return false; break;
        case '$in': {
          const hit = inArray ? value.some((v) => arg.some((a) => eq(v, a))) : arg.some((a) => eq(value, a));
          if (!hit) return false;
          break;
        }
        case '$nin': {
          const hit = inArray ? value.some((v) => arg.some((a) => eq(v, a))) : arg.some((a) => eq(value, a));
          if (hit) return false;
          break;
        }
        case '$gt': if (!(toTs(value) > toTs(arg))) return false; break;
        case '$gte': if (!(toTs(value) >= toTs(arg))) return false; break;
        case '$lt': if (!(toTs(value) < toTs(arg))) return false; break;
        case '$lte': if (!(toTs(value) <= toTs(arg))) return false; break;
        case '$exists': if ((value !== undefined) !== Boolean(arg)) return false; break;
        case '$regex': if (value === undefined || value === null || !new RegExp(arg, cond.$options || '').test(String(value))) return false; break;
        case '$options': break;
        case '$all': if (!Array.isArray(value) || !arg.every((a) => value.some((v) => eq(v, a)))) return false; break;
        case '$elemMatch': if (!Array.isArray(value) || !value.some((el) => matchCond(el, arg))) return false; break;
        case '$not': if (matchCond(value, arg)) return false; break;
        default: throw new Error(`jsondb: unsupported operator ${op}`);
      }
    }
    return true;
  }
  if (Array.isArray(value)) return value.some((v) => eq(v, cond));
  return eq(value, cond);
}

function matches(doc, filter = {}) {
  for (const [k, cond] of Object.entries(filter)) {
    if (k === '$or') { if (!cond.some((c) => matches(doc, c))) return false; continue; }
    if (k === '$and') { if (!cond.every((c) => matches(doc, c))) return false; continue; }
    if (k === '$nor') { if (cond.some((c) => matches(doc, c))) return false; continue; }
    if (!matchCond(getPath(doc, k), cond)) return false;
  }
  return true;
}

function applyUpdate(doc, update) {
  const keys = Object.keys(update);
  if (keys.some((k) => k.startsWith('$'))) {
    for (const [op, arg] of Object.entries(update)) {
      for (const [field, value] of Object.entries(arg)) {
        const cur = getPath(doc, field);
        const asArray = Array.isArray(cur);
        if (op === '$set') setPath(doc, field, clone(value));
        else if (op === '$inc') setPath(doc, field, (Number(cur) || 0) + Number(value));
        else if (op === '$push') {
          const items = value && value.$each ? value.$each : [value];
          if (!asArray) setPath(doc, field, []);
          getPath(doc, field).push(...clone(items));
        } else if (op === '$addToSet') {
          if (!asArray) setPath(doc, field, []);
          const arr = getPath(doc, field);
          if (!arr.some((v) => eq(v, value))) arr.push(clone(value));
        } else if (op === '$pull') {
          if (asArray) setPath(doc, field, arr2filter(cur, value));
        } else if (op === '$unset') setPath(doc, field, undefined);
        else throw new Error(`jsondb: unsupported update ${op}`);
      }
    }
  } else {
    for (const [k, v] of Object.entries(update)) setPath(doc, k, clone(v));
  }
  return doc;
}

function arr2filter(arr, value) {
  return arr.filter((v) => (value && typeof value === 'object' && !Array.isArray(value) ? !eq(v, value) : !eq(v, value)));
}

function applySelect(doc, select) {
  if (!select) return doc;
  const fields = String(select).split(/\s+/).filter(Boolean);
  if (fields.some((f) => f.startsWith('+'))) return doc; // "+field" only re-includes hidden fields: jsondb stores everything
  if (!fields.includes('_id')) fields.push('_id'); // mongoose always keeps _id on projected docs
  const out = {};
  for (const f of fields) {
    const v = getPath(doc, f);
    if (v !== undefined) setPath(out, f, clone(v));
  }
  return out;
}

class Query {
  constructor(store, filter) {
    this.store = store;
    this.filter = filter;
    this._sort = null;
    this._limit = null;
    this._select = null;
    this._populate = [];
    this._lean = false;
    this._one = false;
  }
  sort(spec) { this._sort = spec; return this; }
  limit(n) { this._limit = n; return this; }
  select(s) { this._select = s; return this; }
  populate(spec) { this._populate.push(spec); return this; }
  lean() { this._lean = true; return this; }
  one() { this._one = true; return this; }

  async exec() {
    let docs = this.store.all().filter((d) => matches(d, this.filter));
    if (this._sort) {
      const entries = Object.entries(this._sort);
      docs = [...docs].sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = toTs(getPath(a, k));
          const bv = toTs(getPath(b, k));
          if (av !== bv) return (av > bv ? 1 : -1) * (dir < 0 ? -1 : 1);
        }
        return 0;
      });
    }
    if (this._limit != null) docs = docs.slice(0, this._limit);
    let views = docs;
    if (this._populate.length) {
      views = docs.map(clone); // populate works on detached copies: the stored documents keep raw ids
      for (const spec of this._populate) await this.store.populateDocs(views, spec);
    }
    const out = views.map((d) => (this._lean ? applySelect(clone(d), this._select) : this.store.wrap(d, this._select)));
    return this._one ? (out[0] || null) : out;
  }
  then(onOk, onErr) { return this.exec().then(onOk, onErr); }
  catch(onErr) { return this.exec().catch(onErr); }
  finally(onDone) { return this.exec().finally(onDone); }
}

class Store {
  constructor(name, { defaults, methods = {}, refs = {} } = {}) {
    this.name = name;
    this.defaults = defaults || (() => ({}));
    this.methods = methods;
    this.refs = refs;
    this.docs = [];
    this._loaded = false;
  }

  get file() { return path.join(DATA_DIR, `${this.name}.json`); }

  replace(doc) {
    const idx = this.docs.findIndex((d) => d._id === doc._id);
    if (idx === -1) this.docs.push(doc);
    else this.docs[idx] = doc;
    this._persist();
    return this.wrap(doc);
  }

  _load() {
    if (this._loaded) return;
    this._loaded = true;
    try {
      if (fs.existsSync(this.file)) {
        const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        this.docs = Array.isArray(parsed) ? parsed : parsed.docs || [];
      }
    } catch (err) {
      console.error(`jsondb: failed to load ${this.file}`, err.message);
      this.docs = [];
    }
  }

  /** Collapses populated ref values back to raw ids so the JSON files never store hydrated objects. */
  _collapseRefs(doc) {
    for (const key of Object.keys(this.refs)) {
      const parts = key.split('.');
      if (parts.length === 1) {
        const v = doc[key];
        if (Array.isArray(v)) doc[key] = v.map((x) => (x && typeof x === 'object' && x._id ? x._id : x));
        else if (v && typeof v === 'object' && v._id) doc[key] = v._id;
      } else {
        const cur = doc[parts[0]];
        const fix = (el) => {
          const v = el && el[parts[1]];
          if (v && typeof v === 'object' && v._id) el[parts[1]] = v._id;
        };
        if (Array.isArray(cur)) cur.forEach(fix);
        else if (cur && typeof cur === 'object') fix(cur);
      }
    }
  }

  _persist() {
    this._load();
    this.docs.forEach((d) => this._collapseRefs(d));
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ docs: this.docs }, null, 2));
    fs.renameSync(tmp, this.file);
  }

  all() {
    this._load();
    return this.docs;
  }

  wrap(data, select = null) {
    const store = this;
    return new Proxy(data, {
      get(target, prop) {
        if (prop === 'save') return async () => {
          target.updatedAt = new Date().toISOString();
          if (store.docs.includes(target)) store._persist();
          else store.replace(target); // detached (populated) copy: write it back whole
          return store.wrap(target);
        };
        if (prop === 'toObject' || prop === 'toJSON') return () => applySelect(clone(target), select);
        if (prop === 'set') return (p, v) => setPath(target, p, v);
        if (prop === 'deleteOne') return async () => store.deleteOne({ _id: target._id });
        if (prop === 'populate') return async (spec) => {
          const copy = clone(target);
          await store.populateDocs([copy], spec);
          return store.wrap(copy, select);
        };
        if (prop === '$__data') return target;
        if (store.methods[prop]) return (...args) => store.methods[prop](target, ...args);
        return target[prop];
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      },
      has(target, prop) {
        return prop in target || ['save', 'toObject', 'toJSON', 'set', 'deleteOne', 'populate'].includes(prop) || prop in store.methods;
      },
    });
  }

  async populateDocs(docs, spec) {
    if (!spec) return;
    const specs = Array.isArray(spec) ? spec : [spec];
    for (const s of specs) {
      if (typeof s === 'string') {
        for (const p of s.split(/\s+/).filter(Boolean)) await this._populatePath(docs, p, null, null);
      } else if (s.path) {
        await this._populatePath(docs, s.path, s.select, s.populate);
      }
    }
  }

  async _populatePath(docs, dotted, select, nested) {
    const parts = String(dotted).split('.');
    const head = parts[0];
    const ref = this.refs[dotted] || this.refs[head];
    if (!ref) return;
    const refStore = registry.get(ref);
    if (!refStore) return;
    const resolve = async (value) => {
      if (value === null || value === undefined) return value;
      if (Array.isArray(value)) {
        const out = [];
        for (const v of value) out.push(await resolve(v));
        return out;
      }
      if (typeof value !== 'string') return value; // already populated
      const found = refStore.all().find((d) => d._id === value);
      if (!found) return value;
      const wrapped = refStore.wrap(applySelect(clone(found), select));
      if (nested) {
        const ns = refStore;
        await ns.populateDocs([wrapped.$__data], nested);
      }
      return wrapped;
    };
    for (const doc of docs) {
      if (parts.length === 1) {
        doc[head] = await resolve(doc[head]);
      } else {
        const cur = doc[head];
        if (Array.isArray(cur)) for (const el of cur) el[parts[1]] = await resolve(el[parts[1]]);
        else if (cur && typeof cur === 'object') cur[parts[1]] = await resolve(cur[parts[1]]);
      }
    }
  }

  find(filter = {}) { return new Query(this, filter); }
  findOne(filter = {}) { return new Query(this, filter).limit(1).one(); }
  findById(id) { return this.findOne({ _id: id }); }

  async create(data = {}) {
    this._load();
    const now = new Date().toISOString();
    const doc = { ...this.defaults(), ...clone(data), _id: data._id || newId(), createdAt: data.createdAt || now, updatedAt: now };
    this.docs.push(doc);
    this._persist();
    return this.wrap(doc);
  }

  async exists(filter = {}) {
    this._load();
    const found = this.docs.find((d) => matches(d, filter));
    return found ? this.wrap(found) : null;
  }

  async countDocuments(filter = {}) {
    this._load();
    return this.docs.filter((d) => matches(d, filter)).length;
  }

  _matched(filter) {
    this._load();
    return this.docs.filter((d) => matches(d, filter));
  }

  async updateOne(filter, update) {
    const found = this._matched(filter)[0];
    if (!found) return { matchedCount: 0, modifiedCount: 0 };
    applyUpdate(found, update);
    found.updatedAt = new Date().toISOString();
    this._persist();
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async updateMany(filter, update) {
    const found = this._matched(filter);
    for (const doc of found) {
      applyUpdate(doc, update);
      doc.updatedAt = new Date().toISOString();
    }
    if (found.length) this._persist();
    return { matchedCount: found.length, modifiedCount: found.length };
  }

  async deleteOne(filter) {
    this._load();
    const idx = this.docs.findIndex((d) => matches(d, filter));
    if (idx === -1) return { deletedCount: 0 };
    this.docs.splice(idx, 1);
    this._persist();
    return { deletedCount: 1 };
  }

  async deleteMany(filter) {
    this._load();
    const keep = this.docs.filter((d) => !matches(d, filter));
    const deletedCount = this.docs.length - keep.length;
    if (deletedCount) {
      this.docs = keep;
      this._persist();
    }
    return { deletedCount };
  }

  async findOneAndUpdate(filter, update, opts = {}) {
    const found = this._matched(filter)[0];
    if (!found) return null;
    applyUpdate(found, update);
    found.updatedAt = new Date().toISOString();
    this._persist();
    return this.wrap(found);
  }

  async findByIdAndUpdate(id, update, opts = {}) {
    return this.findOneAndUpdate({ _id: id }, update, opts);
  }

  async aggregate(pipeline = []) {
    this._load();
    let rows = this.docs.slice();
    for (const stage of pipeline) {
      if (stage.$match) rows = rows.filter((d) => matches(d, stage.$match));
      else if (stage.$group) {
        const { _id, ...fields } = stage.$group;
        const groups = new Map();
        for (const doc of rows) {
          const key = typeof _id === 'string' && _id.startsWith('$') ? getPath(doc, _id.slice(1)) : _id;
          const k = JSON.stringify(key);
          if (!groups.has(k)) {
            const acc = { _id: key };
            for (const [field, spec] of Object.entries(fields)) {
              if (spec.$sum !== undefined) acc[field] = 0;
            }
            groups.set(k, acc);
          }
          const acc = groups.get(k);
          for (const [field, spec] of Object.entries(fields)) {
            if (spec.$sum !== undefined) acc[field] += spec.$sum === 1 ? 1 : Number(getPath(doc, String(spec.$sum).slice(1)) || 0);
          }
        }
        rows = [...groups.values()];
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        rows.sort((a, b) => {
          for (const [k, dir] of entries) if (a[k] !== b[k]) return (a[k] > b[k] ? 1 : -1) * (dir < 0 ? -1 : 1);
          return 0;
        });
      }
    }
    return rows;
  }

  syncIndexes() { return Promise.resolve(); }
}

const registry = new Map();

/** Defines a collection backed by `data/<file>.json`. */
function model(name, file, options = {}) {
  if (registry.has(name)) return registry.get(name);
  if (registry.has(file)) return registry.get(file);
  const store = new Store(file, options);
  registry.set(name, store);
  registry.set(file, store); // refs use the collection file name ("users"), callers use the model name ("User")
  return store;
}

async function connectDB(dir) {
  if (dir) DATA_DIR = dir;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return { dataDir: DATA_DIR };
}

async function disconnectDB() {
  for (const store of registry.values()) {
    if (store._loaded) store._persist();
  }
}

/** Empties every collection (used by the test harness). */
async function dropDatabase() {
  for (const store of registry.values()) {
    store.docs = [];
    if (fs.existsSync(store.file)) fs.rmSync(store.file, { force: true });
    store._loaded = false;
  }
}

module.exports = { model, connectDB, disconnectDB, dropDatabase, newId, isValidObjectId, DATA_DIR };
