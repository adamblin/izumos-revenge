import type { PuzzleDefinition, PuzzleReward } from "./Puzzle";

class PuzzleConfigError extends Error {
  constructor(message: string) {
    super(`puzzles config: ${message}`);
    this.name = "PuzzleConfigError";
  }
}

type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function requireString(raw: Raw, key: string, where: string): string {
  const value = raw[key];
  // YAML turns answers like 1234 into numbers: accept them as text
  if (typeof value === "number") return String(value);
  if (typeof value !== "string" || value.trim() === "") {
    throw new PuzzleConfigError(`${where} needs a "${key}" text.`);
  }
  return value;
}

function stringList(raw: Raw, key: string, where: string): string[] {
  const value = raw[key] ?? [];
  if (
    !Array.isArray(value) ||
    value.some(
      (entry) => typeof entry !== "string" && typeof entry !== "number",
    )
  ) {
    throw new PuzzleConfigError(`${where} "${key}" must be a list of texts.`);
  }
  return value.map(String);
}

function parseReward(raw: unknown, where: string): PuzzleReward {
  if (raw === undefined) return { items: {} };
  if (!isObject(raw)) {
    throw new PuzzleConfigError(
      `${where} "reward" must have items and/or zone.`,
    );
  }
  const items = raw.items ?? {};
  if (
    !isObject(items) ||
    Object.values(items).some(
      (amount) => typeof amount !== "number" || amount < 1,
    )
  ) {
    throw new PuzzleConfigError(
      `${where} reward "items" must be "item_id: amount" pairs.`,
    );
  }
  const zone = raw.zone;
  if (zone !== undefined && typeof zone !== "string") {
    throw new PuzzleConfigError(`${where} reward "zone" must be a zone id.`);
  }
  return { items: items as Record<string, number>, zone };
}

function parsePuzzle(id: string, raw: unknown): PuzzleDefinition {
  const where = `puzzle "${id}"`;
  if (!isObject(raw))
    throw new PuzzleConfigError(`${where} must be an object.`);
  const base = {
    id,
    title: requireString(raw, "title", where),
    prompt: requireString(raw, "prompt", where),
    hints: stringList(raw, "hints", where),
    reward: parseReward(raw.reward, where),
  };

  if (raw.type === "code") {
    const answer = requireString(raw, "answer", where);
    if (raw.symbols === undefined) return { ...base, type: "code", answer };
    const symbols = stringList(raw, "symbols", where);
    const wrong = [...answer].filter((char) => !symbols.includes(char));
    if (symbols.some((symbol) => [...symbol].length !== 1)) {
      throw new PuzzleConfigError(
        `${where} "symbols" must be single characters.`,
      );
    }
    if (wrong.length > 0) {
      throw new PuzzleConfigError(
        `${where} answer uses "${wrong.join("")}", which is not in its symbols.`,
      );
    }
    return { ...base, type: "code", answer, symbols };
  }

  if (raw.type === "items") {
    const requires = stringList(raw, "requires", where);
    if (requires.length === 0) {
      throw new PuzzleConfigError(
        `${where} needs at least one item in "requires".`,
      );
    }
    const consume = raw.consume ?? true;
    if (typeof consume !== "boolean") {
      throw new PuzzleConfigError(`${where} "consume" must be true or false.`);
    }
    return { ...base, type: "items", requires, consume };
  }

  throw new PuzzleConfigError(`${where} "type" must be "code" or "items".`);
}

/**
 * Validates the merged "puzzles" game config section (every act's puzzles.yaml).
 * Fails at startup with a clear message instead of mid-game.
 */
export function parsePuzzleConfig(raw: unknown): PuzzleDefinition[] {
  if (raw === undefined) return [];
  const puzzles = isObject(raw) ? (raw.puzzles ?? {}) : undefined;
  if (!isObject(puzzles)) {
    throw new PuzzleConfigError('"puzzles" must be a list of puzzles by id.');
  }
  return Object.entries(puzzles).map(([id, puzzle]) => parsePuzzle(id, puzzle));
}
