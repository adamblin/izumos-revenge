import { defineContentModule } from "@/core/content/ContentModule";
import audio from "./config/audio.yaml";
import buttons from "./config/buttons.yaml";
import items from "./config/items.yaml";
import map from "./config/map.yaml";
import puzzles from "./config/puzzles.yaml";
import quests from "./config/quests.yaml";
import screens from "./config/screens.yaml";
import dialogs from "./scripts/dialogs.generated.narrat";
import start from "./scripts/start.narrat";

/** Act 3 (day 3). Not written yet. */
export default defineContentModule({
  id: "act3-day3",
  scripts: [start, dialogs],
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
