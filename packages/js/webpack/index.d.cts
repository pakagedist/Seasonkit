export type SeasonkitWebpackOptions = {
  dir?: string;
  season?: string;
  env?: Record<string, string | undefined>;
  onMissingSeason?: 'warn' | 'error';
};
export default class SeasonkitWebpackPlugin {
  constructor(options?: SeasonkitWebpackOptions);
  apply(compiler: {context?: string; options: {resolve?: {alias?: Record<string, string> | Array<Record<string, unknown>>}}; hooks: {shutdown?: {tap(name: string, callback: () => void): void}}}): void;
}