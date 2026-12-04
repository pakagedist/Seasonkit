import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const extensions = ['svg', 'webp', 'avif', 'png', 'jpg', 'jpeg', 'gif', 'ico', 'woff2', 'woff', 'css', 'json'];
const seasonIdPattern = /^(?:default|[a-z0-9][a-z0-9-]{0,63})$/;
const keyPattern = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
const here = path.dirname(fileURLToPath(import.meta.url));
const compareStrings = (left, right) => left < right ? -1 : left > right ? 1 : 0;
let cachedSchemas;

class SpecError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function fail(code, message) {
  throw new SpecError(code, message);
}

function readJson(file, code = 'E_MANIFEST_INVALID') {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(code, `Cannot read valid JSON at ${path.basename(path.dirname(file))}/${path.basename(file)}: ${error.message}`);
  }
}

function schemaIssues(value, schema, location = '$') {
  const issues = [];
  const matchesType = (item, type) => {
    if (type === 'object') return item !== null && typeof item === 'object' && !Array.isArray(item);
    if (type === 'array') return Array.isArray(item);
    if (type === 'integer') return Number.isInteger(item);
    if (type === 'number') return typeof item === 'number' && Number.isFinite(item);
    if (type === 'null') return item === null;
    return typeof item === type;
  };
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(type => matchesType(value, type))) return [`${location} must be ${types.join(' or ')}`];
  }
  if (Object.hasOwn(schema, 'const') && !sameJson(value, schema.const)) issues.push(`${location} must equal ${JSON.stringify(schema.const)}`);
  if (schema.pattern && (typeof value !== 'string' || !new RegExp(schema.pattern).test(value))) issues.push(`${location} does not match ${schema.pattern}`);
  if (schema.minItems !== undefined && Array.isArray(value) && value.length < schema.minItems) issues.push(`${location} needs at least ${schema.minItems} items`);
  if (schema.minProperties !== undefined && value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length < schema.minProperties) issues.push(`${location} needs at least ${schema.minProperties} properties`);
  if (schema.required && value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required) if (!Object.hasOwn(value, key)) issues.push(`${location}.${key} is required`);
  }
  if (schema.propertyNames && value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of Object.keys(value)) issues.push(...schemaIssues(key, schema.propertyNames, `${location} property name`));
  }
  if (schema.properties && value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, propertySchema] of Object.entries(schema.properties)) {
      if (Object.hasOwn(value, key)) issues.push(...schemaIssues(value[key], propertySchema, `${location}.${key}`));
    }
  }
  if (schema.additionalProperties !== undefined && value && typeof value === 'object' && !Array.isArray(value)) {
    const known = new Set(Object.keys(schema.properties ?? {}));
    for (const key of Object.keys(value).filter(key => !known.has(key))) {
      if (schema.additionalProperties === false) issues.push(`${location}.${key} is not allowed`);
      else if (typeof schema.additionalProperties === 'object') issues.push(...schemaIssues(value[key], schema.additionalProperties, `${location}.${key}`));
    }
  }
  if (schema.items && Array.isArray(value)) {
    value.forEach((item, index) => issues.push(...schemaIssues(item, schema.items, `${location}[${index}]`)));
  }
  if (schema.uniqueItems && Array.isArray(value)) {
    const items = value.map(item => JSON.stringify(normalize(item)));
    if (new Set(items).size !== items.length) issues.push(`${location} must contain unique items`);
  }
  if (schema.contains && Array.isArray(value) && !value.some(item => schemaIssues(item, schema.contains, location).length === 0)) {
    issues.push(`${location} must contain a matching item`);
  }
  if (schema.oneOf && schema.oneOf.filter(candidate => schemaIssues(value, candidate, location).length === 0).length !== 1) {
    issues.push(`${location} must match exactly one schema`);
  }
  if (schema.allOf) {
    for (const candidate of schema.allOf) issues.push(...schemaIssues(value, candidate, location));
  }
  if (schema.if && schema.then && schemaIssues(value, schema.if, location).length === 0) {
    issues.push(...schemaIssues(value, schema.then, location));
  }
  if (schema.not && schemaIssues(value, schema.not, location).length === 0) issues.push(`${location} matches a forbidden schema`);
  return issues;
}

function validateSchema(value, schema, location, code = 'E_MANIFEST_INVALID') {
  const issues = schemaIssues(value, schema, location);
  if (issues.length) fail(code, `${location} does not match its JSON Schema: ${issues[0]}.`);
}

function loadSchemas() {
  if (cachedSchemas) return cachedSchemas;
  const directory = path.join(here, 'schema');
  cachedSchemas = {
    manifest: readJson(path.join(directory, 'season.schema.json')),
    output: readJson(path.join(directory, 'seasons-output.schema.json'))
  };
  return cachedSchemas;
}

function validateKey(key, context) {
  if (typeof key !== 'string' || key.startsWith('/') || key.includes('\\') || key.split('/').some(part => part === '.' || part === '..')) {
    fail('E_PATH_ESCAPE', `Unsafe logical asset key in ${context}; use a normalized relative key such as images/logo.`);
  }
  if (!keyPattern.test(key)) {
    fail('E_MANIFEST_INVALID', `Invalid logical asset key in ${context}; use lowercase normalized path segments.`);
  }
  return key;
}

function inside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function checkedRealPath(file, root, key) {
  let real;
  try {
    real = fs.realpathSync(file);
  } catch {
    return null;
  }
  if (!inside(root, real)) {
    fail('E_PATH_ESCAPE', `Asset ${key} resolves outside its season directory; remove the escaping symlink.`);
  }
  return fs.statSync(real).isFile() ? real : null;
}

function validateSchedule(schedule, id) {
  if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule)) {
    fail('E_MANIFEST_INVALID', `Season ${id} schedule must be an object.`);
  }
  const validDay = value => {
    if (typeof value !== 'string' || !/^\d{2}-\d{2}$/.test(value)) return false;
    const [month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(2000, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  };
  if (!validDay(schedule.start) || !validDay(schedule.end) || (schedule.priority !== undefined && !Number.isInteger(schedule.priority))) {
    fail('E_MANIFEST_INVALID', `Season ${id} has an invalid schedule; use valid MM-DD dates and an integer priority.`);
  }
}

function readSeasons(root) {
  const seasonsRoot = fs.realpathSync(root);
  const seasons = new Map();
  for (const entry of fs.readdirSync(seasonsRoot, {withFileTypes: true}).sort((a, b) => compareStrings(a.name, b.name))) {
    if (entry.isSymbolicLink()) {
      const link = path.join(seasonsRoot, entry.name);
      const real = fs.realpathSync(link);
      if (!inside(seasonsRoot, real)) fail('E_PATH_ESCAPE', `Season link ${entry.name} resolves outside the seasons directory.`);
      if (fs.statSync(real).isDirectory()) fail('E_MANIFEST_INVALID', `Symbolic season directory ${entry.name} is not supported; use a real directory.`);
      continue;
    }
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    if (!seasonIdPattern.test(id)) fail('E_INVALID_ID', `Invalid season directory ${id}; use lowercase letters, digits, and hyphens.`);
    const directory = path.join(seasonsRoot, id);
    const manifestFile = path.join(directory, 'season.json');
    if (!fs.existsSync(manifestFile)) fail('E_MANIFEST_INVALID', `Season ${id} has no season.json manifest.`);
    checkedRealPath(manifestFile, directory, 'season.json');
    const manifest = readJson(manifestFile);
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) fail('E_MANIFEST_INVALID', `Season ${id} manifest must be a JSON object.`);
    if (manifest.spec !== '1') fail('E_SPEC_VERSION', `Season ${id} uses unsupported spec ${String(manifest.spec)}; use spec "1".`);
    const allowed = new Set(['spec', 'id', 'name', 'description', 'version', 'extends', 'schedule', 'meta', 'assets', 'requiredAssets']);
    const unknown = Object.keys(manifest).find(key => !allowed.has(key));
    if (unknown) fail('E_MANIFEST_INVALID', `Season ${id} has unknown manifest field ${unknown}.`);
    if (manifest.spec !== '1') fail('E_SPEC_VERSION', `Season ${id} uses unsupported spec ${String(manifest.spec)}; use spec "1".`);
    if (manifest.id !== id) fail('E_MANIFEST_INVALID', `Season ${id} manifest id must match its directory.`);
    if (manifest.extends !== undefined && (typeof manifest.extends !== 'string' || !seasonIdPattern.test(manifest.extends) || manifest.extends === id)) {
      fail('E_MANIFEST_INVALID', `Season ${id} has an invalid extends value.`);
    }
    if (id === 'default' && manifest.extends !== undefined) fail('E_MANIFEST_INVALID', 'The default season cannot extend another season.');
    if (id !== 'default' && manifest.requiredAssets !== undefined) fail('E_MANIFEST_INVALID', `requiredAssets is only permitted in default/season.json, not ${id}.`);
    if (manifest.schedule !== undefined) validateSchedule(manifest.schedule, id);
    if (manifest.meta !== undefined && (!manifest.meta || typeof manifest.meta !== 'object' || Array.isArray(manifest.meta) || Object.values(manifest.meta).some(value => value !== null && !['string', 'number', 'boolean'].includes(typeof value)))) {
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
      manifest.requiredAssets.forEach(key => validateKey(key, 'default/season.json'));
    }
    validateSchema(manifest, loadSchemas().manifest, `${id}/season.json`);
    seasons.set(id, {id, directory, manifest});
  }
  if (!seasons.has('default')) fail('E_SEASON_NOT_FOUND', 'Required default season is missing; add seasons/default/season.json.');
  for (const id of seasons.keys()) makeChain(id, seasons);
  return {root: seasonsRoot, seasons};
}

function parseIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must use YYYY-MM-DD.');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must be a valid calendar date.');
  return value.slice(5);
}

function dayIndex(value) {
  const [month, day] = value.split('-').map(Number);
  return Math.floor((Date.UTC(2000, month - 1, day) - Date.UTC(2000, 0, 1)) / 86400000);
}

function scheduleMatches(schedule, day) {
  const current = dayIndex(day);
  const start = dayIndex(schedule.start);
  const end = dayIndex(schedule.end);
  return start <= end ? current >= start && current <= end : current >= start || current <= end;
}

function scheduleLength(schedule) {
  const start = dayIndex(schedule.start);
  let end = dayIndex(schedule.end);
  if (end < start) end += 366;
  return end - start + 1;
}

function todayInTimezone(timeZone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date());
  } catch {
    fail('E_MANIFEST_INVALID', `APP_SEASON_TZ ${timeZone} is not a valid IANA timezone.`);
  }
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`.slice(5);
}

function chooseAutoSeason(env, seasons) {
  let day;
  if (env.APP_SEASON_DATE !== undefined) day = parseIsoDate(env.APP_SEASON_DATE);
  else day = todayInTimezone(env.APP_SEASON_TZ || Intl.DateTimeFormat().resolvedOptions().timeZone);
  const matches = [...seasons.values()]
    .filter(({id, manifest}) => id !== 'default' && manifest.schedule && scheduleMatches(manifest.schedule, day))
    .sort((a, b) => (b.manifest.schedule.priority ?? 0) - (a.manifest.schedule.priority ?? 0)
      || scheduleLength(a.manifest.schedule) - scheduleLength(b.manifest.schedule)
      || compareStrings(a.id, b.id));
  return matches[0]?.id ?? 'default';
}

function makeChain(active, seasons) {
  const chain = [];
  const seen = new Set();
  let id = active;
  while (true) {
    if (seen.has(id)) fail('E_EXTENDS_CYCLE', `Season inheritance contains a cycle at ${id}; remove one extends link.`);
    const season = seasons.get(id);
    if (!season) fail('E_SEASON_NOT_FOUND', `Season ${id} is referenced but missing; add its directory or change extends.`);
    seen.add(id);
    chain.push(id);
    if (id === 'default') return chain;
    id = season.manifest.extends ?? 'default';
  }
}

function findPhysicalFile(season, key, root, attempts) {
  for (const extension of extensions) {
    const relative = `${key}.${extension}`;
    attempts.push(`${season.id}/${relative}`);
    const file = path.join(season.directory, `${key}.${extension}`);
    if (!fs.existsSync(file)) continue;
    const real = checkedRealPath(file, season.directory, key);
    if (real) return path.relative(root, file).split(path.sep).join('/');
  }
  return null;
}

function resolveAsset(key, chain, seasons, root) {
  const attempts = [];
  for (const id of chain) {
    const season = seasons.get(id);
    const alias = season.manifest.assets?.[key] ?? key;
    validateKey(alias, `${id}/season.json`);
    const result = findPhysicalFile(season, alias, root, attempts);
    if (result) return result;
  }
  fail('E_ASSET_NOT_FOUND', `Asset ${key} was not found; tried ${attempts.join(', ')}.`);
}

function discoverDefaultKeys(defaultSeason) {
  const keys = new Set();
  function walk(directory, relativeDirectory = '') {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => compareStrings(a.name, b.name))) {
      const relative = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(path.join(directory, entry.name), relative);
        continue;
      }
      if (!entry.isFile() && !entry.isSymbolicLink()) continue;
      const file = path.join(directory, entry.name);
      let stat;
      if (entry.isSymbolicLink()) {
        const target = checkedRealPath(file, defaultSeason.directory, relative);
        if (!target) {
          const real = fs.realpathSync(file);
          if (fs.statSync(real).isDirectory()) fail('E_MANIFEST_INVALID', `Symbolic directory ${relative} is not supported; use real directories.`);
          continue;
        }
        stat = fs.statSync(target);
      } else {
        stat = fs.statSync(file);
      }
      if (!stat.isFile()) continue;
      const extension = path.extname(entry.name).slice(1);
      if (!extensions.includes(extension) || ['season.json', 'tokens.css', 'theme.css'].includes(relative)) continue;
      keys.add(validateKey(relative.slice(0, -(extension.length + 1)), `${defaultSeason.id}/${relative}`));
    }
  }
  walk(defaultSeason.directory);
  return [...keys].sort();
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
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalize(value[key])]));
  }
  return value;
}

function resolveFixture(fixtureDirectory) {
  const input = readJson(path.join(fixtureDirectory, 'env.json'));
  const {root, seasons} = readSeasons(path.join(fixtureDirectory, 'tree', 'seasons'));
  const explicit = input.explicit;
  let selected = explicit ?? input.APP_SEASON ?? 'default';
  if (selected !== 'auto' && (typeof selected !== 'string' || !seasonIdPattern.test(selected))) {
    fail('E_INVALID_ID', `Invalid season id ${String(selected)}; use a lowercase id, default, or auto.`);
  }
  if (selected === 'auto') selected = chooseAutoSeason(input, seasons);
  if (!seasons.has(selected)) {
    if (input.APP_SEASON_STRICT === '0') {
      process.stderr.write(`Warning: season ${selected} not found; falling back to default.\n`);
      selected = 'default';
    } else {
      fail('E_SEASON_NOT_FOUND', `Season ${selected} was not found; add seasons/${selected} or set APP_SEASON to an installed season.`);
    }
  }
  const chain = makeChain(selected, seasons);
  const defaultSeason = seasons.get('default');
  checkRequiredAssets(defaultSeason, root);
  const assetKeys = discoverDefaultKeys(defaultSeason);
  const assets = Object.fromEntries(assetKeys.map(key => [key, resolveAsset(key, chain, seasons, root)]));
  const styles = [];
  for (const filename of ['tokens.css', 'theme.css']) {
    for (const id of [...chain].reverse()) {
      const season = seasons.get(id);
      if (fileExistsWithin(season, filename)) styles.push(`${id}/${filename}`);
    }
  }
  const result = {
    spec: '1',
    active: selected,
    chain,
    assets,
    styles,
    meta: normalize(seasons.get(selected).manifest.meta ?? {})
  };
  validateSchema(result, loadSchemas().output, 'normalized result');
  return result;
}

function sameJson(left, right) {
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

function checkAllFixtures() {
  const schemas = loadSchemas();
  if (schemaIssues({spec: '1', id: 'default', extra: true}, schemas.manifest).length === 0
    || schemaIssues({}, schemas.output).length === 0) {
    fail('E_MANIFEST_INVALID', 'The bundled JSON Schemas failed their invalid-sample self-check.');
  }
  const fixtures = path.join(here, 'fixtures');
  let failures = 0;
  for (const entry of fs.readdirSync(fixtures, {withFileTypes: true}).filter(entry => entry.isDirectory()).sort((a, b) => compareStrings(a.name, b.name))) {
    const directory = path.join(fixtures, entry.name);
    const expected = readJson(path.join(directory, 'expected.json'));
    let actual;
    try {
      actual = resolveFixture(directory);
    } catch (error) {
      if (!(error instanceof SpecError)) throw error;
      actual = {error: error.code};
    }
    if (sameJson(actual, expected)) {
      process.stdout.write(`PASS ${entry.name}\n`);
    } else {
      failures++;
      process.stderr.write(`FAIL ${entry.name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}\n`);
    }
  }
  if (failures) process.exitCode = 1;
  else process.stdout.write('All conformance fixtures passed.\n');
}

const argument = process.argv[2];
if (!argument || argument === '--check') {
  checkAllFixtures();
} else {
  const fixtureDirectory = path.resolve(argument);
  try {
    process.stdout.write(`${JSON.stringify(resolveFixture(fixtureDirectory), null, 2)}\n`);
  } catch (error) {
    if (!(error instanceof SpecError)) throw error;
    process.stderr.write(`${error.code}: ${error.message}\n`);
    process.exitCode = 1;
  }
}