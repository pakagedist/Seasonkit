'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {resolve, SeasonError, validate} = require('../index.cjs');

const root = path.resolve(__dirname, '../../../../');
const fixtures = path.join(root, 'spec/fixtures');
const normalize = value => Array.isArray(value)
  ? value.map(normalize)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, normalize(value[key])]))
    : value;

for (const name of fs.readdirSync(fixtures).sort()) {
  const directory = path.join(fixtures, name);
  if (!fs.statSync(directory).isDirectory()) continue;
  test(`conformance fixture: ${name}`, () => {
    const expected = JSON.parse(fs.readFileSync(path.join(directory, 'expected.json'), 'utf8'));
    const env = JSON.parse(fs.readFileSync(path.join(directory, 'env.json'), 'utf8'));
    let actual;
    try {
      actual = resolve(path.join(directory, 'tree/seasons'), {env, season: env.explicit});
    } catch (error) {
      assert.ok(error instanceof SeasonError, String(error));
      actual = {error: error.code};
    }
    assert.deepEqual(normalize(actual), normalize(expected));
  });
}

test('validate reports required asset errors and unrecognized extensions', () => {
  const missing = validate(path.join(fixtures, 'required-missing/tree/seasons'));
  assert.equal(missing.errors[0].code, 'E_REQUIRED_ASSET_MISSING');
  const valid = validate(path.join(fixtures, 'simple/tree/seasons'));
  assert.deepEqual(valid.errors, []);
});

test('rejects symlinks that escape a season directory', () => {
  const directory = path.join(__dirname, `.tmp-symlink-${process.pid}`);
  const season = path.join(directory, 'seasons/default');
  const outside = path.join(directory, 'outside.svg');
  fs.mkdirSync(path.join(season, 'images'), {recursive: true});
  fs.writeFileSync(path.join(season, 'season.json'), JSON.stringify({spec: '1', id: 'default'}));
  fs.writeFileSync(outside, '<svg/>');
  fs.symlinkSync(outside, path.join(season, 'images/logo.svg'));
  try {
    assert.throws(() => resolve(path.join(directory, 'seasons')), error => error.code === 'E_PATH_ESCAPE');
  } finally {
    fs.rmSync(directory, {recursive: true, force: true});
  }
});