/** Every text of the world map UI, in one place so writers can change them. */
export const WORLD_MAP_TEXTS = {
  /** Button in the in-game menu bar and title of the map window. */
  menuLabel: "Map",
  travel: "Travel",
  youAreHere: "You are here",
  lockedName: "???",
  lockedTitle: "Unexplored",
  defaultHint: "Keep exploring and solving puzzles to reveal this place.",
  busy: "Finish what you are doing before travelling.",
  newBadge: "New",
  /** Notification shown by unlock_zone. */
  unlockedTitle: "New place on the map",
  pickAZone: "Choose a place on the map.",
};

export type WorldMapTexts = typeof WORLD_MAP_TEXTS;
