import { defineContentModule } from "@/core/content/ContentModule";
import audio from "./config/audio.yaml";
import buttons from "./config/buttons.yaml";
import items from "./config/items.yaml";
import map from "./config/map.yaml";
import puzzles from "./config/puzzles.yaml";
import quests from "./config/quests.yaml";
import screens from "./config/screens.yaml";
import dialogs from "./scripts/dialogs.generated.narrat";
import intro from "./scripts/intro.narrat";
import travel from "./scripts/map.narrat";
import room from "./scripts/room.narrat";

/** Act 1 (day 1): Izumo wakes up locked in a room. */
export default defineContentModule({
  id: "act1-day1",
  scripts: [intro, room, travel, dialogs],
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
