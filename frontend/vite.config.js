import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    // FastAPI backend (uvicorn app.main:app --port 8000); set API_PORT if 8000 is taken
    proxy: {
      "/api": `http://127.0.0.1:${process.env.API_PORT || 8000}`,
    },
  },
});
