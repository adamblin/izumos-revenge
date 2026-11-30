import { defineStore } from "pinia";
import type { PuzzleBook, PuzzleSnapshot } from "./Puzzle";

/**
 * Persists puzzle progress in save files.
 * Narrat 4.1 only serialises custom stores: the plugin-level save()/load() hooks crash
 * because the save object never gets its "plugins" field.
 */
export function definePuzzlesStore(book: PuzzleBook) {
  return defineStore("puzzles", {
    actions: {
      save: (): PuzzleSnapshot => book.snapshot(),
      load: (snapshot?: PuzzleSnapshot) =>
        snapshot ? book.restore(snapshot) : book.clear(),
      reset: () => book.clear(),
    },
  });
}
