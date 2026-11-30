import {
  NarratPlugin,
  getImageUrl,
  getItemConfig,
  useInventory,
  type CommandPlugin,
  type CustomStores,
} from "narrat";
import { DomPuzzleView } from "./DomPuzzleView";
import { PuzzleBook, type PuzzleDefinition } from "./Puzzle";
import {
  createPuzzleCommands,
  type PuzzleInventory,
  type PuzzleRewarder,
} from "./puzzleCommands";
import { definePuzzlesStore } from "./puzzlesStore";
import { PUZZLE_TEXTS, type PuzzleTexts } from "./puzzleTexts";

/** What puzzle rewards may unlock on the world map. */
export interface ZoneUnlocker {
  unlockZone(zoneId: string): void;
  hasZone(zoneId: string): boolean;
}

/** narrat's inventory, as the puzzle window needs it. */
const narratInventory: PuzzleInventory = {
  items: () =>
    Object.values(useInventory().items)
      .filter((item) => item.amount > 0)
      .map((item) => {
        const config = getItemConfig(item.id);
        return {
          id: item.id,
          amount: item.amount,
          name: config?.name ?? item.id,
          iconUrl: config?.icon ? getImageUrl(config.icon) : "",
        };
      }),
};

/**
 * Rewards go through narrat's inventory, so the item reveal card shows them,
 * and through the world map, so unlocked zones are announced.
 */
function createRewarder(zones: ZoneUnlocker): PuzzleRewarder {
  return {
    grant(puzzle: PuzzleDefinition) {
      const inventory = useInventory();
      if (puzzle.type === "items" && puzzle.consume) {
        puzzle.requires.forEach((id) => inventory.remove({ id, amount: 1 }));
      }
      for (const [id, amount] of Object.entries(puzzle.reward.items)) {
        inventory.add({ id, amount });
      }
      if (puzzle.reward.zone) zones.unlockZone(puzzle.reward.zone);
    },
  };
}

/** Adapter between the PuzzleBook and narrat: commands, puzzle window, rewards and saves. */
export class PuzzlesPlugin extends NarratPlugin<unknown> {
  pluginId = "puzzles";
  customCommands: CommandPlugin<unknown>[];
  customStores: CustomStores;
  private readonly book: PuzzleBook;

  constructor(
    puzzles: readonly PuzzleDefinition[],
    zones: ZoneUnlocker,
    texts: PuzzleTexts = PUZZLE_TEXTS,
  ) {
    super();
    // Fail at startup, not when the puzzle is solved
    for (const puzzle of puzzles) {
      const zone = puzzle.reward.zone;
      if (zone && !zones.hasZone(zone)) {
        throw new Error(
          `puzzles config: puzzle "${puzzle.id}" rewards map zone "${zone}", which doesn't exist.`,
        );
      }
    }
    this.book = new PuzzleBook(puzzles);
    this.customCommands = createPuzzleCommands(
      this.book,
      new DomPuzzleView(texts),
      narratInventory,
      createRewarder(zones),
    ) as CommandPlugin<unknown>[];
    this.customStores = { puzzles: definePuzzlesStore(this.book) };
  }

  /** Called by narrat on "new game" and before loading a save. */
  reset(): void {
    this.book.clear();
  }
}
