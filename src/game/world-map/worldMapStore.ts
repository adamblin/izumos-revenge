import { defineStore } from "pinia";
import type { WorldMap, WorldMapSnapshot } from "./WorldMap";

/**
 * Persists the map in save files.
 * Narrat 4.1 only serialises custom stores: the plugin-level save()/load() hooks crash
 * because the save object never gets its "plugins" field.
 */
export function defineWorldMapStore(map: WorldMap) {
  return defineStore("worldMap", {
    actions: {
      save: (): WorldMapSnapshot => map.snapshot(),
      load: (snapshot?: WorldMapSnapshot) =>
        snapshot ? map.restore(snapshot) : map.clear(),
      reset: () => map.clear(),
    },
  });
}
