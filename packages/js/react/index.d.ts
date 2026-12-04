import type {ReactNode, ImgHTMLAttributes} from 'react';

export type SeasonValue = {
  id: string;
  name: string;
  chain: string[];
  meta: Record<string, string | number | boolean | null>;
  assets?: Record<string, string>;
};
export function SeasonProvider(props: {season?: string | Partial<SeasonValue>; children?: ReactNode}): ReactNode;
export function useSeason(): SeasonValue & {is(id: string): boolean};
export type SeasonImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> & {name: string; alt: string};
export function SeasonImage(props: SeasonImageProps): ReactNode;
export type SeasonPictureSource = {name: string; type?: string; media?: string};
export function SeasonPicture(props: SeasonImageProps & {sources?: SeasonPictureSource[]}): ReactNode;
export function IfSeason(props: {is: string; children?: ReactNode}): ReactNode;