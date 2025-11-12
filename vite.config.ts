import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [
    react(),
    cloudflare({
      // Ensure worker handles all requests, especially API routes
      configPath: "./wrangler.json",
    }),
  ],
  server: {
    allowedHosts: true,
    port: 5174, // Use a fixed port to match GOOGLE_REDIRECT_URI
    strictPort: false, // Allow fallback to other ports if 5174 is busy
  },
  build: {
    chunkSizeWarningLimit: 5000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
