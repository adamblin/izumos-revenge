import { CommandPlugin } from "narrat";
import type { PuzzleAttempt, PuzzleBook, PuzzleDefinition } from "./Puzzle";

export interface InventoryItem {
  readonly id: string;
  readonly name: string;
  readonly iconUrl: string;
  readonly amount: number;
}

/** The player's items, as the puzzle window needs them. */
export interface PuzzleInventory {
  items(): InventoryItem[];
}

/** Gives the puzzle's reward (and takes the consumed items). */
export interface PuzzleRewarder {
  grant(puzzle: PuzzleDefinition): void;
}

/** One opening of the puzzle window: what it shows and what it can do. */
export interface PuzzleSession {
  readonly puzzle: PuzzleDefinition;
  readonly inventory: readonly InventoryItem[];
  readonly shownHints: readonly string[];
  hintsLeft(): number;
  revealHint(): string | undefined;
  /** True if the attempt solves the puzzle. */
  attempt(attempt: PuzzleAttempt): boolean;
}

export interface PuzzleView {
  /** Resolves true once the puzzle is solved, false if the player leaves it. */
  open(session: PuzzleSession): Promise<boolean>;
}

interface PuzzleArgs {
  puzzleId: string;
}

const PUZZLE_ARG = [{ name: "puzzleId", type: "string" as const }];

/**
 * Narrat script usage:
 *   if (solve_puzzle act1_desk_lock):   -> opens the puzzle; true when solved (and the reward
 *                                          has been given), false if the player leaves it.
 *                                          Already solved: true straight away, no window.
 *   if (puzzle_solved? act1_desk_lock): -> query: true/false
 *   if (> (puzzle_attempts? act1_desk_lock) 3):  -> query: wrong + right attempts so far
 */
export function createPuzzleCommands(
  book: PuzzleBook,
  view: PuzzleView,
  inventory: PuzzleInventory,
  rewarder: PuzzleRewarder,
): CommandPlugin<PuzzleArgs>[] {
  const solvePuzzle = CommandPlugin.FromOptions<PuzzleArgs>({
    keyword: "solve_puzzle",
    argTypes: PUZZLE_ARG,
    runner: async (cmd) => {
      const id = cmd.options.puzzleId;
      const puzzle = book.puzzle(id);
      if (book.isSolved(id)) return true;

      const solved = await view.open({
        puzzle,
        inventory: inventory.items(),
        shownHints: book.shownHints(id),
        hintsLeft: () => puzzle.hints.length - book.progress(id).hintsShown,
        revealHint: () => book.revealHint(id),
        attempt: (attempt) => book.attempt(id, attempt),
      });
      if (solved) rewarder.grant(puzzle);
      return solved;
    },
  });

  const puzzleSolved = CommandPlugin.FromOptions<PuzzleArgs>({
    keyword: "puzzle_solved?",
    argTypes: PUZZLE_ARG,
    runner: async (cmd) => book.isSolved(cmd.options.puzzleId),
  });

  const puzzleAttempts = CommandPlugin.FromOptions<PuzzleArgs>({
    keyword: "puzzle_attempts?",
    argTypes: PUZZLE_ARG,
    runner: async (cmd) => book.progress(cmd.options.puzzleId).attempts,
  });

  return [solvePuzzle, puzzleSolved, puzzleAttempts];
}
