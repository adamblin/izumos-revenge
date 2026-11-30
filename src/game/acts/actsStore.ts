import { defineStore } from "pinia";
import type { CalendarSnapshot, StoryCalendar } from "./StoryCalendar";

/**
 * Persists the current act in save files.
 * Narrat 4.1 only serialises custom stores: the plugin-level save()/load() hooks crash
 * because the save object never gets its "plugins" field.
 */
export function defineActsStore(calendar: StoryCalendar) {
  return defineStore("acts", {
    actions: {
      save: (): CalendarSnapshot => calendar.snapshot(),
      load: (snapshot?: CalendarSnapshot) => calendar.restore(snapshot ?? {}),
      reset: () => calendar.clear(),
    },
  });
}
