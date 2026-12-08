import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "https://meng-chong-shi-guang.vercel.app",
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
