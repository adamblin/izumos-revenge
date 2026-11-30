const ORDINALS = ["first", "second", "third", "fourth", "fifth"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** Every text of the act title card and the day badge, in one place. */
export const ACT_TEXTS = {
  act: (act: number) => `Act ${ROMAN[act - 1] ?? act}`,
  /** One act = one day of the story. */
  day: (act: number) => `Day ${act}`,
  continue: "Click to continue",
  /** Caption of the nightfall that closes a day. */
  dayEnds: (day: number) =>
    `The ${ORDINALS[day - 1] ?? `${day}th`} day comes to an end`,
  skip: "Click to skip",
};

export type ActTexts = typeof ACT_TEXTS;
