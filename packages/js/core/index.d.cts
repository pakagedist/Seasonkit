export type SeasonMeta = Record<string, string | number | boolean | null>;
export type SeasonOutput = {
  spec: '1';
  active: string;
  chain: string[];
  assets: Record<string, string>;
  styles: string[];
  meta: SeasonMeta;
};
export type SeasonProblem = {code: string; message: string; severity?: 'error'};
export type SeasonValidation = {errors: SeasonProblem[]; warnings: SeasonProblem[]};
export type SeasonEnvironment = Record<string, string | undefined>;
export class SeasonError extends Error { code: string; }
export const SPEC_VERSION: '1';
export const EXTENSIONS: readonly string[];
export function loadSeasons(directory?: string): {root: string; seasons: Map<string, {id: string; directory: string; manifest: Record<string, unknown>}>};
export function createContext(directory?: string, options?: {env?: SeasonEnvironment; season?: string}): ReturnType<typeof loadSeasons> & {env: SeasonEnvironment; active: string; chain: string[]};
export function pickSeason(env?: SeasonEnvironment, options?: {dir?: string; season?: string}): string;
export function resolve(directory?: string, options?: {env?: SeasonEnvironment; season?: string}): SeasonOutput;
export function resolveAsset(key: string, context: ReturnType<typeof loadSeasons> & {chain: string[]}): string;
export function buildStyles(context: ReturnType<typeof loadSeasons> & {chain: string[]}): string[];
export function listSeasons(directory?: string): Array<{id: string; name: unknown; extends: string | null; schedule: unknown}>;
export function validate(directory?: string, options?: {warningsAsErrors?: boolean}): SeasonValidation;