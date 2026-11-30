import { CommandPlugin } from "narrat";
import {
  STAGE_POSITIONS,
  type FigureDefinition,
  type PlacedFigure,
  type Stage,
  type StagePosition,
} from "./Stage";

export interface ShowOptions {
  /** Fade in and wait for it (script commands) or appear at once (entering a room). */
  fade: boolean;
  clickable: boolean;
}

/** Draws and removes figures on the scene. */
export interface StageView {
  /** Resolves with the id of the object that draws the figure. */
  show(
    figure: FigureDefinition,
    position: StagePosition,
    options: ShowOptions,
  ): Promise<string>;
  hide(objectId: string, fade: boolean): Promise<void>;
  isDrawn(objectId: string): boolean;
}

/** The room (screen) the player is in. */
export interface ScreenTracker {
  current(): string | undefined;
}

interface ShowArgs {
  character: string;
  pose: string;
  position?: string;
  clickLabel?: string;
}

interface HideArgs {
  character: string;
}

function isPosition(value: string): value is StagePosition {
  return (STAGE_POSITIONS as readonly string[]).includes(value);
}

/**
 * Keeps the drawn figures in line with the room the player is in:
 * draws the ones that live in it and removes the rest. Run on every screen change.
 */
export async function syncStage(
  stage: Stage,
  view: StageView,
  screen: string | undefined,
): Promise<void> {
  for (const figure of stage.all()) {
    const drawn =
      figure.objectId !== undefined && view.isDrawn(figure.objectId);
    if (figure.screen === screen && !drawn) {
      stage.setObject(figure.character, undefined);
      const objectId = await view.show(
        stage.figure(figure.character, figure.pose),
        figure.position,
        { fade: false, clickable: !!figure.clickLabel },
      );
      // The player may have left the room (or the figure changed) while the image loaded
      if (
        stage.placement(figure.character) === figure &&
        figure.screen === screen
      ) {
        stage.setObject(figure.character, objectId);
      } else {
        await view.hide(objectId, false);
      }
    } else if (figure.screen !== screen && figure.objectId !== undefined) {
      if (drawn) await view.hide(figure.objectId, false);
      stage.setObject(figure.character, undefined);
    }
  }
}

/**
 * Narrat script usage:
 *   show_character itakura abanico right            -> the character appears in the current room
 *                                                      (left, center (default) or right), or changes
 *                                                      pose / place, and stays in that room
 *   show_character itakura abanico right act2_talk  -> same, and clicking him runs act2_talk
 *   hide_character itakura                          -> takes the character out of their room
 *   hide_characters                                 -> takes everyone out of the current room
 */
export function createStageCommands(
  stage: Stage,
  view: StageView,
  screens: ScreenTracker,
): CommandPlugin<ShowArgs | HideArgs | Record<string, never>>[] {
  const hide = async (character: string) => {
    const placed = stage.placement(character);
    if (!placed) return;
    stage.remove(character);
    if (placed.objectId) await view.hide(placed.objectId, true);
  };

  const showCharacter = CommandPlugin.FromOptions<ShowArgs>({
    keyword: "show_character",
    argTypes: [
      { name: "character", type: "string" },
      { name: "pose", type: "string" },
      { name: "position", type: "string", optional: true },
      { name: "clickLabel", type: "string", optional: true },
    ],
    runner: async (cmd) => {
      const { character, pose, clickLabel } = cmd.options;
      const position = cmd.options.position ?? "center";
      if (!isPosition(position)) {
        throw new Error(
          `show_character: unknown position "${position}". Use: ${STAGE_POSITIONS.join(", ")}.`,
        );
      }
      const screen = screens.current();
      if (!screen) {
        throw new Error(
          "show_character: use set_screen before showing a character.",
        );
      }
      const figure = stage.figure(character, pose);
      const previous = stage.placement(character);
      // The new pose fades in over the old one, then the old one goes
      const objectId = await view.show(figure, position, {
        fade: true,
        clickable: !!clickLabel,
      });
      const placed: PlacedFigure = {
        character,
        pose,
        position,
        screen,
        clickLabel,
        objectId,
      };
      stage.place(placed);
      if (previous?.objectId) await view.hide(previous.objectId, true);
    },
  });

  const hideCharacter = CommandPlugin.FromOptions<HideArgs>({
    keyword: "hide_character",
    argTypes: [{ name: "character", type: "string" }],
    runner: async (cmd) => hide(cmd.options.character),
  });

  const hideCharacters = CommandPlugin.FromOptions<Record<string, never>>({
    keyword: "hide_characters",
    argTypes: [],
    runner: async () => {
      const here = stage.inScreen(screens.current());
      await Promise.all(here.map(({ character }) => hide(character)));
    },
  });

  return [showCharacter, hideCharacter, hideCharacters] as CommandPlugin<
    ShowArgs | HideArgs | Record<string, never>
  >[];
}
