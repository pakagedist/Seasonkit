'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

test('Vite plugin resolves selected files and virtual season data', async () => {
  const {default: seasonkit} = await import('../index.mjs');
  const root = path.resolve(__dirname, '../../../../');
  const plugin = seasonkit({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}});
  const asset = plugin.resolveId('season:images/logo');
  assert.equal(asset, path.join(root, 'spec/fixtures/simple/tree/seasons/christmas/images/logo-alt.webp'));
  const virtual = plugin.resolveId('virtual:season');
  const moduleSource = plugin.load(virtual);
  assert.match(moduleSource, /"id":"christmas"/);
  assert.match(moduleSource, /logo-alt\.webp/);
  const stylesId = plugin.resolveId('season:tokens.css');
  assert.ok(!stylesId.endsWith('.css'));
  const styles = plugin.load(stylesId);
  assert.ok(styles.indexOf('default/tokens.css') < styles.indexOf('christmas/tokens.css'));
});

test('Vite plugin reloads when a season file changes', async () => {
  const {default: seasonkit} = await import('../index.mjs');
  const root = path.resolve(__dirname, '../../../../');
  const plugin = seasonkit({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}});
  let message;
  plugin.handleHotUpdate({
    file: path.join(root, 'spec/fixtures/simple/tree/seasons/christmas/season.json'),
    server: {ws: {send(value) { message = value; }}}
  });
  assert.deepEqual(message, {type: 'full-reload'});
});

test('Vite plugin injects seasonal HTML values and defaults to warning in dev', async () => {
  const {default: seasonkit} = await import('../index.mjs');
  const root = path.resolve(__dirname, '../../../../');
  const plugin = seasonkit({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'christmas'}});
  await plugin.config({root}, {mode: 'development', command: 'serve'});
  const html = plugin.transformIndexHtml('<html><head><meta name="theme-color" content="#000"></head><body><link rel="icon" href="%SEASON:images/favicon%"></body></html>');
  assert.match(html, /content="#b00020"/);
  assert.match(html, /spec\/fixtures\/simple\/tree\/seasons\/default\/images\/favicon\.svg/);

  const missingPlugin = seasonkit({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'halloween'}});
  await missingPlugin.config({root}, {mode: 'development', command: 'serve'});
  const fallback = missingPlugin.load(missingPlugin.resolveId('virtual:season'));
  assert.match(fallback, /"id":"default"/);
});

test('Vite plugin defaults to strict missing-season checks in production builds', async () => {
  const {default: seasonkit} = await import('../index.mjs');
  const root = path.resolve(__dirname, '../../../../');
  const plugin = seasonkit({dir: 'spec/fixtures/simple/tree/seasons', env: {APP_SEASON: 'missing-season'}});
  await assert.rejects(plugin.config({root}, {mode: 'production', command: 'build'}), error => error.code === 'E_SEASON_NOT_FOUND');
});