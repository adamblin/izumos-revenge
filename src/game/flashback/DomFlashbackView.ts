const CLOSE_MS = 650;
const HOLD_MS = 250;
const OPEN_MS = 750;
const REDUCED_MS = 150;

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Ukiyo-e cloud transition (kumo): two banks of paper clouds with ink scallops close in
 * from the sides, cover the scene while it changes (onCovered), then part again.
 * Styling lives in main.css under "Flashback".
 */
export class DomFlashbackView {
  async play(onCovered?: () => Promise<void>): Promise<void> {
    const viewport = document.querySelector<HTMLElement>("#narrat-viewport");
    if (!viewport) {
      await onCovered?.();
      return;
    }
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const banks = [
      cloudBank("flashback-clouds flashback-clouds--left"),
      cloudBank("flashback-clouds flashback-clouds--right"),
    ];
    viewport.append(...banks);

    // Each bank waits off-screen on its own side; the right one is the left one mirrored
    const away = ["translateX(-105%)", "translateX(105%) scaleX(-1)"];
    const shut = ["translateX(0)", "translateX(0) scaleX(-1)"];
    const slide = (close: boolean, duration: number) =>
      Promise.all(
        banks.map(
          (bank, i) =>
            bank.animate(
              close
                ? [{ transform: away[i] }, { transform: shut[i] }]
                : [{ transform: shut[i] }, { transform: away[i] }],
              {
                duration: reduced ? REDUCED_MS : duration,
                easing: close ? "ease-in" : "ease-out",
                fill: "forwards",
              },
            ).finished,
        ),
      );

    await slide(true, CLOSE_MS);
    await onCovered?.();
    if (!reduced) await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
    await slide(false, OPEN_MS);
    banks.forEach((bank) => bank.remove());
  }
}

/** Paper cloud bank whose inner edge is a row of ink-outlined scallops. */
function cloudBank(className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 600 720");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const shape = (tag: string, cls: string, attrs: Record<string, number>) => {
    const el = document.createElementNS(SVG_NS, tag);
    el.setAttribute("class", cls);
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, String(value));
    }
    svg.appendChild(el);
  };
  // Scallops first, so the body covers their inner halves and only the edge shows
  let y = 20;
  for (const r of [70, 55, 80, 60, 75, 50, 85, 65, 70]) {
    shape("circle", "flashback-clouds__puff", { cx: 500, cy: y, r });
    y += r * 1.45;
  }
  shape("rect", "flashback-clouds__body", {
    x: 0,
    y: 0,
    width: 500,
    height: 720,
  });
  // Gold bands across the cloud, like suyari-gasumi in the prints
  shape("rect", "flashback-clouds__band", {
    x: -20,
    y: 210,
    width: 470,
    height: 26,
    rx: 13,
  });
  shape("rect", "flashback-clouds__band", {
    x: -20,
    y: 470,
    width: 400,
    height: 26,
    rx: 13,
  });
  return svg;
}
