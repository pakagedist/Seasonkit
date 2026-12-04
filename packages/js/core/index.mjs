import core from './index.cjs';

export const {
  EXTENSIONS,
  SPEC_VERSION,
  SeasonError,
  buildStyles,
  createContext,
  listSeasons,
  loadSeasons,
  pickSeason,
  resolve,
  resolveAsset,
  validate
} = core;

export default core;