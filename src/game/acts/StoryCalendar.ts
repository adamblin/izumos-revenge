/** What the narrat commands need to know about the story's acts (one act = one day). */
export interface ActRegistry {
  readonly actCount: number;
  startAct(act: number): void;
  /** The act being played, or undefined before the first start_act. */
  currentAct(): number | undefined;
  /** Marks the current day as over (its nightfall has already been shown). */
  endDay(): void;
  hasDayEnded(): boolean;
}

export interface CalendarSnapshot {
  current?: number;
}

export class InvalidActError extends Error {
  constructor(act: number, actCount: number) {
    super(`Act ${act} doesn't exist. The story has acts 1 to ${actCount}.`);
    this.name = "InvalidActError";
  }
}

/** Pure domain object: which act (and therefore which day) the story is in. */
export class StoryCalendar implements ActRegistry {
  private current: number | undefined;
  // Not saved: a day only "ends" for the moment between end_day and the next start_act
  private dayEnded = false;

  constructor(readonly actCount: number) {}

  startAct(act: number): void {
    if (!Number.isInteger(act) || act < 1 || act > this.actCount) {
      throw new InvalidActError(act, this.actCount);
    }
    this.current = act;
    this.dayEnded = false;
  }

  currentAct(): number | undefined {
    return this.current;
  }

  endDay(): void {
    if (this.current === undefined) {
      throw new Error("end_day: no day has started yet. Use start_act first.");
    }
    this.dayEnded = true;
  }

  hasDayEnded(): boolean {
    return this.dayEnded;
  }

  snapshot(): CalendarSnapshot {
    return { current: this.current };
  }

  restore(snapshot: CalendarSnapshot): void {
    const act = snapshot.current;
    this.current =
      act !== undefined && act >= 1 && act <= this.actCount ? act : undefined;
    this.dayEnded = false;
  }

  clear(): void {
    this.current = undefined;
    this.dayEnded = false;
  }
}
