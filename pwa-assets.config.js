import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Run `npm run icons` after changing public/logo.svg.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#191919' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#191919' } },
  },
  images: ['public/logo.svg'],
});
