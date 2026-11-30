import { getCommonConfig, getImageUrl, useScreenObjects } from "narrat";
import type { FigureDefinition, StagePosition } from "./Stage";
import type { ShowOptions, StageView } from "./stageCommands";

/** Must match the opacity transition of .stage-figure in main.css. */
const FADE_MS = 350;
/** Tallest a figure can be, as a share of the scene height (full bodies get scaled down). */
const MAX_HEIGHT = 0.95;
/** Widest a figure can be, as a share of the scene width. */
const MAX_WIDTH = 0.5;
/** Horizontal centre of each position, as a share of the scene width. */
const POSITION_X: Record<StagePosition, number> = {
  left: 0.22,
  center: 0.5,
  right: 0.78,
};

/** narrat renders each screen object with this element id. */
export const OBJECT_ELEMENT_PREFIX = "viewport-object-";

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function naturalSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () =>
      reject(new Error(`show_character: image not found: ${url}`));
    image.src = url;
  });
}

/**
 * Draws figures as narrat sprites, so they are part of the scene (under the dialogue)
 * and are saved with the game. Each figure stands on the bottom edge of the scene.
 */
export class NarratStageView implements StageView {
  constructor(private readonly imagesPath: string) {}

  async show(
    figure: FigureDefinition,
    position: StagePosition,
    { fade, clickable }: ShowOptions,
  ): Promise<string> {
    const image = `${this.imagesPath}${figure.image}`;
    const size = await naturalSize(getImageUrl(image));
    const scene = getCommonConfig().layout.backgrounds;
    const scale = figure.height
      ? (scene.height * figure.height) / size.height
      : Math.min(
          1,
          (scene.height * MAX_HEIGHT) / size.height,
          (scene.width * MAX_WIDTH) / size.width,
        );

    const objects = useScreenObjects();
    const sprite = objects.createSprite({
      image,
      x: scene.width * POSITION_X[position] - (size.width * scale) / 2,
      y: scene.height - size.height * scale,
      width: size.width,
      height: size.height,
      scale,
      opacity: fade ? 0 : 1,
      cssClass: clickable
        ? "stage-figure stage-figure--clickable"
        : "stage-figure",
    });
    if (fade) {
      // Next frame, so the CSS transition sees the change from 0 to 1
      await new Promise(requestAnimationFrame);
      objects.getObject(sprite.id).opacity = 1;
      await delay(FADE_MS);
    }
    return sprite.id;
  }

  async hide(objectId: string, fade: boolean): Promise<void> {
    const objects = useScreenObjects();
    const figure = objects.getObject(objectId);
    if (!figure) return;
    if (fade) {
      figure.opacity = 0;
      await delay(FADE_MS);
    }
    objects.destroyObject(objectId);
  }

  isDrawn(objectId: string): boolean {
    return !!useScreenObjects().getObject(objectId);
  }
}
