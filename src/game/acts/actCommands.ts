import { CommandPlugin } from "narrat";
import type { ActRegistry } from "./StoryCalendar";

/** Everything the act commands show on screen. Each call resolves when it's over. */
export interface ActStage {
  /** Sunset → night for the day that ends. The night stays on screen afterwards. */
  nightfall(day: number): Promise<void>;
  /** Fades the night left by nightfall() back to the game. */
  dismissNight(): Promise<void>;
  /** "Act II · Day 2" title card; replaces the night if there is one. */
  actCard(act: number, title?: string): Promise<void>;
}

interface StartActArgs {
  act: number;
  title?: string;
}

/**
 * Narrat script usage:
 *   start_act 2 "The market"   -> command: if another day was in progress, plays its
 *                                 nightfall first; then shows "Act II · Day 2 · The market"
 *                                 and waits for the player (title is optional)
 *   end_day                    -> command: plays the nightfall of the current day and
 *                                 fades back to the game (for the end of the last day)
 *   if (== (current_act?) 2):  -> query: current act/day, 0 before the first start_act
 */
export function createActCommands(
  calendar: ActRegistry,
  stage: ActStage,
): CommandPlugin<StartActArgs | Record<string, never>>[] {
  const startAct = CommandPlugin.FromOptions<StartActArgs>({
    keyword: "start_act",
    argTypes: [
      { name: "act", type: "number" },
      { name: "title", type: "string", optional: true },
    ],
    runner: async (cmd) => {
      const previous = calendar.currentAct();
      const dayAlreadyEnded = calendar.hasDayEnded();
      calendar.startAct(cmd.options.act);
      if (
        previous !== undefined &&
        previous !== cmd.options.act &&
        !dayAlreadyEnded
      ) {
        await stage.nightfall(previous);
      }
      await stage.actCard(cmd.options.act, cmd.options.title);
    },
  });

  const endDay = CommandPlugin.FromOptions<Record<string, never>>({
    keyword: "end_day",
    argTypes: [],
    runner: async () => {
      calendar.endDay();
      await stage.nightfall(calendar.currentAct()!);
      await stage.dismissNight();
    },
  });

  const currentAct = CommandPlugin.FromOptions<Record<string, never>>({
    keyword: "current_act?",
    argTypes: [],
    runner: async () => calendar.currentAct() ?? 0,
  });

  return [startAct, endDay, currentAct] as CommandPlugin<
    StartActArgs | Record<string, never>
  >[];
}
