import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:8080" },
  },
  build: {
    outDir: "../static",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: new URL("index.html", import.meta.url).pathname,
        log: new URL("log.html", import.meta.url).pathname,
      },
    },
  },
});
