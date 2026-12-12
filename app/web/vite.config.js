import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GITHUB_PAGES_BASE is set by the Pages workflow (e.g. /Swiggy-Competition/); locally the app is served from /.
export default defineConfig({
  base: process.env.GITHUB_PAGES_BASE || "/",
  plugins: [react()],
  server: {
    port: 5173,
    fs: { allow: [".."] }, // the demo build imports the server's scoring code from ../server
    proxy: {
      "/api": "http://localhost:5174",
      "/auth": "http://localhost:5174",
    },
  },
});
