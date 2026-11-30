import {
  NarratPlugin,
  useInventory,
  useScreens,
  useVM,
  type CommandPlugin,
  type CustomStores,
} from "narrat";
import { defineStore } from "pinia";
import { NarratStageView, OBJECT_ELEMENT_PREFIX } from "./NarratStageView";
import { Stage, type StageSnapshot } from "./Stage";
import {
  createStageCommands,
  syncStage,
  type ScreenTracker,
} from "./stageCommands";
import type { StageDefinition } from "./stageConfig";

/** Screen actions after which the room the player is in may have changed. */
const SCREEN_CHANGES = ["setScreen", "transitionScreen", "loadSaveData"];

const screenTracker: ScreenTracker = {
  current: () => useScreens().layers[0]?.screen ?? undefined,
};

/**
 * Adapter between the Stage and narrat: show_character / hide_character commands,
 * figures that stay in their room (drawn when it is shown, removed when the player
 * leaves), clicks on figures, and saves.
 */
export class StagePlugin extends NarratPlugin<unknown> {
  pluginId = "stage";
  customCommands: CommandPlugin<unknown>[];
  customStores: CustomStores;
  private readonly stage: Stage;
  private readonly view: NarratStageView;
  private unsubscribe?: () => void;
  private syncing = Promise.resolve();

  constructor(definition: StageDefinition) {
    super();
    const stage = new Stage(definition.figures);
    this.stage = stage;
    this.view = new NarratStageView(definition.imagesPath);
    this.customCommands = createStageCommands(
      stage,
      this.view,
      screenTracker,
    ) as CommandPlugin<unknown>[];
    // Narrat 4.1 only serialises custom stores (plugin-level save/load hooks crash)
    this.customStores = {
      stage: defineStore("stage", {
        actions: {
          save: (): StageSnapshot => stage.snapshot(),
          load: (snapshot?: StageSnapshot) => stage.restore(snapshot ?? []),
          reset: () => stage.clear(),
        },
      }),
    };
  }

  onGameMounted(): void {
    this.unsubscribe = useScreens().$onAction(({ name, after }) => {
      if (!SCREEN_CHANGES.includes(name)) return;
      // After every store has been loaded too, so saved sprites are found
      after(() => setTimeout(() => this.sync(), 0));
    }, true);
    document.addEventListener("click", this.onClick, true);
    this.sync();
  }

  onGameUnmounted(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    document.removeEventListener("click", this.onClick, true);
  }

  /** Called by narrat on "new game" and before loading a save. */
  reset(): void {
    this.stage.clear();
  }

  /** Syncs run one after another so two quick screen changes can't draw a figure twice. */
  private sync(): void {
    this.syncing = this.syncing
      .then(() => syncStage(this.stage, this.view, screenTracker.current()))
      .catch((error) => console.error(error));
  }

  /** Clicking a figure runs its label, like a hotspot: only when no script is running. */
  private readonly onClick = (event: MouseEvent) => {
    const element = (event.target as HTMLElement | null)?.closest?.(
      ".stage-figure--clickable",
    );
    if (!element) return;
    const figure = this.stage.byObject(
      element.id.replace(OBJECT_ELEMENT_PREFIX, ""),
    );
    if (!figure?.clickLabel) return;
    event.stopPropagation();
    if (useInventory().isInteractionTagBlocked("default")) return;
    void useVM().jumpToLabel(figure.clickLabel);
  };
}
