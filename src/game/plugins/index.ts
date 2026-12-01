import type { NarratPluginObject } from "narrat";
import type { GameConfig } from "../../core/content/ContentAssembler";
import { USE_STEAM } from "../../constants";
import { ActsPlugin } from "../acts/ActsPlugin";
import { SingleLineDialogPlugin } from "../dialog/SingleLineDialogPlugin";
import { DomItemRevealView } from "../item-reveal/DomItemRevealView";
import { ItemRevealPlugin } from "../item-reveal/ItemRevealPlugin";
import { ItemRevealQueue } from "../item-reveal/ItemRevealQueue";
import { KonpiraPlugin } from "../konpira/KonpiraPlugin";
import { VisitTracker } from "../visits/VisitTracker";
import { VisitsPlugin } from "../visits/VisitsPlugin";
import { FlashbackPlugin } from "../flashback/FlashbackPlugin";
import { parsePuzzleConfig } from "../puzzles/puzzleConfig";
import { parseStageConfig } from "../stage/stageConfig";
import { StagePlugin } from "../stage/StagePlugin";
import { PuzzlesPlugin } from "../puzzles/PuzzlesPlugin";
import { parseWorldMapConfig } from "../world-map/worldMapConfig";
import { WorldMapPlugin } from "../world-map/WorldMapPlugin";
import { SteamPlugin } from "./SteamPlugin";

/** The story is told in three acts, one per day. */
const STORY_ACTS = 3;

/**
 * Every engine extension the game uses. Add new mechanics here, nowhere else.
 * gameConfig holds the content sections narrat doesn't know about (ContentModule.gameConfig).
 */
export function createPlugins(
  gameConfig: GameConfig,
): NarratPluginObject<unknown>[] {
  const worldMap = new WorldMapPlugin(parseWorldMapConfig(gameConfig.worldMap));
  const plugins: NarratPluginObject<unknown>[] = [
    new VisitsPlugin(new VisitTracker()),
    new ActsPlugin(STORY_ACTS),
    new SingleLineDialogPlugin(),
    new StagePlugin(parseStageConfig(gameConfig.stage)),
    new KonpiraPlugin(),
    new FlashbackPlugin(),
    worldMap,
    new PuzzlesPlugin(parsePuzzleConfig(gameConfig.puzzles), worldMap),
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
