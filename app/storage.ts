import path from 'node:path';

// Files live on a runtime volume, never in the build artifact.
export const mediaDir = path.resolve(/* turbopackIgnore: true */ process.env.MEDIA_DIR || '.media');
