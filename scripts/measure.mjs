import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {resolve} from '@seasonkit/core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seasons = path.join(root, 'examples/node/seasons');
const iterations = 500;
const rounds = 5;

function median(values) {
  return [...values].sort((left, right) => left - right)[Math.floor(values.length / 2)];
}

function measureJavaScript() {
  const samples = [];
  for (let round = 0; round < rounds; round++) {
    const start = performance.now();
    for (let index = 0; index < iterations; index++) resolve(seasons, {env: {APP_SEASON: 'christmas'}});
    samples.push((performance.now() - start) * 1000 / iterations);
  }
  return median(samples);
}

function packSizes() {
  const names = ['@seasonkit/core', '@seasonkit/cli', '@seasonkit/vite', '@seasonkit/webpack', '@seasonkit/react'];
  return names.map(name => JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--workspace', name], {cwd: root, encoding: 'utf8'}))[0]);
}

function packSourceBytes() {
  let bytes = 0;
  let count = 0;
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile()) {
        bytes += fs.statSync(file).size;
        count++;
      }
    }
  }
  for (const name of fs.readdirSync(path.join(root, 'packs'))) {
    const season = path.join(root, 'packs', name, 'season');
    if (fs.existsSync(season)) walk(season);
  }
  return {bytes, count};
}

const javascriptMicros = measureJavaScript();
const phpSamples = [];
for (let round = 0; round < rounds; round++) {
  phpSamples.push(Number(execFileSync('php', ['scripts/measure-php.php', seasons, String(iterations)], {cwd: root, encoding: 'utf8'})));
}
const phpMicros = median(phpSamples);
process.stdout.write(`Node ${process.version}; PHP ${execFileSync('php', ['-r', 'echo PHP_VERSION;'], {encoding: 'utf8'})}\n`);
process.stdout.write(`Median resolve: JS ${javascriptMicros.toFixed(2)} µs/call (${iterations} calls × ${rounds} rounds); PHP ${phpMicros.toFixed(2)} µs/call (${iterations} calls)\n`);
for (const pack of packSizes()) process.stdout.write(`${pack.name}: ${pack.size} B packed, ${pack.unpackedSize} B unpacked, ${pack.entryCount} files\n`);
const packs = packSourceBytes();
process.stdout.write(`Local pack season trees: ${packs.bytes} B across ${packs.count} files\n`);