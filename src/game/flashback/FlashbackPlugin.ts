import { CommandPlugin, NarratPlugin, useScreens } from "narrat";
import { DomFlashbackView } from "./DomFlashbackView";

/**
 * Narrat script usage:
 *   start_flashback act1_room           -> clouds close in, the scene changes behind them
 *                                          and they part to reveal the memory
 *   end_flashback act2_samurai_room     -> the same, back to the present
 * The screen is optional in both.
 */
export class FlashbackPlugin extends NarratPlugin<unknown> {
  pluginId = "flashback";
  customCommands: CommandPlugin<unknown>[];

  constructor(view = new DomFlashbackView()) {
    super();
    const transition = (keyword: string) =>
      CommandPlugin.FromOptions<{ screen?: string }>({
        keyword,
        argTypes: [{ name: "screen", type: "string", optional: true }],
        runner: async (cmd) => {
          const { screen } = cmd.options;
          await view.play(
            screen ? () => useScreens().setScreen(screen, 0) : undefined,
          );
        },
      }) as CommandPlugin<unknown>;
    this.customCommands = [
      transition("start_flashback"),
      transition("end_flashback"),
    ];
  }
}
