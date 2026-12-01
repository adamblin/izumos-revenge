// Turns the dialogue Excel into one generated .narrat file per act.
//   npm run dialogs                    -> reads Izumos_Vengeance_Dialegs.xlsm
//   npm run dialogs -- other.xlsx      -> reads another file
// Everything is checked first: on any error nothing is written and every problem is
// listed with its sheet and row. See docs/GUIA_CONTENIDO.md, "Diálogos desde el Excel".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ACTS = { 1: "act1-day1", 2: "act2-day2", 3: "act3-day3" };
const END = "FI";
const OUTPUT = "scripts/dialogs.generated.narrat";

// shortcut: used while PERSONATGES has no "Nom al joc" column; the column wins when present
const DEFAULT_GAME_IDS = {
  OKUNI: "izumo",
  SHOGUN: "tokugawa",
  SENHIME: "senhime",
  DAIMYO: "itakura",
  SAMURAI: "tadakatsu",
  YURI: "sugimoto",
  TORA: "torakichi",
  BANDIT: "hamajima",
  ESPIRIT: "hirata",
  ENKU: "enku",
  GEISHA: "umekichi",
};

/** "Següent", "Seguent" and "SEGUENT" are the same column; so are "Dialegs_ID" and "Dialegs ID". */
const key = (header) =>
  String(header ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const text = (value) => String(value ?? "").trim();
const field = (row, ...names) => {
  for (const name of names) if (text(row[key(name)])) return text(row[key(name)]);
  return "";
};
const idOf = (value) => text(value).toUpperCase();

/** Straight quotes would close the narrat string: use typographic ones. Line breaks become spaces. */
function narratString(value) {
  let opening = true;
  const clean = text(value)
    .replace(/\s*\n\s*/g, " ")
    .replace(/"/g, () => {
      const quote = opening ? "“" : "”";
      opening = !opening;
      return quote;
    });
  return `"${clean}"`;
}

/** Narrat commands written in an "Accions" cell, one per line or separated by ";". */
const actions = (cell) =>
  text(cell)
    .split(/[\n;]/)
    .map((action) => action.trim())
    .filter(Boolean);

const LINE_TYPES = {
  "": "talk",
  diu: "talk",
  pensa: "think",
  narrador: "narrator",
};

/**
 * sheets: { DIALOGS, DECISIONS, CONVERSES, PERSONATGES } as arrays of rows keyed by key(header),
 * each with its spreadsheet row number in `_row`.
 * characters: game character id -> Set of its portrait poses.
 * Returns { files: { [act]: narratText }, errors: string[], summary }.
 */
export function buildNarrat(sheets, characters) {
  const errors = [];
  const fail = (sheet, row, message) =>
    errors.push(`${sheet} fila ${row}: ${message}`);

  // PERSONATGES: Excel id -> game id
  const gameIds = {};
  for (const row of sheets.PERSONATGES ?? []) {
    const id = idOf(field(row, "Personatge_ID"));
    if (!id) continue;
    const gameId =
      field(row, "Nom al joc", "ID_joc", "Nom_joc").toLowerCase() ||
      DEFAULT_GAME_IDS[id];
    if (!gameId) {
      fail("PERSONATGES", row._row, `${id} no tiene "Nom al joc".`);
    } else if (!characters[gameId]) {
      fail(
        "PERSONATGES",
        row._row,
        `${id} → "${gameId}", que no existe en el juego. Personajes: ${Object.keys(characters).join(", ")}.`,
      );
    } else {
      gameIds[id] = gameId;
    }
  }

  // CONVERSES
  const conversations = new Map();
  for (const row of sheets.CONVERSES ?? []) {
    const id = idOf(field(row, "Conversa_ID"));
    if (!id) continue;
    const act = Number(field(row, "Acte"));
    if (!ACTS[act]) {
      fail("CONVERSES", row._row, `${id} necesita "Acte" (1, 2 o 3).`);
      continue;
    }
    conversations.set(id, {
      id,
      act,
      name: field(row, "Nom"),
      screen: field(row, "Escena"),
      start: idOf(field(row, "Start_ID")),
      label: `act${act}_${id.toLowerCase()}`,
      lines: [],
    });
  }

  // DIALOGS
  const lines = new Map();
  for (const row of sheets.DIALOGS ?? []) {
    const id = idOf(field(row, "Dialegs_ID", "Dialeg_ID", "Dialog_ID"));
    const sentence = field(row, "Text");
    const speaker = idOf(field(row, "Personatge_ID"));
    if (!sentence && !speaker) continue; // filler row
    const where = (message) => fail("DIALOGS", row._row, message);
    if (!id) {
      where("falta el ID de la frase.");
      continue;
    }
    if (lines.has(id)) {
      where(`el ID ${id} está repetido (también en la fila ${lines.get(id).row}).`);
      continue;
    }
    if (!sentence) where(`${id} no tiene texto.`);
    const conversation = conversations.get(idOf(field(row, "Conversa_ID")));
    if (!conversation) {
      where(
        `${id} pertenece a la conversación "${field(row, "Conversa_ID")}", que no está en CONVERSES (o no tiene Acte).`,
      );
      continue;
    }
    const typeName = key(field(row, "Tipus"));
    const type = speaker ? LINE_TYPES[typeName] : "narrator";
    if (!type) where(`Tipus "${field(row, "Tipus")}" no existe. Usa: diu, pensa o narrador.`);
    const character = speaker ? gameIds[speaker] : undefined;
    if (speaker && !character) where(`el personaje ${speaker} no está (bien) en PERSONATGES.`);
    const pose = field(row, "Expressio") || "idle";
    if (character && type !== "narrator" && !characters[character].has(pose)) {
      where(
        `${character} no tiene la expresión "${pose}". Expresiones: ${[...characters[character]].join(", ")}.`,
      );
    }
    if (sentence.includes("//")) where(`${id}: el texto no puede contener "//" (el juego lo lee como comentario).`);
    const line = {
      id,
      row: row._row,
      conversation,
      type,
      character,
      pose,
      sentence,
      next: idOf(field(row, "Seguent")),
      actions: actions(field(row, "Accions")),
      choices: [],
    };
    lines.set(id, line);
    conversation.lines.push(line);
  }

  // DECISIONS
  for (const row of sheets.DECISIONS ?? []) {
    const id = idOf(field(row, "Choice_ID"));
    if (!id) continue;
    const line = lines.get(idOf(field(row, "Dialog_ID", "Dialegs_ID")));
    if (!line) {
      fail("DECISIONS", row._row, `${id} cuelga de la frase "${field(row, "Dialog_ID")}", que no existe.`);
      continue;
    }
    if (!field(row, "Text")) fail("DECISIONS", row._row, `${id} no tiene texto.`);
    line.choices.push({
      id,
      row: row._row,
      sentence: field(row, "Text"),
      next: idOf(field(row, "Next_ID", "Seguent")),
      condition: field(row, "Condicio"),
      actions: actions(field(row, "Accions")),
    });
  }

  // Jumps must land on a line of the same conversation
  const checkTarget = (sheet, row, from, target, conversation) => {
    if (!target || target === END) return;
    const destination = lines.get(target);
    if (!destination) fail(sheet, row, `${from} salta a ${target}, que no existe.`);
    else if (destination.conversation !== conversation) {
      fail(sheet, row, `${from} salta a ${target}, que es de otra conversación (${destination.conversation.id}).`);
    }
  };
  for (const conversation of conversations.values()) {
    if (conversation.start) {
      checkTarget("CONVERSES", "-", `${conversation.id} (Start_ID)`, conversation.start, conversation);
    }
    for (const line of conversation.lines) {
      checkTarget("DIALOGS", line.row, line.id, line.next, conversation);
      for (const choice of line.choices) {
        checkTarget("DECISIONS", choice.row, choice.id, choice.next, conversation);
      }
    }
  }

  if (errors.length > 0) return { files: {}, errors, summary: "" };

  // Generation: one label per line, so any line can be jumped to
  const files = {};
  let count = 0;
  for (const act of Object.keys(ACTS)) {
    const out = [
      "// GENERATED from the dialogue Excel: do not edit by hand.",
      "// Change the Excel and run: npm run dialogs",
      "",
    ];
    for (const conversation of conversations.values()) {
      if (String(conversation.act) !== act || conversation.lines.length === 0) continue;
      count++;
      const label = (id) => `${conversation.label}_${id.toLowerCase()}`;
      const endLabel = `${conversation.label}_fi`;
      const jumpTo = (target, fallback) =>
        target === END ? endLabel : target ? label(target) : fallback;

      out.push(`// ${conversation.id} · ${conversation.name}`);
      out.push(`${conversation.label}:`);
      if (conversation.screen) out.push(`  set_screen ${conversation.screen}`);
      out.push(`  jump ${label(conversation.start || conversation.lines[0].id)}`, "");

      conversation.lines.forEach((line, index) => {
        const following = conversation.lines[index + 1];
        const next = jumpTo(line.next, following ? label(following.id) : endLabel);
        const say =
          line.type === "narrator"
            ? narratString(line.sentence)
            : `${line.type} ${line.character} ${line.pose} ${narratString(line.sentence)}`;
        out.push(`${label(line.id)}:`);
        for (const action of line.actions) out.push(`  ${action}`);
        if (line.choices.length === 0) {
          out.push(`  ${say}`, `  jump ${next}`, "");
          return;
        }
        // The line itself is the question of the choice
        out.push("  choice:", `    ${say}`);
        for (const choice of line.choices) {
          const condition = choice.condition
            ? ` if ${choice.condition.startsWith("(") ? choice.condition : `(${choice.condition})`}`
            : "";
          out.push(`    ${narratString(choice.sentence)}${condition}:`);
          for (const action of choice.actions) out.push(`      ${action}`);
          out.push(`      jump ${jumpTo(choice.next, next)}`);
        }
        out.push("");
      });
      // Marks the conversation as seen: if $data.act2_c001_done
      out.push(`${endLabel}:`, `  set data.${conversation.label}_done true`, "");
    }
    // Narrat can't parse a file with only comments, so an act without dialogues gets a no-op label
    if (!out.some((line) => line.endsWith(":"))) {
      out.push(`act${act}_no_dialogs_yet:`, "  wait 0", "");
    }
    files[act] = out.join("\n");
  }
  return {
    files,
    errors,
    summary: `${count} conversaciones, ${lines.size} frases.`,
  };
}

/** Every character of the game and its portrait poses, from src/content/characters/*.yaml. */
async function loadCharacters() {
  const yaml = (await import("js-yaml")).default;
  const characters = {};
  const dir = path.join(ROOT, "src/content/characters");
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".yaml"))) {
    const data = yaml.load(fs.readFileSync(path.join(dir, file), "utf8"));
    for (const [id, character] of Object.entries(data?.characters ?? {})) {
      characters[id] = new Set(Object.keys(character.sprites ?? {}));
    }
  }
  return characters;
}

/** Reads the four sheets into rows keyed by key(header). */
async function readWorkbook(file) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(file);
  const cellText = (value) =>
    value?.richText ? value.richText.map((part) => part.text).join("")
    : value?.result !== undefined ? value.result
    : value?.text !== undefined ? value.text
    : value;
  const sheets = {};
  for (const name of ["DIALOGS", "DECISIONS", "CONVERSES", "PERSONATGES"]) {
    const sheet = workbook.getWorksheet(name);
    if (!sheet) throw new Error(`El Excel no tiene la hoja ${name}.`);
    const headers = sheet.getRow(1).values.map(key);
    sheets[name] = [];
    sheet.eachRow((row, number) => {
      if (number === 1) return;
      const values = { _row: number };
      row.values.forEach((value, column) => {
        if (headers[column]) values[headers[column]] = cellText(value);
      });
      sheets[name].push(values);
    });
  }
  return sheets;
}

async function main() {
  const file = path.resolve(ROOT, process.argv[2] ?? "Izumos_Vengeance_Dialegs.xlsm");
  const { files, errors, summary } = buildNarrat(
    await readWorkbook(file),
    await loadCharacters(),
  );
  if (errors.length > 0) {
    console.error(`\n${errors.length} problema(s) en ${path.basename(file)}. No se ha generado nada:\n`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  for (const [act, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(ROOT, "src/content/acts", ACTS[act], OUTPUT), content);
  }
  console.log(`Diálogos generados: ${summary}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
