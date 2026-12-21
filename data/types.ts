export type Choice = { label?: string; value: string | number; key?: string };
export type Field = {
  id: string;
  type: string;
  format?: string;
  label?: string;
  description?: string;
  value?: unknown;
  selected?: Choice[] | boolean;
  options?: Choice[];
  sources?: Choice[];
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  multilanguage?: boolean;
  multichoice?: boolean;
  source?: string;
  fields?: Field[];
  groups?: string[];
  conditions?: { id: string; operation: string; value: boolean | string; collection_id?: string }[];
};
export type Entry = {
  slug: string;
  path: string;
  ar: string;
  en: string;
  category: number;
  count: number;
  flags: string[];
  intro: string;
  advice: string;
  search: string;
  image: string;
  prompts: string[];
};
export type Detail = { fields: Field[]; media: { key: string; url: string }[]; original: string };
export type Prompt = {
  componentPath: string;
  component: string;
  fieldId: string;
  label: string;
  recommendedSize: string;
  ratio: string;
  background: string;
  deepLinkUrl: string;
  description: string;
  original: string;
  prompt: string;
  note: string;
  labelHTML: string;
  exampleUrl?: string;
};
export const anchor = (slug: string, id: string) => 'prompt-' + slug + '-' + id;
export const guideUrl = (slug: string, fieldId?: string) =>
  '/guide?component=' +
  encodeURIComponent(slug) +
  (fieldId ? '&prompt=' + encodeURIComponent(fieldId) : '');
export const flatten = (fields: Field[]): Field[] =>
  fields.flatMap((f) => [f, ...flatten(f.fields ?? [])]);
