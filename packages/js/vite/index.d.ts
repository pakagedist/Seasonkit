export type SeasonkitViteOptions = {
  dir?: string;
  season?: string;
  env?: Record<string, string | undefined>;
  onMissingSeason?: 'warn' | 'error';
};
export default function seasonkit(options?: SeasonkitViteOptions): {
  name: string;
  enforce: 'pre';
  config(config: {root?: string}, env: {mode: string; command: string}): Promise<null>;
  resolveId(source: string): string | null;
  load(id: string): string | null;
  transformIndexHtml(html: string): string;
};