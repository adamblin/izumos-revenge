// TEMPLATE - copy this folder, rename it (e.g. act2-day2) and replace every "actX"
// with the act number (act2). Then register the new module in src/content/index.ts.
import { defineContentModule } from "@/core/content/ContentModule";
import audio from "./config/audio.yaml";
import buttons from "./config/buttons.yaml";
import items from "./config/items.yaml";
import map from "./config/map.yaml";
import puzzles from "./config/puzzles.yaml";
import quests from "./config/quests.yaml";
import screens from "./config/screens.yaml";
import start from "./scripts/start.narrat";

/** Act X (day X) - <title>: <one line summary>. */
export default defineContentModule({
  id: "actX-dayX",
  scripts: [start],
  config: {
    audio: [audio],
    buttons: [buttons],
    items: [items],
    quests: [quests],
    screens: [screens],
  },
  gameConfig: {
    worldMap: [map],
    puzzles: [puzzles],
  },
});
