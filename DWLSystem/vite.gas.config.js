import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: "src/main.jsx",
      name: "DWLSystem",
      formats: ["iife"],
      fileName: "app",
    },
    cssCodeSplit: false,
    outDir: "dist-gas",
    emptyOutDir: true,
  },
});
