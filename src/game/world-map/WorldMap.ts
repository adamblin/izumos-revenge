/** Centre of a zone marker, in map background pixels. */
export interface MapPosition {
  readonly left: number;
  readonly top: number;
}

export interface ZoneDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** Shown while the zone is locked, to hint at how to unlock it. */
  readonly lockedHint?: string;
  readonly position: MapPosition;
  /** Narrat label jumped to when the player travels to this zone. */
  readonly action: string;
  readonly unlockedAtStart: boolean;
}

export interface WorldMapDefinition {
  readonly background: string;
  readonly size: { readonly width: number; readonly height: number };
  readonly zones: readonly ZoneDefinition[];
}

export type ZoneState = "locked" | "unlocked" | "current";

/** What the narrat commands need from the map (kept small on purpose). */
export interface ZoneRegistry {
  /** Returns the zone if it was locked until now, undefined if it already was unlocked. */
  unlock(zoneId: string): ZoneDefinition | undefined;
  isUnlocked(zoneId: string): boolean;
  setCurrent(zoneId: string): void;
}

export interface WorldMapSnapshot {
  unlocked: string[];
  unseen: string[];
  current?: string;
}

export class UnknownZoneError extends Error {
  constructor(zoneId: string, validIds: readonly string[]) {
    super(
      `Map zone "${zoneId}" doesn't exist. Defined zones: ${validIds.join(", ") || "(none)"}. ` +
        `Zones are declared in each chapter's config/map.yaml.`,
    );
    this.name = "UnknownZoneError";
  }
}

/**
 * Pure domain object: which zones of the world map the player can travel to,
 * where they are now, and which zones were unlocked but not seen on the map yet.
 */
export class WorldMap implements ZoneRegistry {
  private readonly byId: Map<string, ZoneDefinition>;
  private unlocked = new Set<string>();
  private unseen = new Set<string>();
  private current: string | undefined;

  constructor(readonly definition: WorldMapDefinition) {
    this.byId = new Map(definition.zones.map((zone) => [zone.id, zone]));
    this.clear();
  }

  get zones(): readonly ZoneDefinition[] {
    return this.definition.zones;
  }

  zone(zoneId: string): ZoneDefinition {
    const zone = this.byId.get(zoneId);
    if (!zone) throw new UnknownZoneError(zoneId, [...this.byId.keys()]);
    return zone;
  }

  unlock(zoneId: string): ZoneDefinition | undefined {
    const zone = this.zone(zoneId);
    if (this.unlocked.has(zoneId)) return undefined;
    this.unlocked.add(zoneId);
    this.unseen.add(zoneId);
    return zone;
  }

  isUnlocked(zoneId: string): boolean {
    this.zone(zoneId);
    return this.unlocked.has(zoneId);
  }

  /** Being somewhere implies the place is known, so this also unlocks it. */
  setCurrent(zoneId: string): void {
    this.zone(zoneId);
    this.unlocked.add(zoneId);
    this.unseen.delete(zoneId);
    this.current = zoneId;
  }

  currentZoneId(): string | undefined {
    return this.current;
  }

  stateOf(zoneId: string): ZoneState {
    if (zoneId === this.current) return "current";
    return this.isUnlocked(zoneId) ? "unlocked" : "locked";
  }

  canTravelTo(zoneId: string): boolean {
    return this.stateOf(zoneId) === "unlocked";
  }

  isUnseen(zoneId: string): boolean {
    return this.unseen.has(zoneId);
  }

  hasUnseen(): boolean {
    return this.unseen.size > 0;
  }

  markAllSeen(): void {
    this.unseen.clear();
  }

  snapshot(): WorldMapSnapshot {
    return {
      unlocked: [...this.unlocked],
      unseen: [...this.unseen],
      current: this.current,
    };
  }

  /**
   * Zones that no longer exist are dropped, and zones added after the save was
   * made that start unlocked are kept, so old saves survive content changes.
   */
  restore(snapshot: WorldMapSnapshot): void {
    this.clear();
    const known = (id: string) => this.byId.has(id);
    snapshot.unlocked.filter(known).forEach((id) => this.unlocked.add(id));
    this.unseen = new Set(snapshot.unseen.filter(known));
    this.current =
      snapshot.current && known(snapshot.current)
        ? snapshot.current
        : undefined;
  }

  /** Back to the state of a new game. */
  clear(): void {
    this.unlocked = new Set(
      this.zones.filter((zone) => zone.unlockedAtStart).map((zone) => zone.id),
    );
    this.unseen = new Set();
    this.current = undefined;
  }
}
