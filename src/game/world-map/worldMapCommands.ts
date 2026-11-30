import { CommandPlugin } from "narrat";
import type { ZoneDefinition, ZoneRegistry } from "./WorldMap";

/** Tells the player a zone was just unlocked. */
export interface ZoneUnlockAnnouncer {
  announce(zone: ZoneDefinition): void;
}

/** Opens the map from a script. */
export interface MapOpener {
  open(): void;
}

interface ZoneArgs {
  zoneId: string;
}

const ZONE_ARG = [{ name: "zoneId", type: "string" as const }];

/**
 * Narrat script usage:
 *   unlock_zone ch01_shrine          -> command: unlocks a zone (announces it the first time)
 *   if (zone_unlocked? ch01_shrine): -> query: true/false
 *   set_current_zone ch01_room       -> command: "you are here" marker (also unlocks it)
 *   open_map                         -> command: opens the map, as the menu button does
 */
export function createWorldMapCommands(
  zones: ZoneRegistry,
  announcer: ZoneUnlockAnnouncer,
  opener: MapOpener,
): CommandPlugin<ZoneArgs | Record<string, never>>[] {
  const unlockZone = CommandPlugin.FromOptions<ZoneArgs>({
    keyword: "unlock_zone",
    argTypes: ZONE_ARG,
    runner: async (cmd) => {
      const zone = zones.unlock(cmd.options.zoneId);
      if (zone) announcer.announce(zone);
    },
  });

  const zoneUnlocked = CommandPlugin.FromOptions<ZoneArgs>({
    keyword: "zone_unlocked?",
    argTypes: ZONE_ARG,
    runner: async (cmd) => zones.isUnlocked(cmd.options.zoneId),
  });

  const setCurrentZone = CommandPlugin.FromOptions<ZoneArgs>({
    keyword: "set_current_zone",
    argTypes: ZONE_ARG,
    runner: async (cmd) => zones.setCurrent(cmd.options.zoneId),
  });

  const openMap = CommandPlugin.FromOptions<Record<string, never>>({
    keyword: "open_map",
    argTypes: [],
    runner: async () => opener.open(),
  });

  return [unlockZone, zoneUnlocked, setCurrentZone, openMap] as CommandPlugin<
    ZoneArgs | Record<string, never>
  >[];
}
