export type StagePosition = "left" | "center" | "right";

export const STAGE_POSITIONS: readonly StagePosition[] = [
  "left",
  "center",
  "right",
];

export interface FigureDefinition {
  /** Relative to the characters' images folder. */
  readonly image: string;
  /** Height on screen as a share of the scene height; by default the image fits the scene. */
  readonly height?: number;
}

/** Character id -> pose -> figure. */
export type FigureDefinitions = Readonly<
  Record<string, Readonly<Record<string, FigureDefinition>>>
>;

/**
 * A character standing in a room (screen). It stays there until hidden: it is drawn
 * whenever that screen is shown and removed while the player is elsewhere.
 */
export interface PlacedFigure {
  character: string;
  pose: string;
  position: StagePosition;
  screen: string;
  /** Narrat label run when the player clicks the figure. */
  clickLabel?: string;
  /** Screen object currently drawing it; undefined while its room isn't shown. */
  objectId?: string;
}

export type StageSnapshot = PlacedFigure[];

export class UnknownFigureError extends Error {
  constructor(message: string) {
    super(
      `${message} Figures are declared in src/content/characters/stage.yaml.`,
    );
    this.name = "UnknownFigureError";
  }
}

/** Pure domain object: which characters are in which room, in which pose and where. */
export class Stage {
  private placed = new Map<string, PlacedFigure>();

  constructor(private readonly figures: FigureDefinitions) {}

  /** A pose's figure; fails with the valid options if the character or pose is wrong. */
  figure(character: string, pose: string): FigureDefinition {
    const poses = this.figures[character];
    if (!poses) {
      const valid = Object.keys(this.figures).join(", ") || "(none)";
      throw new UnknownFigureError(
        `Character "${character}" has no figures. Characters with figures: ${valid}.`,
      );
    }
    const figure = poses[pose];
    if (!figure) {
      throw new UnknownFigureError(
        `Character "${character}" has no figure "${pose}". Poses: ${Object.keys(poses).join(", ")}.`,
      );
    }
    return figure;
  }

  /** A character can only be in one room at a time. */
  placement(character: string): PlacedFigure | undefined {
    return this.placed.get(character);
  }

  all(): PlacedFigure[] {
    return [...this.placed.values()];
  }

  inScreen(screen: string | undefined): PlacedFigure[] {
    return this.all().filter((figure) => figure.screen === screen);
  }

  /** Finds the figure drawn by a screen object (to know who was clicked). */
  byObject(objectId: string): PlacedFigure | undefined {
    return this.all().find((figure) => figure.objectId === objectId);
  }

  place(figure: PlacedFigure): void {
    this.placed.set(figure.character, figure);
  }

  setObject(character: string, objectId: string | undefined): void {
    const figure = this.placed.get(character);
    if (figure) figure.objectId = objectId;
  }

  remove(character: string): void {
    this.placed.delete(character);
  }

  snapshot(): StageSnapshot {
    return this.all().map((figure) => ({ ...figure }));
  }

  restore(snapshot: StageSnapshot): void {
    this.placed = new Map(
      snapshot.map((figure) => [figure.character, { ...figure }]),
    );
  }

  clear(): void {
    this.placed.clear();
  }
}
