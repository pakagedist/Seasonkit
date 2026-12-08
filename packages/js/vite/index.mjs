import path from 'node:path';
import {createContext, resolve as resolveSeasons, resolveAsset} from '@seasonkit/core';

const META_ID = '\0seasonkit:virtual-season';
const STYLE_PREFIX = '\0seasonkit:style:';

function seasonName(manifest, env, id) {
  if (typeof manifest.name === 'string') return manifest.name;
  if (manifest.name && typeof manifest.name === 'object') {
    const locale = env.APP_LOCALE ?? 'en';
    return manifest.name[locale] ?? manifest.name.en ?? Object.values(manifest.name)[0] ?? id;
  }
  return id;
}

function inside(root, file) {
  const relative = path.relative(root, file);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

export default function seasonkit(options = {}) {
  let root = process.cwd();
  let env = {...process.env, ...(options.env ?? {})};
  let seasonsDirectory = path.resolve(root, options.dir ?? env.SEASONS_DIR ?? 'seasons');
  let command = 'serve';

  function context() {
    return createContext(seasonsDirectory, {env, season: options.season});
  }

  return {
    name: 'seasonkit',
    enforce: 'pre',
    async config(config, configEnv) {
      command = configEnv.command;
      root = path.resolve(config.root ?? process.cwd());
      let fileEnv = {};
      try {
        const {loadEnv} = await import('vite');
        fileEnv = loadEnv(configEnv.mode, root, '');
      } catch (error) {
        if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
      }
      env = {...fileEnv, ...process.env, ...(options.env ?? {})};
      seasonsDirectory = path.resolve(root, options.dir ?? env.SEASONS_DIR ?? 'seasons');
      const onMissingSeason = options.onMissingSeason ?? (command === 'serve' ? 'warn' : 'error');
      if (!['warn', 'error'].includes(onMissingSeason)) throw new TypeError('onMissingSeason must be "warn" or "error".');
      if (options.onMissingSeason !== undefined || env.APP_SEASON_STRICT === undefined) {
        env.APP_SEASON_STRICT = onMissingSeason === 'warn' ? '0' : '1';
      }
      if (configEnv.command === 'build' && (options.season ?? env.APP_SEASON) === 'auto') {
        process.stderr.write('Seasonkit: auto selection is fixed into this build; rebuild to select another season.\n');
      }
      context();
      return null;
    },
    resolveId(source) {
      if (source === 'virtual:season') return META_ID;
      if (!source.startsWith('season:')) return null;
      const key = source.slice('season:'.length);
      if (key === 'tokens.css' || key === 'theme.css') return `${STYLE_PREFIX}${key.slice(0, -4)}`;
      const current = context();
      return path.resolve(current.root, ...resolveAsset(key, current).split('/'));
    },
    load(id) {
      if (id === META_ID) {
        const current = context();
        const output = resolveSeasons(seasonsDirectory, {env, season: options.season});
        const active = current.seasons.get(current.active);
        const imports = [];
        const assets = {};
        for (const [index, [key, relative]] of Object.entries(output.assets).entries()) {
          const local = `asset${index}`;
          imports.push(`import ${local} from ${JSON.stringify(path.resolve(current.root, ...relative.split('/')))};`);
          assets[key] = local;
        }
        const assetSource = `{${Object.entries(assets).map(([key, local]) => `${JSON.stringify(key)}:${local}`).join(',')}}`;
        const season = {
          id: output.active,
          name: seasonName(active.manifest, env, output.active),
          chain: output.chain,
          meta: output.meta
        };
        return `${imports.join('\n')}\nconst season=Object.freeze({...${JSON.stringify(season)},assets:${assetSource}});\nexport {season};\nexport const {id,name,chain,meta,assets}=season;\nexport default season;\n`;
      }
      if (id.startsWith(STYLE_PREFIX)) {
        const filename = `${id.slice(STYLE_PREFIX.length)}.css`;
        const current = context();
        const styles = resolveSeasons(seasonsDirectory, {env, season: options.season}).styles
          .filter(relative => relative.endsWith(`/${filename}`));
        return `${styles.map(relative => `import ${JSON.stringify(path.resolve(current.root, ...relative.split('/')))};`).join('\n')}\nexport default {};\n`;
      }
      return null;
    },
    transformIndexHtml(html) {
      const current = context();
      const output = resolveSeasons(seasonsDirectory, {env, season: options.season});
      let transformed = html.replace(/%SEASON:([a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*)%/g, (_marker, key) => {
        const relative = output.assets[key] ?? resolveAsset(key, current);
        const absolute = path.resolve(current.root, ...relative.split('/'));
        const fromRoot = path.relative(root, absolute).split(path.sep).join('/');
        return `./${fromRoot}`;
      });
      const themeColor = current.seasons.get(current.active).manifest.meta?.themeColor;
      if (themeColor !== undefined) {
        const color = String(themeColor).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const themeTag = /<meta\b(?=[^>]*\bname=["']theme-color["'])[^>]*>/i;
        const match = transformed.match(themeTag);
        if (match) {
          const tag = match[0];
          const content = /\bcontent=(['"])[\s\S]*?\1/i;
          transformed = transformed.replace(tag, content.test(tag) ? tag.replace(content, `content="${color}"`) : tag.replace(/\s*\/?\s*>$/, ` content="${color}">`));
        } else {
          const meta = `<meta name="theme-color" content="${color}">`;
          transformed = /<\/head>/i.test(transformed) ? transformed.replace(/<\/head>/i, `${meta}\n</head>`) : `${meta}\n${transformed}`;
        }
      }
      return transformed;
    },
    handleHotUpdate({file, server}) {
      const absolute = path.resolve(file);
      if (inside(seasonsDirectory, absolute)) server.ws.send({type: 'full-reload'});
    }
  };
}