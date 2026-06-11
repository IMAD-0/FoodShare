import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    // Forward every /api/* request to the Spring Boot backend so the
    // frontend can call "/api/auth/login" without any CORS issues.
    // See setup.md section 4.2 for the full explanation.
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
        secure: false,
      },"/ws": {
          target: "http://localhost:8080",
          ws: true,
          changeOrigin: true,
        },"/uploads": {
            target: "http://localhost:8080",
            changeOrigin: true,
          },
    },
  },
});
