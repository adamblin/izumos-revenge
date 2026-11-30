import type { NarratPluginObject } from "narrat";
import type { GameConfig } from "../../core/content/ContentAssembler";
import { USE_STEAM } from "../../constants";
import { SingleLineDialogPlugin } from "../dialog/SingleLineDialogPlugin";
import { DomItemRevealView } from "../item-reveal/DomItemRevealView";
import { ItemRevealPlugin } from "../item-reveal/ItemRevealPlugin";
import { ItemRevealQueue } from "../item-reveal/ItemRevealQueue";
import { KonpiraPlugin } from "../konpira/KonpiraPlugin";
import { VisitTracker } from "../visits/VisitTracker";
import { VisitsPlugin } from "../visits/VisitsPlugin";
import { parseWorldMapConfig } from "../world-map/worldMapConfig";
import { WorldMapPlugin } from "../world-map/WorldMapPlugin";
import { SteamPlugin } from "./SteamPlugin";

/**
 * Every engine extension the game uses. Add new mechanics here, nowhere else.
 * gameConfig holds the content sections narrat doesn't know about (ContentModule.gameConfig).
 */
export function createPlugins(
  gameConfig: GameConfig,
): NarratPluginObject<unknown>[] {
  const plugins: NarratPluginObject<unknown>[] = [
    new VisitsPlugin(new VisitTracker()),
    new SingleLineDialogPlugin(),
    new KonpiraPlugin(),
    new WorldMapPlugin(parseWorldMapConfig(gameConfig.worldMap)),
    new ItemRevealPlugin(
      new ItemRevealQueue(
        new DomItemRevealView({ label: "Item obtained", durationMs: 3500 }),
      ),
    ),
  ];
  if (USE_STEAM) {
    plugins.push(new SteamPlugin());
  }
  return plugins;
}
