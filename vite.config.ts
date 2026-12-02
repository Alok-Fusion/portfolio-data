import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      // Two pages: the 3D town at / and the classic portfolio at /classic/
      input: {
        main: path.resolve(__dirname, "index.html"),
        classic: path.resolve(__dirname, "classic/index.html"),
      },
    },
  },
});
