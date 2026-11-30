import {
  computed,
  defineComponent,
  h,
  onUnmounted,
  ref,
  type VNode,
} from "vue";
import type { WorldMap, ZoneDefinition } from "./WorldMap";
import type { WorldMapTexts } from "./worldMapTexts";

/** Moves the player to a zone. Kept apart so the view never touches narrat directly. */
export interface Traveler {
  /** False while a script (dialogue, choice, minigame) is running. */
  canTravel(): boolean;
  travel(zone: ZoneDefinition): void;
}

interface WorldMapTabDeps {
  map: WorldMap;
  traveler: Traveler;
  texts: WorldMapTexts;
  imageUrl: (path: string) => string;
}

const percent = (value: number, total: number) => `${(value / total) * 100}%`;

/**
 * Content of the "Map" window of the in-game menu: the map with a seal per zone
 * and a paper card with the selected zone. Styling lives in main.css under "World map".
 */
export function createWorldMapTab({
  map,
  traveler,
  texts,
  imageUrl,
}: WorldMapTabDeps) {
  return defineComponent({
    name: "WorldMapTab",
    setup() {
      const firstUnlocked = map.zones.find((zone) => map.isUnlocked(zone.id));
      const selectedId = ref(map.currentZoneId() ?? firstUnlocked?.id);
      const selected = computed(() =>
        selectedId.value ? map.zone(selectedId.value) : undefined,
      );
      const canTravel = computed(() => traveler.canTravel());

      // Badges are shown while the map is open; after that they are old news
      onUnmounted(() => map.markAllSeen());

      const { width, height } = map.definition.size;

      const marker = (zone: ZoneDefinition): VNode => {
        const state = map.stateOf(zone.id);
        const locked = state === "locked";
        const label = locked ? texts.lockedName : zone.name;
        return h(
          "button",
          {
            type: "button",
            class: [
              "world-map__zone",
              `world-map__zone--${state}`,
              { "world-map__zone--selected": selectedId.value === zone.id },
            ],
            style: {
              left: percent(zone.position.left, width),
              top: percent(zone.position.top, height),
            },
            "aria-label":
              state === "current" ? `${label} (${texts.youAreHere})` : label,
            "aria-pressed": selectedId.value === zone.id,
            onClick: () => (selectedId.value = zone.id),
            onDblclick: () => travel(zone),
          },
          [
            h("span", { class: "world-map__seal", "aria-hidden": "true" }),
            h("span", { class: "world-map__name" }, label),
            map.isUnseen(zone.id)
              ? h("span", { class: "world-map__badge" }, texts.newBadge)
              : null,
          ],
        );
      };

      const travel = (zone: ZoneDefinition) => {
        if (!canTravel.value || !map.canTravelTo(zone.id)) return;
        map.setCurrent(zone.id);
        traveler.travel(zone);
      };

      const details = (): VNode => {
        const zone = selected.value;
        if (!zone) {
          return h("aside", { class: "world-map__card" }, [
            h("p", { class: "world-map__text" }, texts.pickAZone),
          ]);
        }
        const state = map.stateOf(zone.id);
        if (state === "locked") {
          return h(
            "aside",
            { class: "world-map__card world-map__card--locked" },
            [
              h("h3", { class: "world-map__title" }, texts.lockedTitle),
              h(
                "p",
                { class: "world-map__text" },
                zone.lockedHint ?? texts.defaultHint,
              ),
            ],
          );
        }
        const footer =
          state === "current"
            ? h("p", { class: "world-map__here" }, texts.youAreHere)
            : [
                h(
                  "button",
                  {
                    type: "button",
                    class: "nrt-button world-map__travel",
                    disabled: !canTravel.value,
                    onClick: () => travel(zone),
                  },
                  texts.travel,
                ),
                canTravel.value
                  ? null
                  : h("p", { class: "world-map__busy" }, texts.busy),
              ];
        return h("aside", { class: "world-map__card" }, [
          h("h3", { class: "world-map__title" }, zone.name),
          zone.description
            ? h("p", { class: "world-map__text" }, zone.description)
            : null,
          footer,
        ]);
      };

      return () =>
        h("div", { class: "world-map" }, [
          h(
            "div",
            {
              class: "world-map__board",
              style: { aspectRatio: `${width} / ${height}` },
            },
            [
              h("img", {
                class: "world-map__background",
                src: imageUrl(map.definition.background),
                alt: "",
                draggable: false,
              }),
              ...map.zones.map(marker),
            ],
          ),
          details(),
        ]);
    },
  });
}
