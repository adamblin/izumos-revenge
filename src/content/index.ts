import type { ContentModule } from "@/core/content/ContentModule";
import characters from "./characters";
import act1 from "./acts/act1-day1";
import act2 from "./acts/act2-day2";
import act3 from "./acts/act3-day3";
import global from "./global";

/**
 * Every piece of content in the game.
 * The story has three acts, one per day: acts/act1-day1, act2-day2 and act3-day3.
 */
export const contentModules: readonly ContentModule[] = [
  global,
  characters,
  act1,
  act2,
  act3,
];
