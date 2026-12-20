import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...typescript,
  {
    files: ['app/**/*.tsx'],
    // Keep the original static images and their CSS sizing.
    rules: { '@next/next/no-img-element': 'off' },
  },
];

export default config;
