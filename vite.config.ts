import { defineConfig, type Plugin, UserConfigExport } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "url";
import Narrat from "vite-plugin-narrat";
import packageJson from "./package.json";

/**
 * Content YAML files are merged into one config (and the game's own sections) when the game
 * starts, so narrat's hot update can't apply them to a running game: the page would keep
 * the old config without saying so. Reload the whole page instead.
 */
function reloadOnContentYaml(): Plugin {
  return {
    name: "reload-on-content-yaml",
    handleHotUpdate({ file, server, modules }) {
      // Vite gives paths with forward slashes on every platform
      if (/\/src\/content\/.*\.ya?ml$/.test(file)) {
        // Drop the cached transform first, or the reload could keep serving an old
        // (or half-written, empty) version of the file
        modules.forEach((mod) => server.moduleGraph.invalidateModule(mod));
        server.ws.send({ type: "full-reload" });
        return [];
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  process.env.VITE_BUILD_DATE = new Date().toLocaleString();
  process.env.VITE_BUILD_VERSION = packageJson?.version ?? "Unknown";
  process.env.VITE_GAME_NAME = packageJson?.name ?? "Unknown Game";
  const conf: UserConfigExport = {
    base: "",
    optimizeDeps: {
      exclude: ["steamworks.js"],
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    plugins: [vue(), Narrat(), reloadOnContentYaml()],
  };
  return conf;
});
