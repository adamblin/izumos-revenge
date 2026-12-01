// node --test scripts/   (or: npm run test:dialogs)
import assert from "node:assert/strict";
import test from "node:test";
import { buildNarrat } from "./excel-to-narrat.mjs";

const characters = {
  izumo: new Set(["idle", "neutral_v4"]),
  torakichi: new Set(["idle", "serio", "carcajada"]),
};

// Rows as the reader produces them: headers normalised (no accents, spaces or "_")
const sheets = () => ({
  PERSONATGES: [
    { _row: 2, personatgeid: "OKUNI" },
    { _row: 3, personatgeid: "TORA", nomaljoc: "torakichi" },
  ],
  CONVERSES: [
    { _row: 2, conversaid: "C001", nom: "Secrets", acte: 2, escena: "act2_tavern" },
  ],
  DIALOGS: [
    { _row: 2, dialegsid: "D001", conversaid: "C001", personatgeid: "TORA", text: 'A "cup" first.', expressio: "serio" },
    { _row: 3, dialegsid: "D002", conversaid: "C001", personatgeid: "OKUNI", text: "Maybe.", tipus: "pensa" },
    { _row: 4, dialegsid: "D003", conversaid: "C001", text: "The tavern goes quiet.", accions: "add_item act2_sake 1; unlock_zone act2_alley" },
    { _row: 5, dialegsid: "D004", conversaid: "C001", personatgeid: "TORA", text: "Thanks!", expressio: "carcajada", seguent: "FI" },
    { _row: 6, dialegsid: "D005", conversaid: "C001", personatgeid: "TORA", text: "Bah." },
    { _row: 7, dialegsid: "D006", conversaid: "C020" }, // filler row: skipped
  ],
  DECISIONS: [
    { _row: 2, choiceid: "CH1", dialogid: "D003", text: "Pay", nextid: "D004", condicio: "has_item? act2_sake 1", accions: "set data.tora_trusts true" },
    { _row: 3, choiceid: "CH2", dialogid: "D003", text: "Leave", nextid: "D005" },
  ],
});

test("generates every kind of line, jump and choice", () => {
  const { files, errors } = buildNarrat(sheets(), characters);
  assert.deepEqual(errors, []);
  const act2 = files[2];
  assert.match(act2, /^act2_c001:\n {2}set_screen act2_tavern\n {2}jump act2_c001_d001$/m);
  assert.match(act2, /talk torakichi serio "A “cup” first\."\n {2}jump act2_c001_d002/);
  assert.match(act2, /think izumo idle "Maybe\."/);
  // Actions run before the line; the narrator line is the question of the choice
  assert.match(act2, /act2_c001_d003:\n {2}add_item act2_sake 1\n {2}unlock_zone act2_alley\n {2}choice:\n {4}"The tavern goes quiet\."/);
  assert.match(act2, /"Pay" if \(has_item\? act2_sake 1\):\n {6}set data\.tora_trusts true\n {6}jump act2_c001_d004/);
  assert.match(act2, /"Leave":\n {6}jump act2_c001_d005/);
  // FI ends the conversation; the last line ends it too
  assert.match(act2, /talk torakichi carcajada "Thanks!"\n {2}jump act2_c001_fi/);
  assert.match(act2, /"Bah\."\n {2}jump act2_c001_fi/);
  assert.match(act2, /act2_c001_fi:\n {2}set data\.act2_c001_done true/);
  assert.doesNotMatch(act2, /d006/);
  // An act without dialogues still gets a file narrat can parse
  assert.match(files[1], /^act1_no_dialogs_yet:\n {2}wait 0$/m);
});

test("reports every problem with its sheet and row, and generates nothing", () => {
  const broken = sheets();
  broken.CONVERSES[0].acte = "";
  broken.DIALOGS[0].expressio = "llorando";
  const { files, errors } = buildNarrat(broken, characters);
  assert.deepEqual(files, {});
  assert.ok(errors.some((e) => e.startsWith("CONVERSES fila 2") && e.includes("Acte")));
  assert.ok(errors.some((e) => e.startsWith("DIALOGS fila 2")));
});

test("rejects unknown expressions, characters and jump targets", () => {
  const broken = sheets();
  broken.DIALOGS[0].expressio = "llorando";
  broken.DIALOGS[1].personatgeid = "NINJA";
  broken.DIALOGS[3].seguent = "D999";
  const { errors } = buildNarrat(broken, characters);
  assert.ok(errors.some((e) => e.includes('no tiene la expresión "llorando"')));
  assert.ok(errors.some((e) => e.includes("NINJA")));
  assert.ok(errors.some((e) => e.includes("D999")));
});
