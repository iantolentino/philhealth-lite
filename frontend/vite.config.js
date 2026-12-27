import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Only our own files and Google Fonts may load. Added when building, because the development server needs more freedom.
const CSP = "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'";
const csp = { name: "csp", apply: "build", transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" }] };

export default defineConfig({
  base: "./",
  plugins: [react(), csp],
  server: { fs: { allow: [".."] } }, // the lists are in ../data
  build: { assetsInlineLimit: 0 },
});
