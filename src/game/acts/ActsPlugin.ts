import { NarratPlugin, type CommandPlugin, type CustomStores } from "narrat";
import { reactive, watchEffect, type WatchStopHandle } from "vue";
import { createActCommands } from "./actCommands";
import { defineActsStore } from "./actsStore";
import { ACT_TEXTS, type ActTexts } from "./actTexts";
import { DomActStage, DomDayBadge } from "./DomActViews";
import { StoryCalendar } from "./StoryCalendar";

/**
 * Adapter between the StoryCalendar and narrat: start_act / end_day / current_act? commands,
 * the day badge while playing, and persistence in saves.
 */
export class ActsPlugin extends NarratPlugin<unknown> {
  pluginId = "acts";
  customCommands: CommandPlugin<unknown>[];
  customStores: CustomStores;
  private readonly calendar: StoryCalendar;
  private readonly badge: DomDayBadge;
  private stopBadgeWatcher?: WatchStopHandle;

  constructor(actCount: number, texts: ActTexts = ACT_TEXTS) {
    super();
    // Reactive so the day badge follows start_act, loads and new games on its own
    const calendar = reactive(new StoryCalendar(actCount)) as StoryCalendar;
    this.calendar = calendar;
    this.badge = new DomDayBadge(texts);
    this.customCommands = createActCommands(
      calendar,
      new DomActStage(texts),
    ) as CommandPlugin<unknown>[];
    this.customStores = { acts: defineActsStore(calendar) };
  }

  onGameMounted(): void {
    this.badge.mount();
    this.stopBadgeWatcher = watchEffect(() =>
      this.badge.show(this.calendar.currentAct()),
    );
  }

  onGameUnmounted(): void {
    this.stopBadgeWatcher?.();
    this.stopBadgeWatcher = undefined;
    this.badge.unmount();
  }

  /** Called by narrat on "new game" and before loading a save. */
  reset(): void {
    this.calendar.clear();
  }
}
