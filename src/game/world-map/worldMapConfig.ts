import type {
  MapPosition,
  WorldMapDefinition,
  ZoneDefinition,
} from "./WorldMap";

const DEFAULT_SIZE = { width: 1280, height: 720 };

class WorldMapConfigError extends Error {
  constructor(message: string) {
    super(`worldMap config: ${message}`);
    this.name = "WorldMapConfigError";
  }
}

type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function requireString(raw: Raw, key: string, where: string): string {
  const value = raw[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new WorldMapConfigError(`${where} needs a "${key}" text.`);
  }
  return value;
}

function optionalString(
  raw: Raw,
  key: string,
  where: string,
): string | undefined {
  return raw[key] === undefined ? undefined : requireString(raw, key, where);
}

function requireNumber(raw: Raw, key: string, where: string): number {
  const value = raw[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new WorldMapConfigError(`${where} needs a numeric "${key}".`);
  }
  return value;
}

function parsePosition(
  raw: unknown,
  where: string,
  size: WorldMapDefinition["size"],
): MapPosition {
  if (!isObject(raw)) {
    throw new WorldMapConfigError(`${where} needs "position: { left, top }".`);
  }
  const left = requireNumber(raw, "left", `${where} position`);
  const top = requireNumber(raw, "top", `${where} position`);
  if (left < 0 || left > size.width || top < 0 || top > size.height) {
    throw new WorldMapConfigError(
      `${where} position (${left}, ${top}) is outside the ${size.width}x${size.height} map.`,
    );
  }
  return { left, top };
}

function parseZone(
  id: string,
  raw: unknown,
  size: WorldMapDefinition["size"],
): ZoneDefinition {
  const where = `zone "${id}"`;
  if (!isObject(raw))
    throw new WorldMapConfigError(`${where} must be an object.`);
  const unlocked = raw.unlocked ?? false;
  if (typeof unlocked !== "boolean") {
    throw new WorldMapConfigError(`${where} "unlocked" must be true or false.`);
  }
  return {
    id,
    name: requireString(raw, "name", where),
    description: optionalString(raw, "description", where) ?? "",
    lockedHint: optionalString(raw, "lockedHint", where),
    position: parsePosition(raw.position, where, size),
    action: requireString(raw, "action", where),
    unlockedAtStart: unlocked,
  };
}

/**
 * Validates the merged "worldMap" game config section (global map.yaml + every
 * chapter's map.yaml). Fails at startup with a clear message instead of mid-game.
 */
export function parseWorldMapConfig(raw: unknown): WorldMapDefinition {
  if (!isObject(raw)) {
    throw new WorldMapConfigError(
      'section missing. Add global/config/map.yaml to the "worldMap" gameConfig of the global module.',
    );
  }
  const background = requireString(raw, "background", "the map");
  const size = isObject(raw.size)
    ? {
        width: requireNumber(raw.size, "width", "size"),
        height: requireNumber(raw.size, "height", "size"),
      }
    : DEFAULT_SIZE;
  const zones = raw.zones ?? {};
  if (!isObject(zones)) {
    throw new WorldMapConfigError('"zones" must be a list of zones by id.');
  }
  return {
    background,
    size,
    zones: Object.entries(zones).map(([id, zone]) => parseZone(id, zone, size)),
  };
}
