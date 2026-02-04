import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: {
    port: 3000,
    host: "0.0.0.0",
  },

  plugins: [react()],

  /**
   * Only expose frontend-safe env variables.
   * DO NOT expose SMTP / secrets here.
   */
  envPrefix: ["VITE_", "SUPABASE_", "GEMINI_"],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
