import {
  NarratPlugin,
  getImageUrl,
  useInventory,
  useMenu,
  useNotifications,
  useVM,
  type CommandPlugin,
  type CustomMenuButton,
  type CustomStores,
} from "narrat";
import { reactive, watchEffect, type WatchStopHandle } from "vue";
import {
  WorldMap,
  type WorldMapDefinition,
  type ZoneDefinition,
} from "./WorldMap";
import { createWorldMapCommands } from "./worldMapCommands";
import { defineWorldMapStore } from "./worldMapStore";
import { createWorldMapTab, type Traveler } from "./WorldMapTab";
import { WORLD_MAP_TEXTS, type WorldMapTexts } from "./worldMapTexts";

const MENU_ID = "map";
/** narrat gives menu buttons the id "<menu id>-menu-button". */
const MENU_BUTTON_ID = `${MENU_ID}-menu-button`;
const TAB_COMPONENT = "WorldMapTab";

/** Travelling = closing the menu and jumping to the zone's label, like a hotspot click. */
const narratTraveler: Traveler = {
  canTravel: () => !useInventory().isInteractionTagBlocked("default"),
  travel(zone: ZoneDefinition) {
    useMenu().closeMenu();
    void useVM().jumpToLabel(zone.action);
  },
};

/**
 * Adapter between the WorldMap and narrat: adds the "Map" button to the in-game
 * menu bar, exposes the script commands and persists the map in saves.
 */
export class WorldMapPlugin extends NarratPlugin<unknown> {
  pluginId = "world-map";
  customCommands: CommandPlugin<unknown>[];
  customStores: CustomStores;
  customMenuButtons: CustomMenuButton[];
  private readonly map: WorldMap;
  private stopNewsWatcher?: WatchStopHandle;

  constructor(
    definition: WorldMapDefinition,
    texts: WorldMapTexts = WORLD_MAP_TEXTS,
  ) {
    super();
    // Reactive so the map window and the menu button update on their own
    const map = reactive(new WorldMap(definition)) as WorldMap;
    this.map = map;

    this.customCommands = createWorldMapCommands(
      map,
      {
        announce: (zone) =>
          void useNotifications().addNotification(
            texts.unlockedTitle,
            zone.name,
          ),
      },
      { open: () => useMenu().openMenu(MENU_ID) },
    ) as CommandPlugin<unknown>[];

    this.customStores = { worldMap: defineWorldMapStore(map) };

    this.customMenuButtons = [
      {
        menuId: MENU_ID,
        config: {
          id: MENU_ID,
          label: texts.menuLabel,
          cssId: MENU_BUTTON_ID,
          cssClass: "world-map-menu",
          activeTab: 0,
          tabs: [
            {
              id: "world-map-tab",
              text: texts.menuLabel,
              component: TAB_COMPONENT,
            },
          ],
        },
        components: {
          [TAB_COMPONENT]: createWorldMapTab({
            map,
            traveler: narratTraveler,
            texts,
            imageUrl: getImageUrl,
          }),
        },
      },
    ];
  }

  /** Marks the menu button while there are unlocked zones the player hasn't seen yet. */
  onGameMounted(): void {
    this.stopNewsWatcher = watchEffect(() => {
      const hasNews = this.map.hasUnseen();
      document
        .getElementById(MENU_BUTTON_ID)
        ?.classList.toggle("world-map-menu-button--news", hasNews);
    });
  }

  onGameUnmounted(): void {
    this.stopNewsWatcher?.();
    this.stopNewsWatcher = undefined;
  }

  /** Called by narrat on "new game" and before loading a save. */
  reset(): void {
    this.map.clear();
  }
}
