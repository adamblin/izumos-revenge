/** Given automatically when a puzzle is solved. */
export interface PuzzleReward {
  /** Item id -> amount. */
  readonly items: Readonly<Record<string, number>>;
  /** World map zone to unlock. */
  readonly zone?: string;
}

interface PuzzleBase {
  readonly id: string;
  readonly title: string;
  readonly prompt: string;
  /** Revealed one by one when the player asks for help. */
  readonly hints: readonly string[];
  readonly reward: PuzzleReward;
}

/**
 * Type an answer (password, riddle) or, when symbols are given, turn one dial
 * per character of the answer (combination lock).
 */
export interface CodePuzzle extends PuzzleBase {
  readonly type: "code";
  readonly answer: string;
  readonly symbols?: readonly string[];
}

/** Use one item, or several together, from the inventory. */
export interface ItemsPuzzle extends PuzzleBase {
  readonly type: "items";
  readonly requires: readonly string[];
  /** Whether the required items disappear when the puzzle is solved. */
  readonly consume: boolean;
}

export type PuzzleDefinition = CodePuzzle | ItemsPuzzle;

/** What the player tried: a typed or dialled code, or a set of items. */
export type PuzzleAttempt =
  | { readonly type: "code"; readonly code: string }
  | { readonly type: "items"; readonly items: readonly string[] };

export interface PuzzleProgress {
  readonly solved: boolean;
  readonly attempts: number;
  readonly hintsShown: number;
}

export interface PuzzleSnapshot {
  solved: string[];
  attempts: Record<string, number>;
  hintsShown: Record<string, number>;
}

export class UnknownPuzzleError extends Error {
  constructor(puzzleId: string, validIds: readonly string[]) {
    super(
      `Puzzle "${puzzleId}" doesn't exist. Defined puzzles: ${validIds.join(", ") || "(none)"}. ` +
        `Puzzles are declared in each act's config/puzzles.yaml.`,
    );
    this.name = "UnknownPuzzleError";
  }
}

/**
 * Compares answers the way a player would expect: ignores case, accents,
 * surrounding spaces and repeated spaces ("  El  Dragón " === "el dragon").
 */
export function normalizeAnswer(answer: string): string {
  return answer
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function isCorrect(puzzle: PuzzleDefinition, attempt: PuzzleAttempt): boolean {
  if (puzzle.type === "code" && attempt.type === "code") {
    return normalizeAnswer(attempt.code) === normalizeAnswer(puzzle.answer);
  }
  if (puzzle.type === "items" && attempt.type === "items") {
    const chosen = new Set(attempt.items);
    return (
      chosen.size === puzzle.requires.length &&
      puzzle.requires.every((item) => chosen.has(item))
    );
  }
  return false;
}

/** Pure domain object: every puzzle of the game and how far the player got with each one. */
export class PuzzleBook {
  private readonly byId: Map<string, PuzzleDefinition>;
  private solved = new Set<string>();
  private attempts = new Map<string, number>();
  private hintsShown = new Map<string, number>();

  constructor(puzzles: readonly PuzzleDefinition[]) {
    this.byId = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  }

  puzzle(puzzleId: string): PuzzleDefinition {
    const puzzle = this.byId.get(puzzleId);
    if (!puzzle) throw new UnknownPuzzleError(puzzleId, [...this.byId.keys()]);
    return puzzle;
  }

  isSolved(puzzleId: string): boolean {
    this.puzzle(puzzleId);
    return this.solved.has(puzzleId);
  }

  progress(puzzleId: string): PuzzleProgress {
    this.puzzle(puzzleId);
    return {
      solved: this.solved.has(puzzleId),
      attempts: this.attempts.get(puzzleId) ?? 0,
      hintsShown: this.hintsShown.get(puzzleId) ?? 0,
    };
  }

  /** Records the attempt; returns true if it solves the puzzle. */
  attempt(puzzleId: string, attempt: PuzzleAttempt): boolean {
    const puzzle = this.puzzle(puzzleId);
    if (this.solved.has(puzzleId)) return true;
    this.attempts.set(puzzleId, (this.attempts.get(puzzleId) ?? 0) + 1);
    const correct = isCorrect(puzzle, attempt);
    if (correct) this.solved.add(puzzleId);
    return correct;
  }

  /** Hints revealed so far, in order. */
  shownHints(puzzleId: string): readonly string[] {
    return this.puzzle(puzzleId).hints.slice(
      0,
      this.progress(puzzleId).hintsShown,
    );
  }

  /** Reveals the next hint; undefined when there are no more. */
  revealHint(puzzleId: string): string | undefined {
    const { hints } = this.puzzle(puzzleId);
    const shown = this.hintsShown.get(puzzleId) ?? 0;
    if (shown >= hints.length) return undefined;
    this.hintsShown.set(puzzleId, shown + 1);
    return hints[shown];
  }

  snapshot(): PuzzleSnapshot {
    return {
      solved: [...this.solved],
      attempts: Object.fromEntries(this.attempts),
      hintsShown: Object.fromEntries(this.hintsShown),
    };
  }

  /** Puzzles that no longer exist are dropped, so old saves survive content changes. */
  restore(snapshot: PuzzleSnapshot): void {
    const known = (id: string) => this.byId.has(id);
    const knownEntries = (record: Record<string, number> = {}) =>
      new Map(Object.entries(record).filter(([id]) => known(id)));
    this.solved = new Set((snapshot.solved ?? []).filter(known));
    this.attempts = knownEntries(snapshot.attempts);
    this.hintsShown = knownEntries(snapshot.hintsShown);
  }

  clear(): void {
    this.solved = new Set();
    this.attempts = new Map();
    this.hintsShown = new Map();
  }
}
