import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import react from '@vitejs/plugin-react';
import seasonkit from '@seasonkit/vite';
import {createServer} from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

for (const season of ['default', 'christmas']) {
  test(`React bindings render the ${season} season through Vite`, async () => {
    const server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      plugins: [react(), seasonkit({dir: 'seasons', env: {APP_SEASON: season}})],
      server: {middlewareMode: true},
      appType: 'custom'
    });

    try {
      const {default: App} = await server.ssrLoadModule('/src/App.jsx');
      const markup = renderToStaticMarkup(createElement(App));

      assert.match(markup, new RegExp(`data-season="${season}"`));
      assert.match(markup, /Metadatos compilados/);
      assert.match(markup, /data:image\/svg\+xml/);
      assert.match(markup, /<source\b/);
      assert.ok((markup.match(/data:image\/svg\+xml/g) ?? []).length >= 4);
      assert.match(markup, new RegExp(`Rama ${season === 'default' ? 'default' : 'Christmas'}`));
      assert.doesNotMatch(markup, new RegExp(`Rama ${season === 'default' ? 'Christmas' : 'default'}`));
    } finally {
      await server.close();
    }
  });
}