'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const core = require('@seasonkit/core');

function nameOf(manifest, env, id) {
  if (typeof manifest.name === 'string') return manifest.name;
  if (manifest.name && typeof manifest.name === 'object') return manifest.name[env.APP_LOCALE ?? 'en'] ?? manifest.name.en ?? Object.values(manifest.name)[0] ?? id;
  return id;
}

class SeasonkitWebpackPlugin {
  constructor(options = {}) {
    this.options = options;
  }

  apply(compiler) {
    const root = path.resolve(compiler.context ?? process.cwd());
    const env = {...process.env, ...(this.options.env ?? {})};
    const onMissingSeason = this.options.onMissingSeason ?? (compiler.options.mode === 'development' ? 'warn' : 'error');
    if (!['warn', 'error'].includes(onMissingSeason)) throw new TypeError('onMissingSeason must be "warn" or "error".');
    if (this.options.onMissingSeason !== undefined || env.APP_SEASON_STRICT === undefined) {
      env.APP_SEASON_STRICT = onMissingSeason === 'warn' ? '0' : '1';
    }
    const seasonsDirectory = path.resolve(root, this.options.dir ?? env.SEASONS_DIR ?? 'seasons');
    const context = core.createContext(seasonsDirectory, {env, season: this.options.season});
    const output = core.resolve(seasonsDirectory, {env, season: this.options.season});
    const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'seasonkit-webpack-'));
    const aliases = {};

    for (const [key, relative] of Object.entries(output.assets)) {
      aliases[`season:${key}$`] = path.resolve(context.root, ...relative.split('/'));
    }
    const season = {
      id: output.active,
      name: nameOf(context.seasons.get(context.active).manifest, env, output.active),
      chain: output.chain,
      meta: output.meta
    };
    const imports = Object.entries(output.assets).map(([key, relative], index) => {
      const file = path.resolve(context.root, ...relative.split('/'));
      return `import asset${index} from ${JSON.stringify(file)};`;
    });
    const assets = Object.keys(output.assets).map((key, index) => `${JSON.stringify(key)}:asset${index}`).join(',');
    const metaFile = path.join(temporaryDirectory, 'season.js');
    fs.writeFileSync(metaFile, `${imports.join('\n')}\nconst season=Object.freeze({...${JSON.stringify(season)},assets:{${assets}}});\nexport {season};\nexport const {id,name,chain,meta}=season;\nexport default season;\n`);
    aliases['virtual:season$'] = metaFile;

    for (const filename of ['tokens.css', 'theme.css']) {
      const styleImports = output.styles.filter(relative => relative.endsWith(`/${filename}`))
        .map(relative => `import ${JSON.stringify(path.resolve(context.root, ...relative.split('/')))};`);
      const styleFile = path.join(temporaryDirectory, filename.replace('.css', '.js'));
      fs.writeFileSync(styleFile, `${styleImports.join('\n')}\nexport default {};\n`);
      aliases[`season:${filename}$`] = styleFile;
    }

    compiler.options.resolve ??= {};
    const currentAliases = compiler.options.resolve.alias;
    if (Array.isArray(currentAliases)) {
      for (const [name, alias] of Object.entries(aliases)) currentAliases.push({name, alias, onlyModule: true});
    } else {
      compiler.options.resolve.alias = {...(currentAliases ?? {}), ...aliases};
    }
    compiler.hooks.normalModuleFactory?.tap('SeasonkitWebpackPlugin', normalModuleFactory => {
      normalModuleFactory.hooks.beforeResolve?.tapPromise('SeasonkitWebpackPlugin', async resolveData => {
        if (!resolveData || !resolveData.request.startsWith('season:')) return;
        const key = resolveData.request.slice('season:'.length);
        if (key === 'tokens.css' || key === 'theme.css' || Object.hasOwn(output.assets, key)) return;
        core.resolveAsset(key, context);
      });
    });
    compiler.hooks.shutdown?.tap('SeasonkitWebpackPlugin', () => fs.rmSync(temporaryDirectory, {recursive: true, force: true}));
  }
}

module.exports = SeasonkitWebpackPlugin;
module.exports.default = SeasonkitWebpackPlugin;