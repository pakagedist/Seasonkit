#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const core = require('@seasonkit/core');
const {version} = require('../package.json');

function usage() {
  process.stdout.write('seasonkit <list|use|scaffold|validate|doctor|types|resolve> [arguments]\n');
  process.stdout.write('seasonkit --version\n');
}

function fail(message, code = 2) {
  process.stderr.write(`${message}\n`);
  process.exitCode = code;
}

function parseArgs(args) {
  const positional = [];
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--json' || arg === '--yes' || arg === '--warnings-as-errors') options[arg.slice(2)] = true;
    else if (arg === '--dir' && args[index + 1]) options.dir = args[++index];
    else positional.push(arg);
  }
  return {positional, options};
}

function seasonDirectory(options) {
  return path.resolve(options.dir ?? process.env.SEASONS_DIR ?? 'seasons');
}

function writeEnvFile(id) {
  const filename = path.resolve('.env');
  let contents = fs.existsSync(filename) ? fs.readFileSync(filename, 'utf8') : '';
  if (!contents) {
    fs.writeFileSync(filename, `APP_SEASON=${id}\n`);
    return;
  }
  const lines = contents.split(/\r?\n/);
  const existing = lines.findIndex(line => /^\s*APP_SEASON\s*=/.test(line));
  if (existing >= 0) lines[existing] = `APP_SEASON=${id}`;
  else lines.push(`APP_SEASON=${id}`);
  contents = lines.join('\n');
  fs.writeFileSync(filename, contents.endsWith('\n') ? contents : `${contents}\n`);
}

function main() {
  const {positional, options} = parseArgs(process.argv.slice(2));
  const [command, argument] = positional;
  const directory = seasonDirectory(options);
  if (command === '--version' || command === '-v' || command === 'version') {
    process.stdout.write(`${version}\n`);
    return;
  }
  if (!command || command === '--help' || command === 'help') return usage();

  if (command === 'list') {
    for (const season of core.listSeasons(directory)) {
      process.stdout.write(`${season.id}\t${typeof season.name === 'string' ? season.name : season.id}\n`);
    }
    return;
  }
  if (command === 'use') {
    if (!argument || !/^(?:default|[a-z0-9][a-z0-9-]{0,63})$/.test(argument)) return fail('Provide a valid season id.');
    if (!options.yes) return fail('This edits .env; repeat with --yes to confirm.');
    if (!core.listSeasons(directory).some(season => season.id === argument)) return fail(`Season ${argument} does not exist.`);
    writeEnvFile(argument);
    return;
  }
  if (command === 'scaffold') {
    if (!argument || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(argument) || argument === 'default') return fail('Provide a valid non-default season id.');
    const destination = path.join(directory, argument);
    if (fs.existsSync(destination)) return fail(`Season ${argument} already exists.`);
    const base = path.join(directory, 'default');
    if (!fs.existsSync(path.join(base, 'season.json'))) return fail('The default season is missing; create seasons/default first.');
    fs.cpSync(base, destination, {recursive: true, filter: source => path.resolve(source) !== path.join(base, 'season.json')});
    fs.writeFileSync(path.join(destination, 'season.json'), `${JSON.stringify({spec: '1', id: argument, extends: 'default'}, null, 2)}\n`);
    return;
  }
  if (command === 'validate') {
    const result = core.validate(directory, {warningsAsErrors: options['warnings-as-errors']});
    for (const warning of result.warnings) process.stderr.write(`WARN ${warning.code}: ${warning.message}\n`);
    for (const error of result.errors) process.stderr.write(`ERROR ${error.code}: ${error.message}\n`);
    if (result.errors.length) process.exitCode = 1;
    else process.stdout.write('Season tree is valid.\n');
    return;
  }
  if (command === 'doctor' || command === 'resolve') {
    try {
      const result = core.resolve(directory);
      process.stdout.write(`${JSON.stringify(result, null, options.json ? 0 : 2)}\n`);
    } catch (error) {
      if (!(error instanceof core.SeasonError)) throw error;
      fail(`${error.code}: ${error.message}`, 1);
    }
    return;
  }
  if (command === 'types') {
    const result = core.resolve(directory, {env: {...process.env, APP_SEASON: 'default'}});
    const keys = Object.keys(result.assets).map(key => JSON.stringify(key));
    const declaration = `declare module 'season:*' {\n  const asset: string;\n  export default asset;\n}\ndeclare module 'virtual:season' {\n  export const season: {id: string; name: string; chain: string[]; meta: Record<string, string | number | boolean | null>};\n  export default season;\n}\ndeclare type SeasonAsset = ${keys.length ? keys.join(' | ') : 'never'};\n`;
    if (argument) fs.writeFileSync(path.resolve(argument), declaration);
    else process.stdout.write(declaration);
    return;
  }
  usage();
  fail(`Unknown command: ${command}`);
}

try {
  main();
} catch (error) {
  if (error instanceof core.SeasonError) fail(`${error.code}: ${error.message}`, 1);
  else throw error;
}