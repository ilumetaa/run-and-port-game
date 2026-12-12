import { fileURLToPath } from "node:url";
import { mergeConfig } from "vite";
import originalConfig from "../game-source/vite.config";

// Keep the uploaded game's source and configuration unchanged. Only its
// build destination is adapted to this project's static hosting.
export default mergeConfig(originalConfig, {
  root: fileURLToPath(new URL("../game-source/", import.meta.url)),
  base: "./",
  build: {
    outDir: fileURLToPath(new URL("../public/game/", import.meta.url)),
    emptyOutDir: true,
  },
});