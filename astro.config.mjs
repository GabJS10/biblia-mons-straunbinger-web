// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://bibliamonstraubinger.com',
  integrations: [sitemap({ filter: (page) => !/\/(mis-resaltados|ajustes)\//.test(page) })]
});
