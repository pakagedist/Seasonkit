import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packs = path.join(root, 'packs');
const supported = new Set(['svg', 'webp', 'avif', 'png', 'jpg', 'jpeg', 'gif', 'ico', 'woff2', 'woff', 'css', 'json']);
const idPattern = /^(?:default|[a-z0-9][a-z0-9-]{0,63})$/;
const keyPattern = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
const errors = [];

function readManifest(directory) {
  const file = path.join(directory, 'season', 'season.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(root, file)}: ${error.message}`);
    return null;
  }
}

function listAssets(seasonDirectory) {
  const assets = new Set();
  function walk(directory, relativeDirectory = '') {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const relative = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        errors.push(`${path.relative(root, file)}: symbolic links are not allowed in packs`);
      } else if (entry.isDirectory()) {
        walk(file, relative);
      } else if (entry.isFile() && !['season.json', 'tokens.css', 'theme.css'].includes(relative)) {
        const extension = path.extname(entry.name).slice(1);
        const key = relative.slice(0, -(extension.length + 1));
        if (!supported.has(extension) || !keyPattern.test(key)) errors.push(`${path.relative(root, file)}: invalid pack asset name or extension`);
        else assets.add(key);
      }
    }
  }
  if (fs.existsSync(seasonDirectory)) walk(seasonDirectory);
  else errors.push(`${path.relative(root, seasonDirectory)}: season directory is missing`);
  return assets;
}

const directories = fs.readdirSync(packs, {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
const manifests = new Map(directories.map(id => [id, readManifest(path.join(packs, id))]));
const baseManifest = manifests.get('default');
const baseAssets = baseManifest ? listAssets(path.join(packs, 'default', 'season')) : new Set();

for (const id of directories) {
  const directory = path.join(packs, id);
  const manifest = manifests.get(id);
  const seasonDirectory = path.join(directory, 'season');
  const assets = id === 'default' ? baseAssets : listAssets(seasonDirectory);
  if (!manifest) continue;
  if (manifest.spec !== '1' || manifest.id !== id || !idPattern.test(id)) errors.push(`${id}/season/season.json: spec and id must match the pack directory`);
  if (id !== 'default' && manifest.extends !== 'default') errors.push(`${id}/season/season.json: seasonal packs must extend default`);
  if (id === 'default') {
    for (const key of manifest.requiredAssets ?? []) if (!assets.has(key)) errors.push(`default pack misses required asset ${key}`);
  } else {
    for (const key of assets) if (!baseAssets.has(key)) errors.push(`${id} asset ${key} is not defined in default`);
  }
  for (const file of ['README.md', 'LICENSE', 'CREDITS.md']) {
    if (!fs.existsSync(path.join(directory, file))) errors.push(`${id}/${file}: pack documentation is required`);
  }
}

if (errors.length) {
  for (const error of errors) process.stderr.write(`ERROR ${error}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Validated ${directories.length} local season packs.\n`);
}