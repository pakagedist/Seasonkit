'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const SeasonkitWebpackPlugin = require('../index.cjs');

test('webpack aliases resolve active assets, styles, and season metadata', () => {
  const root = path.resolve(__dirname, '../../../../');
  const hooks = {};
  const compiler = {
    context: root,
    options: {resolve: {alias: {existing: '/existing'}}},
    hooks: {shutdown: {tap(name, callback) { hooks.shutdown = callback; }}}
  };
  new SeasonkitWebpackPlugin({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}}).apply(compiler);
  const aliases = compiler.options.resolve.alias;
  assert.equal(aliases['season:images/logo$'], path.join(root, 'spec/fixtures/simple/tree/seasons/christmas/images/logo-alt.webp'));
  assert.ok(fs.readFileSync(aliases['season:tokens.css$'], 'utf8').includes('christmas/tokens.css'));
  assert.ok(fs.readFileSync(aliases['virtual:season$'], 'utf8').includes('christmas'));
  assert.equal(aliases.existing, '/existing');
  hooks.shutdown();
  assert.equal(fs.existsSync(path.dirname(aliases['virtual:season$'])), false);
});

test('webpack aliases support alias arrays', () => {
  const root = path.resolve(__dirname, '../../../../');
  const compiler = {context: root, options: {resolve: {alias: [{name: 'existing', alias: '/existing'}]}}, hooks: {}};
  new SeasonkitWebpackPlugin({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}}).apply(compiler);
  assert.ok(compiler.options.resolve.alias.some(alias => alias.name === 'virtual:season$'));
  const seasonkitAlias = compiler.options.resolve.alias.find(alias => alias.name === 'virtual:season$');
  fs.rmSync(path.dirname(seasonkitAlias.alias), {recursive: true, force: true});
});

test('webpack reports Seasonkit error codes for unknown assets', async () => {
  const root = path.resolve(__dirname, '../../../../');
  let beforeResolve;
  let shutdown;
  const compiler = {
    context: root,
    options: {resolve: {}},
    hooks: {
      normalModuleFactory: {tap(name, callback) {
        callback({hooks: {beforeResolve: {tapPromise(hookName, handler) { beforeResolve = handler; }}}});
      }},
      shutdown: {tap(name, callback) { shutdown = callback; }}
    }
  };
  new SeasonkitWebpackPlugin({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}}).apply(compiler);
  await assert.rejects(beforeResolve({request: 'season:images/not-found'}), error => error.code === 'E_ASSET_NOT_FOUND' && /tried/.test(error.message));
  shutdown();
});