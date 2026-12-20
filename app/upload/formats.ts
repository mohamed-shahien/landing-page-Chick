export const formats = {
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  glb: 'model/gltf-binary', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf',
  mp3: 'audio/mpeg',
};

export type Format = keyof typeof formats;
export const maxBytes = 25 * 1024 * 1024;
export const partBytes = 4 * 1024 * 1024;

export function formatOf(name: string): Format | undefined {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext && Object.hasOwn(formats, ext)) return ext as Format;
}
