// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import compress from '@playform/compress';

// https://astro.build/config
export default defineConfig({
  // Dominio del sitio: lo usan el sitemap y las URL absolutas (canonical, Open Graph).
  // PENDIENTE: confirmar el dominio final.
  site: 'https://prime-code.net',

  integrations: [
    // /estilos es la página de prueba del sistema de diseño: no va en el sitemap.
    sitemap({ filter: (page) => !page.includes('/estilos') }),
    icon(),
    // Siempre al final: minifica el HTML, CSS, JS y SVG ya generados.
    // Las imágenes no, porque astro:assets ya las optimiza.
    compress({ Image: false }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
