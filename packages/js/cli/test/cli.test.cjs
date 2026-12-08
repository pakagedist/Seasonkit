'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const test = require('node:test');

const root = path.resolve(__dirname, '../../../../');
const executable = path.join(root, 'packages/js/cli/bin/seasonkit.cjs');
const directory = path.join(root, 'spec/fixtures/simple/tree/seasons');

function run(...args) {
  return spawnSync(process.execPath, [executable, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {...process.env, APP_SEASON: 'christmas'}
  });
}

test('CLI lists seasons and prints normalized JSON', () => {
  const listed = run('list', '--dir', directory);
  assert.equal(listed.status, 0, listed.stderr);
  assert.match(listed.stdout, /christmas/);
  const resolved = run('resolve', '--dir', directory, '--json');
  assert.equal(resolved.status, 0, resolved.stderr);
  assert.equal(JSON.parse(resolved.stdout).active, 'christmas');
});

test('CLI prints its version', () => {
  const result = run('--version');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^\d+\.\d+\.\d+\n$/);
});

test('CLI validates fixture trees and rejects unconfirmed .env edits', () => {
  const valid = run('validate', '--dir', directory);
  assert.equal(valid.status, 0, valid.stderr);
  const rejected = run('use', 'christmas', '--dir', directory);
  assert.equal(rejected.status, 2);
  assert.match(rejected.stderr, /--yes/);
});