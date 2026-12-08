import {IfSeason, SeasonImage, SeasonPicture, SeasonProvider, useSeason} from '@seasonkit/react';

function SeasonExamples() {
  const season = useSeason();
  const themeColor = season.meta.themeColor ?? 'Heredado de default';

  return (
    <main className="page-shell" data-season={season.id}>
      <header className="topbar">
        <div className="wordmark">
          seasonkit<span>/react</span>
        </div>
        <p className="build-chip">Temporada compilada <code>{season.id}</code></p>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <div className="hero-copy">
          <p className="eyebrow">App consumidora local</p>
          <h1 id="page-title">Interfaces de temporada, <em>en React.</em></h1>
          <p className="lede">
            Ejemplo funcional de los bindings React de Seasonkit, resueltos por el plugin de Vite en esta compilación.
          </p>
          <div className="active-season">
            <span className="status-dot" aria-hidden="true"></span>
            <span>{season.name} está activa al compilar</span>
          </div>
        </div>
        <div className="hero-art">
          <SeasonImage name="images/logo" alt={`Logo de temporada ${season.name}`} />
        </div>
      </section>

      <section className="bindings" aria-labelledby="bindings-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Bindings de React</p>
            <h2 id="bindings-title">Una compilación, cuatro ejemplos.</h2>
          </div>
          <p>Todos los componentes consultan el mismo contexto de temporada compilado.</p>
        </div>

        <div className="example-grid">
          <article className="example-card metadata-card">
            <div className="card-label"><span>01</span><code>useSeason()</code></div>
            <h3>Metadatos compilados</h3>
            <dl className="metadata-list">
              <div><dt>id</dt><dd>{season.id}</dd></div>
              <div><dt>nombre</dt><dd>{season.name}</dd></div>
              <div><dt>herencia</dt><dd>{season.chain.join(' → ')}</dd></div>
              <div><dt>color del tema</dt><dd>{themeColor}</dd></div>
            </dl>
          </article>

          <article className="example-card asset-card">
            <div className="card-label"><span>02</span><code>SeasonImage</code></div>
            <h3>Clave lógica del recurso</h3>
            <div className="asset-stage">
              <SeasonImage name="images/logo" alt={`Logo ${season.name} renderizado por SeasonImage`} />
            </div>
            <p><code>images/logo</code> resuelve al recurso de la temporada seleccionada.</p>
          </article>

          <article className="example-card asset-card">
            <div className="card-label"><span>03</span><code>SeasonPicture</code></div>
            <h3>Fuente adaptable</h3>
            <div className="asset-stage picture-stage">
              <SeasonPicture
                name="images/logo"
                alt={`Logo adaptable ${season.name} renderizado por SeasonPicture`}
                sources={[{name: 'images/favicon', type: 'image/svg+xml', media: '(max-width: 42rem)'}]}
              />
            </div>
            <p>En pantallas estrechas, la imagen usa el recurso compacto del favicon.</p>
          </article>

          <article className="example-card conditional-card">
            <div className="card-label"><span>04</span><code>IfSeason</code></div>
            <h3>Contenido por temporada</h3>
            <div className="branch-preview">
              <IfSeason is="default">
                <p><strong>Rama default</strong><span>Visible en la compilación default.</span></p>
              </IfSeason>
              <IfSeason is="christmas">
                <p><strong>Rama Christmas</strong><span>Visible en la compilación Christmas.</span></p>
              </IfSeason>
            </div>
          </article>
        </div>
      </section>

      <aside className="build-note" aria-label="Selección de temporada en compilación">
        <div>
          <p className="eyebrow">Selección al compilar</p>
          <p>Los recursos JavaScript quedan fijados al iniciar o compilar con Vite. Reinicia con otra temporada para comparar el resultado.</p>
        </div>
        <code>npm run dev:christmas</code>
      </aside>
    </main>
  );
}

export default function App() {
  return (
    <SeasonProvider>
      <SeasonExamples />
    </SeasonProvider>
  );
}