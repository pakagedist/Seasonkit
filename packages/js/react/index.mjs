import {createContext, createElement, useContext} from 'react';
import compiledSeason from 'virtual:season';

const SeasonContext = createContext(compiledSeason);

export function SeasonProvider({season, children}) {
  const value = typeof season === 'string'
    ? {...compiledSeason, id: season}
    : season ? {...compiledSeason, ...season} : compiledSeason;
  return createElement(SeasonContext.Provider, {value}, children);
}

export function useSeason() {
  const season = useContext(SeasonContext);
  return {...season, is: id => season.id === id};
}

export function SeasonImage({name, alt, ...props}) {
  const season = useContext(SeasonContext);
  if (typeof alt !== 'string') throw new Error('SeasonImage requires an alt string; use an empty string only for decorative images.');
  const src = season.assets?.[name];
  if (!src) throw new Error(`Season image ${name} is unavailable; check the default season and bundler plugin.`);
  return createElement('img', {...props, src, alt});
}

export function SeasonPicture({name, alt, sources = [], ...props}) {
  const season = useContext(SeasonContext);
  const sourceElements = sources.flatMap(source => {
    const srcSet = season.assets?.[source.name];
    return srcSet ? [createElement('source', {key: source.name, srcSet, type: source.type, media: source.media})] : [];
  });
  return createElement('picture', null,
    ...sourceElements,
    createElement(SeasonImage, {name, alt, ...props}));
}

export function IfSeason({is, children}) {
  const season = useContext(SeasonContext);
  return season.id === is ? children : null;
}

export default {SeasonProvider, useSeason, SeasonImage, SeasonPicture, IfSeason};