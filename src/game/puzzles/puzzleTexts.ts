/** Every text of the puzzle window, in one place so writers can change them. */
export const PUZZLE_TEXTS = {
  submit: "Try",
  useItems: "Use",
  leave: "Leave it",
  hint: (next: number, total: number) => `Hint (${next}/${total})`,
  noMoreHints: "No more hints",
  wrongCode: "Nothing happens. That's not it.",
  wrongItems: "That doesn't work here.",
  solved: "Solved!",
  answerPlaceholder: "Write your answer...",
  chooseItems: (count: number) =>
    count === 1
      ? "Choose an item to use."
      : `Choose ${count} items to use together.`,
  emptyInventory: "You have nothing that could help.",
  previousSymbol: "Previous symbol",
  nextSymbol: "Next symbol",
};

export type PuzzleTexts = typeof PUZZLE_TEXTS;
