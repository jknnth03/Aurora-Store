import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    // Keep one stylesheet so style order stays the same on every page.
    cssCodeSplit: false,
  },
  server: {
    port: 3000,
    host: true,
  },
});
