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
      // Two pages: the portfolio at / and the 3D town showcase at /town/
      input: {
        main: path.resolve(__dirname, "index.html"),
        town: path.resolve(__dirname, "town/index.html"),
      },
    },
  },
});
