import type { ActStage } from "./actCommands";
import type { ActTexts } from "./actTexts";

/** Must match the act card animations in main.css (.act-card / .act-card--leaving). */
const CARD_FADE_MS = 800;
const CARD_LEAVE_MS = 600;
const CARD_DURATION_MS = 4500;

const NIGHTFALL_MS = 6500;
const NIGHTFALL_REDUCED_MS = 1500;
const NIGHT_FADE_MS = 900;
const SKIPPED_NIGHT_HOLD_MS = 1200;

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Full-screen overlays mounted inside #narrat (so they inherit the theme tokens):
 * the nightfall that closes a day and the "Act II · Day 2" title card.
 * Clicks on them never reach the dialogue underneath. Styling lives in main.css under "Acts".
 */
export class DomActStage implements ActStage {
  private night?: HTMLElement;

  constructor(private readonly texts: ActTexts) {}

  async nightfall(day: number): Promise<void> {
    const host = document.querySelector("#narrat");
    if (!host) return;
    this.night?.remove();

    const scene = buildNightfall(this.texts.dayEnds(day), this.texts.skip);
    this.night = scene.root;
    host.appendChild(scene.root);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const animations = animateNightfall(
      scene,
      reduced ? NIGHTFALL_REDUCED_MS : NIGHTFALL_MS,
    );
    // A click jumps straight to the night, which then stays a moment so the caption can be read
    let skipped = false;
    scene.root.addEventListener("click", (event) => {
      event.stopPropagation();
      if (skipped) return;
      skipped = true;
      animations.forEach((animation) => animation.finish());
    });
    await Promise.all(animations.map((animation) => animation.finished));
    scene.hint.remove();
    if (skipped) await delay(SKIPPED_NIGHT_HOLD_MS);
  }

  async dismissNight(): Promise<void> {
    const night = this.night;
    if (!night) return;
    this.night = undefined;
    await night.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: NIGHT_FADE_MS,
      easing: "ease-in",
      fill: "forwards",
    }).finished;
    night.remove();
  }

  actCard(act: number, title?: string): Promise<void> {
    const host = document.querySelector("#narrat");
    if (!host) return Promise.resolve();

    return new Promise((resolve) => {
      const card = element("div", "act-card");
      card.setAttribute("role", "status");
      card.append(
        element("div", "act-card__act", this.texts.act(act)),
        element("div", "act-card__day", this.texts.day(act)),
      );
      if (title) card.appendChild(element("div", "act-card__title", title));
      card.appendChild(element("div", "act-card__hint", this.texts.continue));

      // Once the card is opaque the night under it is no longer needed
      const night = this.night;
      this.night = undefined;
      const removeNight = setTimeout(() => night?.remove(), CARD_FADE_MS);

      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        clearTimeout(removeNight);
        night?.remove();
        card.classList.add("act-card--leaving");
        setTimeout(() => {
          card.remove();
          resolve();
        }, CARD_LEAVE_MS);
      };
      card.addEventListener("click", (event) => {
        event.stopPropagation();
        close();
      });
      const timer = setTimeout(close, CARD_DURATION_MS);
      host.appendChild(card);
    });
  }
}

interface NightfallScene {
  root: HTMLElement;
  dusk: HTMLElement;
  night: HTMLElement;
  stars: HTMLElement;
  sun: HTMLElement;
  moon: HTMLElement;
  land: HTMLElement;
  mists: HTMLElement[];
  text: HTMLElement;
  hint: HTMLElement;
}

/**
 * Woodblock-print landscape: bokashi sky in three layers (day, dusk, night),
 * vermilion sun, Fuji and hills in flat colour with ink outlines, kasumi mist bands.
 */
function buildNightfall(caption: string, skip: string): NightfallScene {
  const root = element("div", "nightfall");
  root.setAttribute("role", "status");

  const day = element("div", "nightfall__sky nightfall__sky--day");
  const dusk = element("div", "nightfall__sky nightfall__sky--dusk");
  const night = element("div", "nightfall__sky nightfall__sky--night");
  const stars = element("div", "nightfall__stars");
  const sun = element("div", "nightfall__sun");
  const moon = element("div", "nightfall__moon");

  const land = element("div", "nightfall__land");
  const mists = [
    element("div", "nightfall__mist nightfall__mist--far"),
    element("div", "nightfall__mist nightfall__mist--near"),
  ];
  land.append(landscapeSvg(), ...mists);

  const text = element("div", "nightfall__text", caption);
  const hint = element("div", "nightfall__hint", skip);

  root.append(day, dusk, night, stars, sun, moon, land, text, hint);
  return { root, dusk, night, stars, sun, moon, land, mists, text, hint };
}

function landscapeSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "nightfall__hills");
  svg.setAttribute("viewBox", "0 0 1280 720");
  svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
  svg.setAttribute("aria-hidden", "true");
  const shapes: [string, string][] = [
    // Fuji, with its snow cap
    ["nightfall__fuji", "M520 600 L790 330 Q820 305 850 330 L1120 600 Z"],
    [
      "nightfall__snow",
      "M748 372 L790 330 Q820 305 850 330 L892 372 L868 392 L846 374 L822 398 L798 376 L774 394 Z",
    ],
    // The plain closes the gap under the range, so the sun sets behind the land
    ["nightfall__plain", "M0 590 L1280 590 L1280 720 L0 720 Z"],
    // Far range and near hills
    [
      "nightfall__range",
      "M0 600 L0 520 Q120 470 240 515 Q360 450 480 520 Q560 560 640 600 Z M1280 600 L1280 510 Q1180 470 1080 520 Q1000 560 960 600 Z",
    ],
    [
      "nightfall__near",
      "M0 720 L0 610 Q200 560 420 620 Q640 680 860 610 Q1080 545 1280 600 L1280 720 Z",
    ],
  ];
  for (const [className, d] of shapes) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("class", className);
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

/** One timeline for the whole scene; offsets are fractions of the total duration. */
function animateNightfall(
  scene: NightfallScene,
  duration: number,
): Animation[] {
  const timing = (easing = "linear"): KeyframeAnimationOptions => ({
    duration,
    easing,
    fill: "forwards",
  });
  return [
    scene.root.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1 }],
      timing(),
    ),
    scene.dusk.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.12 },
        { opacity: 1, offset: 0.42 },
        { opacity: 1, offset: 0.55 },
        { opacity: 0, offset: 0.85 },
        { opacity: 0 },
      ],
      timing(),
    ),
    scene.night.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.4 },
        { opacity: 1, offset: 0.8 },
        { opacity: 1 },
      ],
      timing(),
    ),
    scene.sun.animate(
      [
        { transform: "translate(-50%, 0)", filter: "none", offset: 0 },
        { transform: "translate(-50%, 0)", offset: 0.1 },
        {
          transform: "translate(-50%, 58vh)",
          filter: "saturate(1.3) brightness(0.85)",
          offset: 0.62,
        },
        {
          transform: "translate(-50%, 58vh)",
          filter: "saturate(1.3) brightness(0.85)",
        },
      ],
      timing("ease-in"),
    ),
    scene.moon.animate(
      [
        { transform: "translateY(30vh)", opacity: 0, offset: 0 },
        { transform: "translateY(30vh)", opacity: 0, offset: 0.55 },
        { transform: "translateY(0)", opacity: 1, offset: 0.9 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      timing("ease-out"),
    ),
    scene.stars.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.6 },
        { opacity: 1, offset: 0.92 },
        { opacity: 1 },
      ],
      timing(),
    ),
    scene.land.animate(
      [
        { filter: "brightness(1) saturate(1)", offset: 0 },
        { filter: "brightness(1) saturate(1)", offset: 0.15 },
        { filter: "brightness(0.8) saturate(1.2)", offset: 0.45 },
        { filter: "brightness(0.42) saturate(0.6)", offset: 0.85 },
        { filter: "brightness(0.42) saturate(0.6)" },
      ],
      timing(),
    ),
    ...scene.mists.map((mist, i) =>
      mist.animate(
        [
          { transform: "translateX(0)" },
          { transform: `translateX(${i === 0 ? -6 : 8}vw)` },
        ],
        timing("ease-in-out"),
      ),
    ),
    scene.text.animate(
      [
        { opacity: 0, transform: "translateY(12px)", offset: 0 },
        { opacity: 0, transform: "translateY(12px)", offset: 0.72 },
        { opacity: 1, transform: "translateY(0)", offset: 0.88 },
        { opacity: 1, transform: "translateY(0)" },
      ],
      timing("ease-out"),
    ),
  ];
}

/** Small cartouche in the top-left corner with the current day. */
export class DomDayBadge {
  private badge?: HTMLElement;

  constructor(private readonly texts: ActTexts) {}

  mount(): void {
    if (this.badge) return;
    this.badge = element("div", "day-badge");
    this.badge.hidden = true;
    document.querySelector("#narrat")?.appendChild(this.badge);
  }

  show(act: number | undefined): void {
    if (!this.badge) return;
    this.badge.hidden = act === undefined;
    if (act !== undefined) {
      this.badge.textContent = this.texts.day(act);
      this.badge.title = this.texts.act(act);
    }
  }

  unmount(): void {
    this.badge?.remove();
    this.badge = undefined;
  }
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function element(tag: string, className: string, text?: string): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
