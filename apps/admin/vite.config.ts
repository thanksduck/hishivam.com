import { fileURLToPath, URL } from "node:url";
import { PORTS } from "@hishivam/config/app";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** The API the dev server proxies /api to. On the hishivam box prod holds 4380: `API_PORT=4381`. */
const apiPort = Number(process.env.API_PORT || PORTS.api);

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  server: {
    port: PORTS.admin,
    strictPort: true,
    // Same origin as in prod (nginx), so the http-only session cookie just works.
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
  build: {
    // nginx's CSP has no 'unsafe-inline': keep every asset a file.
    assetsInlineLimit: 0,
    sourcemap: false,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      $: fileURLToPath(new URL("../api/src", import.meta.url)),
    },
  },
});
