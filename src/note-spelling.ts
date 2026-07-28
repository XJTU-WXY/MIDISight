export interface KeySpec {
  label: string;
  vexKey: string;
  accidentals: number;
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const NATURAL_PITCH_CLASS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const PITCH_CLASS_TO_NATURAL_LETTER: Record<number, string> = {
  0: "C",
  2: "D",
  4: "E",
  5: "F",
  7: "G",
  9: "A",
  11: "B",
};

const SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"];

interface DiatonicEntry {
  letter: string;
  alter: number; // -1 (flat), 0 (natural), or +1 (sharp)
}

function buildLetterAlterations(accidentals: number): Record<string, number> {
  const alterOf: Record<string, number> = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (accidentals > 0) {
    for (let i = 0; i < accidentals; i++) alterOf[SHARP_ORDER[i]] = 1;
  } else if (accidentals < 0) {
    for (let i = 0; i < -accidentals; i++) alterOf[FLAT_ORDER[i]] = -1;
  }
  return alterOf;
}

function buildDiatonicMap(accidentals: number): Map<number, DiatonicEntry> {
  const alterOf = buildLetterAlterations(accidentals);
  const map = new Map<number, DiatonicEntry>();
  for (const letter of LETTERS) {
    const alter = alterOf[letter];
    const pitchClass = (((NATURAL_PITCH_CLASS[letter] + alter) % 12) + 12) % 12;
    map.set(pitchClass, { letter, alter });
  }
  return map;
}

function accidentalSuffix(letter: string, alter: number): string {
  const lower = letter.toLowerCase();
  if (alter === 1) return `${lower}#`;
  if (alter === -1) return `${lower}b`;
  if (alter === 2) return `${lower}##`;
  if (alter === -2) return `${lower}bb`;
  return lower;
}

function buildChromaticSpelling(accidentals: number): string[] {
  const diatonic = buildDiatonicMap(accidentals);
  const spelling: string[] = new Array(12).fill("");

  diatonic.forEach((entry, pitchClass) => {
    spelling[pitchClass] = accidentalSuffix(entry.letter, entry.alter);
  });

  const sharpOriented = accidentals >= 0;

  for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
    if (spelling[pitchClass]) continue;

    const naturalLetter = PITCH_CLASS_TO_NATURAL_LETTER[pitchClass];
    if (naturalLetter) {
      spelling[pitchClass] = accidentalSuffix(naturalLetter, 0);
      continue;
    }

    const lower = diatonic.get((pitchClass - 1 + 12) % 12);
    const upper = diatonic.get((pitchClass + 1) % 12);
    const lowerOption = lower ? { letter: lower.letter, alter: lower.alter + 1 } : null;
    const upperOption = upper ? { letter: upper.letter, alter: upper.alter - 1 } : null;
    const inSingleAccidentalRange = (opt: { alter: number } | null) => !!opt && Math.abs(opt.alter) <= 1;

    let chosen = sharpOriented
      ? inSingleAccidentalRange(lowerOption)
        ? lowerOption
        : inSingleAccidentalRange(upperOption)
          ? upperOption
          : null
      : inSingleAccidentalRange(upperOption)
        ? upperOption
        : inSingleAccidentalRange(lowerOption)
          ? lowerOption
          : null;

    if (!chosen) {
      if (lowerOption && upperOption) {
        chosen = Math.abs(lowerOption.alter) <= Math.abs(upperOption.alter) ? lowerOption : upperOption;
      } else {
        chosen = lowerOption ?? upperOption;
      }
    }

    spelling[pitchClass] = chosen ? accidentalSuffix(chosen.letter, chosen.alter) : accidentalSuffix("C", 0);
  }

  return spelling;
}

const spellingCache = new Map<number, string[]>();
const alterationsCache = new Map<number, Record<string, number>>();

export function spellingTableFor(accidentals: number): string[] {
  let table = spellingCache.get(accidentals);
  if (!table) {
    table = buildChromaticSpelling(accidentals);
    spellingCache.set(accidentals, table);
  }
  return table;
}

export function letterAlterationsFor(accidentals: number): Record<string, number> {
  let table = alterationsCache.get(accidentals);
  if (!table) {
    table = buildLetterAlterations(accidentals);
    alterationsCache.set(accidentals, table);
  }
  return table;
}


function parseSpelling(spelling: string): { letter: string; alter: number } {
  const letter = spelling[0].toUpperCase();
  const suffix = spelling.slice(1);
  let alter = 0;
  if (suffix === "#") alter = 1;
  else if (suffix === "b") alter = -1;
  else if (suffix === "##") alter = 2;
  else if (suffix === "bb") alter = -2;
  return { letter, alter };
}

export function midiToVexKey(midi: number, spellingTable: string[]): { vexKey: string; letter: string } {
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const letter = spellingTable[pitchClass];
  return { vexKey: `${letter}/${octave}`, letter };
}


export function accidentalGlyphFor(spelling: string, letterAlterations: Record<string, number>): string | null {
  const { letter, alter } = parseSpelling(spelling);
  const impliedAlter = letterAlterations[letter] ?? 0;
  if (alter === impliedAlter) return null;
  if (alter === 0) return "n";
  if (alter === 1) return "#";
  if (alter === -1) return "b";
  if (alter === 2) return "##";
  if (alter === -2) return "bb";
  return null;
}

export function spelledPitchClass(midi: number, spellingTable: string[]): string {
  const pitchClass = ((midi % 12) + 12) % 12;
  const spelled = spellingTable[pitchClass];
  return spelled[0].toUpperCase() + spelled.slice(1);
}


export function formatNoteName(midi: number, spellingTable: string[]): string {
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const spelled = spellingTable[pitchClass];
  const letter = spelled[0].toUpperCase();
  const suffix = spelled.slice(1).replace(/#/g, "\u266F").replace(/b/g, "\u266D");
  return `${letter}${suffix}${octave}`;
}
