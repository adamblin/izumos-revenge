import type { CodePuzzle, ItemsPuzzle, PuzzleAttempt } from "./Puzzle";
import type { PuzzleSession, PuzzleView } from "./puzzleCommands";
import type { PuzzleTexts } from "./puzzleTexts";

/** Must match the animations in main.css (.puzzle--solved / .puzzle--leaving). */
const SOLVED_PAUSE_MS = 1100;
const LEAVE_ANIMATION_MS = 250;
const FOCUS_DELAY_MS = 200;

/** What the body of the window gives back when the player presses the main button. */
interface PuzzleInput {
  element: HTMLElement;
  /** Undefined while the attempt isn't complete (e.g. not enough items chosen). */
  read(): PuzzleAttempt | undefined;
  focus(): void;
  /** Lets the input react to keys other than Enter / Escape (dial wheels). */
  onKey?(event: KeyboardEvent): boolean;
}

/**
 * Paper window over a dimmed scene, mounted inside #narrat (so it inherits the theme tokens).
 * While open it takes every key press, so nothing reaches narrat's dialogue or menus.
 * Styling lives in main.css under "Puzzles".
 */
export class DomPuzzleView implements PuzzleView {
  constructor(private readonly texts: PuzzleTexts) {}

  open(session: PuzzleSession): Promise<boolean> {
    const host = document.querySelector("#narrat");
    if (!host) return Promise.resolve(false);
    const { puzzle } = session;
    const texts = this.texts;
    const previousFocus = document.activeElement as HTMLElement | null;

    return new Promise((resolve) => {
      const root = element("div", "puzzle");
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-label", puzzle.title);
      // Clicks stay here so they can't reach the game underneath
      root.addEventListener("click", (event) => event.stopPropagation());

      const panel = element("div", "puzzle__panel");
      const feedback = element("p", "puzzle__feedback");
      feedback.setAttribute("aria-live", "polite");
      const hintList = element("ol", "puzzle__hints");
      session.shownHints.forEach((hint) => addHint(hintList, hint));

      const input =
        puzzle.type === "code"
          ? puzzle.symbols
            ? dialInput(puzzle, texts)
            : textInput(texts)
          : itemsInput(puzzle, session, texts, () => updateSubmit());

      const submit = button(
        "nrt-button puzzle__submit",
        puzzle.type === "code" ? texts.submit : texts.useItems,
      );
      const leave = button("nrt-button puzzle__leave", texts.leave);
      const hint = button("nrt-button puzzle__hint", "");
      const updateHint = () => {
        const left = session.hintsLeft();
        const total = puzzle.hints.length;
        hint.textContent =
          left > 0 ? texts.hint(total - left + 1, total) : texts.noMoreHints;
        hint.disabled = left === 0;
        hint.hidden = total === 0;
      };
      const updateSubmit = () => {
        submit.disabled = !input.read();
      };

      let finished = false;
      const finish = (solved: boolean) => {
        if (finished) return;
        finished = true;
        window.removeEventListener("keydown", onKeyDown, true);
        root.classList.add("puzzle--leaving");
        setTimeout(() => {
          root.remove();
          previousFocus?.focus?.();
          resolve(solved);
        }, LEAVE_ANIMATION_MS);
      };

      const trySolve = () => {
        const attempt = input.read();
        if (!attempt || finished) return;
        if (session.attempt(attempt)) {
          feedback.textContent = texts.solved;
          root.classList.add("puzzle--solved");
          submit.disabled = true;
          setTimeout(() => finish(true), SOLVED_PAUSE_MS);
          return;
        }
        feedback.textContent =
          puzzle.type === "code" ? texts.wrongCode : texts.wrongItems;
        // Restart the shake even on repeated mistakes
        panel.classList.remove("puzzle__panel--wrong");
        void panel.offsetWidth;
        panel.classList.add("puzzle__panel--wrong");
        input.focus();
      };

      submit.addEventListener("click", trySolve);
      leave.addEventListener("click", () => finish(false));
      hint.addEventListener("click", () => {
        const next = session.revealHint();
        if (next) addHint(hintList, next);
        updateHint();
      });

      // Stop every key from reaching narrat, but let typing happen in the text field
      const onKeyDown = (event: KeyboardEvent) => {
        event.stopImmediatePropagation();
        if (finished) return;
        if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        } else if (
          event.key === "Enter" &&
          !(event.target instanceof HTMLButtonElement)
        ) {
          event.preventDefault();
          trySolve();
        } else if (input.onKey?.(event)) {
          event.preventDefault();
        }
      };
      window.addEventListener("keydown", onKeyDown, true);

      const actions = element("div", "puzzle__actions");
      actions.append(hint, leave, submit);
      panel.append(
        element("h2", "puzzle__title", puzzle.title),
        element("p", "puzzle__prompt", puzzle.prompt),
        input.element,
        feedback,
        hintList,
        actions,
      );
      root.appendChild(panel);
      host.appendChild(root);

      updateHint();
      updateSubmit();
      input.element.addEventListener("input", updateSubmit);
      // The window usually opens on the key press that advanced the dialogue: focusing
      // straight away would type that key into the field, and narrat steals focus on keyup
      setTimeout(() => {
        if (!finished) input.focus();
      }, FOCUS_DELAY_MS);
    });
  }
}

function textInput(texts: PuzzleTexts): PuzzleInput {
  const field = document.createElement("input");
  field.type = "text";
  field.className = "puzzle__answer";
  field.placeholder = texts.answerPlaceholder;
  field.autocomplete = "off";
  field.spellcheck = false;
  return {
    element: field,
    read: () =>
      field.value.trim() ? { type: "code", code: field.value } : undefined,
    focus: () => field.focus(),
  };
}

/** One wheel per character of the answer, each cycling through the puzzle's symbols. */
function dialInput(puzzle: CodePuzzle, texts: PuzzleTexts): PuzzleInput {
  const symbols = puzzle.symbols ?? [];
  const positions = [...puzzle.answer].map(() => 0);
  const container = element("div", "puzzle__dials");
  const faces: HTMLElement[] = [];

  const turn = (dial: number, step: number) => {
    positions[dial] =
      (positions[dial] + step + symbols.length) % symbols.length;
    const face = faces[dial];
    face.textContent = symbols[positions[dial]];
    face.setAttribute("aria-valuetext", symbols[positions[dial]]);
    face.animate(
      [
        { transform: `translateY(${step > 0 ? 30 : -30}%)`, opacity: 0.2 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 160, easing: "ease-out" },
    );
  };

  positions.forEach((_, dial) => {
    const wheel = element("div", "puzzle__dial");
    const up = button("puzzle__dial-step", "▲");
    up.setAttribute("aria-label", texts.previousSymbol);
    up.addEventListener("click", () => turn(dial, -1));
    const down = button("puzzle__dial-step", "▼");
    down.setAttribute("aria-label", texts.nextSymbol);
    down.addEventListener("click", () => turn(dial, 1));
    const face = element("div", "puzzle__dial-face", symbols[0]);
    face.tabIndex = 0;
    face.setAttribute("role", "spinbutton");
    face.setAttribute("aria-valuetext", symbols[0]);
    face.addEventListener("wheel", (event) => {
      event.preventDefault();
      turn(dial, event.deltaY > 0 ? 1 : -1);
    });
    faces.push(face);
    wheel.append(up, face, down);
    container.appendChild(wheel);
  });

  return {
    element: container,
    read: () => ({
      type: "code",
      code: positions.map((position) => symbols[position]).join(""),
    }),
    focus: () => faces[0]?.focus(),
    onKey: (event) => {
      const dial = faces.indexOf(document.activeElement as HTMLElement);
      if (dial < 0) return false;
      const moves: Record<string, () => void> = {
        ArrowUp: () => turn(dial, -1),
        ArrowDown: () => turn(dial, 1),
        ArrowLeft: () => faces[dial - 1]?.focus(),
        ArrowRight: () => faces[dial + 1]?.focus(),
      };
      moves[event.key]?.();
      return event.key in moves;
    },
  };
}

/** The player's items as toggles; exactly as many as the puzzle requires can be chosen. */
function itemsInput(
  puzzle: ItemsPuzzle,
  session: PuzzleSession,
  texts: PuzzleTexts,
  onChange: () => void,
): PuzzleInput {
  const needed = puzzle.requires.length;
  const container = element("div", "puzzle__items-area");
  const chosen: string[] = [];
  const toggles: HTMLButtonElement[] = [];

  if (session.inventory.length === 0) {
    container.appendChild(element("p", "puzzle__empty", texts.emptyInventory));
    return { element: container, read: () => undefined, focus: () => {} };
  }

  container.appendChild(
    element("p", "puzzle__instructions", texts.chooseItems(needed)),
  );
  const grid = element("div", "puzzle__items");
  // The window wires onChange after building this input, so the first refresh must not call it
  const refresh = (notify = true) => {
    toggles.forEach((toggle) => {
      const selected = chosen.includes(toggle.dataset.item ?? "");
      toggle.setAttribute("aria-pressed", String(selected));
      toggle.classList.toggle("puzzle__item--selected", selected);
    });
    if (notify) onChange();
  };

  for (const item of session.inventory) {
    const toggle = button("puzzle__item", "");
    toggle.dataset.item = item.id;
    const icon = document.createElement("img");
    icon.src = item.iconUrl;
    icon.alt = "";
    toggle.append(icon, element("span", "puzzle__item-name", item.name));
    toggle.addEventListener("click", () => {
      const index = chosen.indexOf(item.id);
      if (index >= 0) chosen.splice(index, 1);
      else {
        // Choosing one more than allowed replaces the oldest choice
        if (chosen.length >= needed) chosen.shift();
        chosen.push(item.id);
      }
      refresh();
    });
    toggles.push(toggle);
    grid.appendChild(toggle);
  }
  container.appendChild(grid);
  refresh(false);

  return {
    element: container,
    read: () =>
      chosen.length === needed
        ? { type: "items", items: [...chosen] }
        : undefined,
    focus: () => toggles[0]?.focus(),
  };
}

function addHint(list: HTMLElement, hint: string): void {
  list.appendChild(element("li", "puzzle__hint-line", hint));
}

function button(className: string, text: string): HTMLButtonElement {
  const el = element("button", className, text) as HTMLButtonElement;
  el.type = "button";
  return el;
}

function element(tag: string, className: string, text?: string): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
