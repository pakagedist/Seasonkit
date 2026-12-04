import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const expected = '1';
const errors = [];

for (const name of fs.readdirSync(path.join(root, 'packages/js'))) {
  const file = path.join(root, 'packages/js', name, 'package.json');
  if (!fs.existsSync(file)) continue;
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (manifest.seasonkitSpec !== expected) errors.push(`${path.relative(root, file)} must declare seasonkitSpec ${expected}`);
}

for (const name of fs.readdirSync(path.join(root, 'packages/php'))) {
  const file = path.join(root, 'packages/php', name, 'composer.json');
  if (!fs.existsSync(file)) continue;
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (manifest.extra?.['seasonkit-spec'] !== expected) errors.push(`${path.relative(root, file)} must declare extra.seasonkit-spec ${expected}`);
}

if (errors.length) {
  for (const error of errors) process.stderr.write(`ERROR ${error}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`All package manifests declare Seasonkit spec ${expected}.\n`);
}