import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {build} from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const configFile = fileURLToPath(new URL('../vite.config.mjs', import.meta.url));

for (const season of ['default', 'christmas']) {
  test(`Vite production build includes ${season} season tokens`, async () => {
    const result = await build({
      configFile,
      root,
      mode: season === 'christmas' ? 'christmas' : 'production',
      logLevel: 'silent',
      build: {write: false, minify: false}
    });
    const outputs = Array.isArray(result) ? result.flatMap(bundle => bundle.output) : result.output;
    const css = outputs.find(file => file.type === 'asset' && file.fileName.endsWith('.css'))?.source;

    assert.equal(typeof css, 'string');
    assert.match(css, /--season-color-primary\s*:\s*#2457a7/);
    if (season === 'christmas') {
      const defaultColor = css.search(/--season-color-primary\s*:\s*#2457a7/);
      const christmasColor = css.search(/--season-color-primary\s*:\s*#0c5d42/);
      assert.ok(christmasColor > defaultColor);
    } else {
      assert.doesNotMatch(css, /--season-color-primary\s*:\s*#0c5d42/);
    }
  });
}