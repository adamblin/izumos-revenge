import type { FigureDefinition, FigureDefinitions } from "./Stage";

export interface StageDefinition {
  /** Folder the figure paths are relative to (like the characters' sprites). */
  imagesPath: string;
  figures: FigureDefinitions;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Validates the merged "stage" game config section (characters/stage.yaml).
 * Fails at startup with a clear message instead of mid-game.
 */
export function parseStageConfig(raw: unknown): StageDefinition {
  if (raw === undefined) return { imagesPath: "", figures: {} };
  const fail = (message: string): never => {
    throw new Error(`stage config: ${message}`);
  };
  if (!isObject(raw)) fail("must have imagesPath and figures.");
  const config = raw as Record<string, unknown>;
  const imagesPath = config.imagesPath ?? "";
  if (typeof imagesPath !== "string") fail('"imagesPath" must be a folder.');

  const figures: Record<string, Record<string, FigureDefinition>> = {};
  const rawFigures = config.figures ?? {};
  if (!isObject(rawFigures)) fail('"figures" must list characters by id.');
  for (const [character, poses] of Object.entries(rawFigures as object)) {
    if (!isObject(poses)) fail(`character "${character}" must list its poses.`);
    figures[character] = {};
    for (const [pose, value] of Object.entries(poses as object)) {
      const where = `figure "${character}.${pose}"`;
      // Either just the image path, or { image, height }
      const figure = typeof value === "string" ? { image: value } : value;
      if (
        !isObject(figure) ||
        typeof figure.image !== "string" ||
        !figure.image
      ) {
        fail(`${where} needs an image path.`);
      }
      const height = (figure as Record<string, unknown>).height;
      if (height !== undefined && (typeof height !== "number" || height <= 0)) {
        fail(
          `${where} "height" must be a share of the scene height, e.g. 0.8.`,
        );
      }
      figures[character][pose] = {
        image: (figure as Record<string, unknown>).image as string,
        height: height as number | undefined,
      };
    }
  }
  return { imagesPath: imagesPath as string, figures };
}
