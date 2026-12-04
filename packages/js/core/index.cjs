'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SPEC_VERSION = '1';
const EXTENSIONS = ['svg', 'webp', 'avif', 'png', 'jpg', 'jpeg', 'gif', 'ico', 'woff2', 'woff', 'css', 'json'];
const SEASON_ID = /^(?:default|[a-z0-9][a-z0-9-]{0,63})$/;
const ASSET_KEY = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
const MANIFEST_KEYS = new Set(['spec', 'id', 'name', 'description', 'version', 'extends', 'schedule', 'meta', 'assets', 'requiredAssets']);
const compare = (left, right) => left < right ? -1 : left > right ? 1 : 0;

class SeasonError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SeasonError';
    this.code = code;
  }
}

function fail(code, message) {
  throw new SeasonError(code, message);
}

function validateId(id) {
  if (typeof id !== 'string' || !SEASON_ID.test(id)) {
    fail('E_INVALID_ID', `Invalid season id ${String(id)}; use lowercase letters, digits, and hyphens.`);
  }
  return id;
}

function validateKey(key, context) {
  if (typeof key !== 'string' || key.startsWith('/') || key.includes('\\') || key.split('/').some(part => part === '.' || part === '..')) {
    fail('E_PATH_ESCAPE', `Unsafe logical asset key in ${context}; use a normalized relative key such as images/logo.`);
  }
  if (!ASSET_KEY.test(key)) {
    fail('E_MANIFEST_INVALID', `Invalid logical asset key in ${context}; use lowercase normalized path segments.`);
  }
  return key;
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function checkedRealPath(file, root, key) {
  let real;
  try {
    real = fs.realpathSync(file);
  } catch {
    return null;
  }
  if (!isInside(root, real)) {
    fail('E_PATH_ESCAPE', `Path ${key} resolves outside its season directory; remove the escaping symlink.`);
  }
  return fs.statSync(real).isFile() ? real : null;
}

function readJson(file, seasonId) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail('E_MANIFEST_INVALID', `Season ${seasonId} has invalid season.json: ${error.message}`);
  }
}

function validMonthDay(value) {
  if (typeof value !== 'string' || !/^\d{2}-\d{2}$/.test(value)) return false;
  const [month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(2000, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateManifest(manifest, id) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    fail('E_MANIFEST_INVALID', `Season ${id} manifest must be a JSON object.`);
  }
  const unknown = Object.keys(manifest).find(key => !MANIFEST_KEYS.has(key));
  if (unknown) fail('E_MANIFEST_INVALID', `Season ${id} has unknown manifest field ${unknown}.`);
  if (manifest.spec !== SPEC_VERSION) fail('E_SPEC_VERSION', `Season ${id} uses unsupported spec ${String(manifest.spec)}; use spec "${SPEC_VERSION}".`);
  if (manifest.id !== id) fail('E_MANIFEST_INVALID', `Season ${id} manifest id must match its directory.`);
  if (manifest.name !== undefined && typeof manifest.name !== 'string' && (!manifest.name || typeof manifest.name !== 'object' || Array.isArray(manifest.name) || Object.values(manifest.name).some(value => typeof value !== 'string'))) {
    fail('E_MANIFEST_INVALID', `Season ${id} name must be a string or a locale-to-string object.`);
  }
  if (manifest.name && typeof manifest.name === 'object' && Object.keys(manifest.name).length === 0) {
    fail('E_MANIFEST_INVALID', `Season ${id} name must contain at least one locale.`);
  }
  for (const field of ['description', 'version']) {
    if (manifest[field] !== undefined && typeof manifest[field] !== 'string') fail('E_MANIFEST_INVALID', `Season ${id} ${field} must be a string.`);
  }
  if (manifest.extends !== undefined && (typeof manifest.extends !== 'string' || !SEASON_ID.test(manifest.extends) || manifest.extends === id)) {
    fail('E_MANIFEST_INVALID', `Season ${id} has an invalid extends value.`);
  }
  if (id === 'default' && manifest.extends !== undefined) fail('E_MANIFEST_INVALID', 'The default season cannot extend another season.');
  if (id !== 'default' && manifest.requiredAssets !== undefined) fail('E_MANIFEST_INVALID', `requiredAssets is only permitted in default/season.json, not ${id}.`);
  if (manifest.schedule !== undefined) {
    const schedule = manifest.schedule;
    if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule)
      || Object.keys(schedule).some(key => !['start', 'end', 'priority'].includes(key))
      || !validMonthDay(schedule.start) || !validMonthDay(schedule.end)
      || (schedule.priority !== undefined && !Number.isInteger(schedule.priority))) {
      fail('E_MANIFEST_INVALID', `Season ${id} has an invalid schedule; use valid MM-DD dates and an integer priority.`);
    }
  }
  if (manifest.meta !== undefined && (!manifest.meta || typeof manifest.meta !== 'object' || Array.isArray(manifest.meta)
    || Object.values(manifest.meta).some(value => value !== null && !['string', 'number', 'boolean'].includes(typeof value)))) {
    fail('E_MANIFEST_INVALID', `Season ${id} meta must contain only simple JSON scalar values.`);
  }
  if (manifest.assets !== undefined) {
    if (!manifest.assets || typeof manifest.assets !== 'object' || Array.isArray(manifest.assets)) fail('E_MANIFEST_INVALID', `Season ${id} assets must be an object.`);
    for (const [key, target] of Object.entries(manifest.assets)) {
      validateKey(key, `${id}/season.json`);
      validateKey(target, `${id}/season.json`);
    }
  }
  if (manifest.requiredAssets !== undefined) {
    if (!Array.isArray(manifest.requiredAssets)) fail('E_MANIFEST_INVALID', `Season default requiredAssets must be an array.`);
    const unique = new Set();
    for (const key of manifest.requiredAssets) {
      validateKey(key, 'default/season.json');
      if (unique.has(key)) fail('E_MANIFEST_INVALID', `Season default requiredAssets contains duplicate ${key}.`);
      unique.add(key);
    }
  }
}

function loadSeasons(directory = 'seasons') {
  let root;
  try {
    root = fs.realpathSync(path.resolve(directory));
  } catch {
    fail('E_SEASON_NOT_FOUND', `Seasons directory ${directory} was not found; create it with a default/season.json.`);
  }
  const seasons = new Map();
  for (const entry of fs.readdirSync(root, {withFileTypes: true}).sort((a, b) => compare(a.name, b.name))) {
    const fullPath = path.join(root, entry.name);
    if (entry.isSymbolicLink()) {
      let real;
      try {
        real = fs.realpathSync(fullPath);
      } catch {
        fail('E_PATH_ESCAPE', `Season link ${entry.name} is broken; remove it or use a real directory.`);
      }
      if (!isInside(root, real)) fail('E_PATH_ESCAPE', `Season link ${entry.name} resolves outside the seasons directory.`);
      if (fs.statSync(real).isDirectory()) fail('E_MANIFEST_INVALID', `Symbolic season directory ${entry.name} is not supported; use a real directory.`);
      continue;
    }
    if (!entry.isDirectory()) continue;
    const id = validateId(entry.name);
    const manifestFile = path.join(fullPath, 'season.json');
    if (!fs.existsSync(manifestFile)) fail('E_MANIFEST_INVALID', `Season ${id} has no season.json manifest.`);
    checkedRealPath(manifestFile, fullPath, `${id}/season.json`);
    const manifest = readJson(manifestFile, id);
    validateManifest(manifest, id);
    seasons.set(id, {id, directory: fullPath, manifest});
  }
  if (!seasons.has('default')) fail('E_SEASON_NOT_FOUND', 'Required default season is missing; add seasons/default/season.json.');
  for (const id of seasons.keys()) makeChain(id, seasons);
  return {root, seasons};
}

function dayIndex(value) {
  const [month, day] = value.split('-').map(Number);
  return Math.floor((Date.UTC(2000, month - 1, day) - Date.UTC(2000, 0, 1)) / 86400000);
}

function scheduleLength(schedule) {
  const start = dayIndex(schedule.start);
  let end = dayIndex(schedule.end);
  if (end < start) end += 366;
  return end - start + 1;
}

function parseIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must use YYYY-MM-DD.');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must be a valid calendar date.');
  return value.slice(5);
}

function todayInTimezone(timeZone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date());
  } catch {
    fail('E_MANIFEST_INVALID', `APP_SEASON_TZ ${timeZone} is not a valid IANA timezone.`);
  }
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.month}-${values.day}`;
}

function chooseAutoSeason(env, seasons) {
  const day = env.APP_SEASON_DATE !== undefined
    ? parseIsoDate(env.APP_SEASON_DATE)
    : todayInTimezone(env.APP_SEASON_TZ || Intl.DateTimeFormat().resolvedOptions().timeZone);
  const current = dayIndex(day);
  const matching = [...seasons.values()].filter(({id, manifest}) => {
    if (id === 'default' || !manifest.schedule) return false;
    const {start, end} = manifest.schedule;
    const first = dayIndex(start);
    const last = dayIndex(end);
    return first <= last ? current >= first && current <= last : current >= first || current <= last;
  }).sort((left, right) => (right.manifest.schedule.priority ?? 0) - (left.manifest.schedule.priority ?? 0)
    || scheduleLength(left.manifest.schedule) - scheduleLength(right.manifest.schedule)
    || compare(left.id, right.id));
  return matching[0]?.id ?? 'default';
}

function selectSeason(env, seasons, explicitSeason) {
  let selected = explicitSeason ?? env.APP_SEASON ?? 'default';
  if (selected !== 'auto') validateId(selected);
  if (selected === 'auto') selected = chooseAutoSeason(env, seasons);
  if (!seasons.has(selected)) {
    if (env.APP_SEASON_STRICT === '0') {
      process.stderr.write(`Warning: season ${selected} not found; falling back to default.\n`);
      return 'default';
    }
    fail('E_SEASON_NOT_FOUND', `Season ${selected} was not found; add seasons/${selected} or set APP_SEASON to an installed season.`);
  }
  return selected;
}

function makeChain(active, seasons) {
  const chain = [];
  const seen = new Set();
  let id = active;
  while (true) {
    if (seen.has(id)) fail('E_EXTENDS_CYCLE', `Season inheritance contains a cycle at ${id}; remove one extends link.`);
    const season = seasons.get(id);
    if (!season) fail('E_SEASON_NOT_FOUND', `Season ${id} is referenced but missing; add its directory or change extends.`);
    chain.push(id);
    if (id === 'default') return chain;
    seen.add(id);
    id = season.manifest.extends ?? 'default';
  }
}

function findPhysicalFile(season, key, root, attempts) {
  for (const extension of EXTENSIONS) {
    const relative = `${key}.${extension}`;
    attempts.push(`${season.id}/${relative}`);
    const file = path.join(season.directory, `${key}.${extension}`);
    if (!fs.existsSync(file)) continue;
    const real = checkedRealPath(file, season.directory, relative);
    if (real) return path.relative(root, file).split(path.sep).join('/');
  }
  return null;
}

function resolveAsset(key, context) {
  validateKey(key, 'asset request');
  const attempts = [];
  for (const id of context.chain) {
    const season = context.seasons.get(id);
    const alias = season.manifest.assets?.[key] ?? key;
    validateKey(alias, `${id}/season.json`);
    const result = findPhysicalFile(season, alias, context.root, attempts);
    if (result) return result;
  }
  fail('E_ASSET_NOT_FOUND', `Asset ${key} was not found; tried ${attempts.join(', ')}.`);
}

function walkFiles(season, callback) {
  function walk(directory, relativeDirectory = '') {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => compare(a.name, b.name))) {
      const relative = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(file, relative);
      } else if (entry.isSymbolicLink()) {
        const real = checkedRealPath(file, season.directory, relative);
        if (real) callback(relative, file, true);
        else {
          let realPath;
          try {
            realPath = fs.realpathSync(file);
          } catch {
            fail('E_PATH_ESCAPE', `Broken symbolic link ${season.id}/${relative}; remove it or replace it with a file.`);
          }
          if (fs.statSync(realPath).isDirectory()) fail('E_MANIFEST_INVALID', `Symbolic directory ${season.id}/${relative} is not supported; use a real directory.`);
        }
      } else if (entry.isFile()) {
        callback(relative, file, false);
      }
    }
  }
  walk(season.directory);
}

function discoverDefaultKeys(defaultSeason) {
  const keys = new Set();
  walkFiles(defaultSeason, relative => {
    if (['season.json', 'tokens.css', 'theme.css'].includes(relative)) return;
    const extension = path.extname(relative).slice(1);
    if (!EXTENSIONS.includes(extension)) return;
    keys.add(validateKey(relative.slice(0, -(extension.length + 1)), `${defaultSeason.id}/${relative}`));
  });
  return [...keys].sort(compare);
}

function checkRequiredAssets(defaultSeason, root) {
  for (const key of defaultSeason.manifest.requiredAssets ?? []) {
    const attempts = [];
    if (!findPhysicalFile(defaultSeason, key, root, attempts)) {
      fail('E_REQUIRED_ASSET_MISSING', `Required default asset ${key} is missing; add it under seasons/default.`);
    }
  }
}

function fileExistsWithin(season, filename) {
  const file = path.join(season.directory, filename);
  if (!fs.existsSync(file)) return false;
  return Boolean(checkedRealPath(file, season.directory, filename));
}

function normalize(value) {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort(compare).map(key => [key, normalize(value[key])]));
  return value;
}

function buildStyles(context) {
  const styles = [];
  for (const filename of ['tokens.css', 'theme.css']) {
    for (const id of [...context.chain].reverse()) {
      const season = context.seasons.get(id);
      if (fileExistsWithin(season, filename)) styles.push(`${id}/${filename}`);
    }
  }
  return styles;
}

function createContext(directory = 'seasons', options = {}) {
  const loaded = loadSeasons(directory);
  const env = options.env ?? process.env;
  const active = selectSeason(env, loaded.seasons, options.season);
  const chain = makeChain(active, loaded.seasons);
  return {...loaded, env, active, chain};
}

function pickSeason(env = process.env, options = {}) {
  const loaded = loadSeasons(options.dir ?? env.SEASONS_DIR ?? 'seasons');
  return selectSeason(env, loaded.seasons, options.season);
}

function resolve(directory = 'seasons', options = {}) {
  const context = createContext(directory, options);
  const defaultSeason = context.seasons.get('default');
  checkRequiredAssets(defaultSeason, context.root);
  const assets = Object.fromEntries(discoverDefaultKeys(defaultSeason).map(key => [key, resolveAsset(key, context)]));
  return {
    spec: SPEC_VERSION,
    active: context.active,
    chain: context.chain,
    assets,
    styles: buildStyles(context),
    meta: normalize(context.seasons.get(context.active).manifest.meta ?? {})
  };
}

function listSeasons(directory = 'seasons') {
  const {seasons} = loadSeasons(directory);
  return [...seasons.values()].map(({id, manifest}) => ({
    id,
    name: manifest.name ?? id,
    extends: manifest.extends ?? (id === 'default' ? null : 'default'),
    schedule: manifest.schedule ?? null
  }));
}

function validate(directory = 'seasons', options = {}) {
  const errors = [];
  const warnings = [];
  try {
    const loaded = loadSeasons(directory);
    const defaultSeason = loaded.seasons.get('default');
    checkRequiredAssets(defaultSeason, loaded.root);
    for (const season of loaded.seasons.values()) {
      makeChain(season.id, loaded.seasons);
      walkFiles(season, relative => {
        if (['season.json', 'tokens.css', 'theme.css'].includes(relative)) return;
        const extension = path.extname(relative).slice(1);
        const key = extension ? relative.slice(0, -(extension.length + 1)) : relative;
        try {
          validateKey(key, `${season.id}/${relative}`);
        } catch (error) {
          errors.push({code: error.code, message: error.message});
        }
        if (!EXTENSIONS.includes(extension)) warnings.push({code: 'W_UNKNOWN_EXTENSION', message: `${season.id}/${relative} uses an unsupported extension.`});
        if (season.id !== 'default' && EXTENSIONS.includes(extension)) {
          if (!discoverDefaultKeys(defaultSeason).includes(key)) warnings.push({code: 'W_ORPHAN_ASSET', message: `${season.id}/${relative} has no matching default asset.`});
        }
      });
    }
  } catch (error) {
    if (!(error instanceof SeasonError)) throw error;
    errors.push({code: error.code, message: error.message});
  }
  if (options.warningsAsErrors && warnings.length) errors.push(...warnings.map(problem => ({...problem, severity: 'error'})));
  return {errors, warnings};
}

module.exports = {
  EXTENSIONS,
  SPEC_VERSION,
  SeasonError,
  buildStyles,
  createContext,
  listSeasons,
  loadSeasons,
  pickSeason,
  resolve,
  resolveAsset,
  validate
};