import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const proxy = { "/api": "http://localhost:3001" };

export default defineConfig(({ mode }) => {
  // Le jeu en ligne n'est proposé que s'il y a une base derrière. Seul ce oui ou non arrive dans la page.
  const enLigne = !!(process.env.DATABASE_URL || loadEnv(mode, process.cwd()).VITE_EN_LIGNE);
  return {
    plugins: [react()],
    define: { __EN_LIGNE__: JSON.stringify(enLigne) },
    server: { port: 5173, proxy },
    preview: { proxy },
    build: { target: "es2022" },
  };
});
