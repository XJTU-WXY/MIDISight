import { Chord } from "tonal";
import { formatNoteName, spelledPitchClass } from "./note-spelling";

export function detectChordName(midiNotes: number[], spellingTable: string[]): string {
  if (midiNotes.length === 0) {
    return "\u2014";
  }

  if (midiNotes.length === 1) {
    return formatNoteName(midiNotes[0], spellingTable);
  }

  const pitchClasses: string[] = [];
  for (const midi of midiNotes) {
    const pc = spelledPitchClass(midi, spellingTable);
    if (!pitchClasses.includes(pc)) {
      pitchClasses.push(pc);
    }
  }

  const matches = Chord.detect(pitchClasses);
  if (matches.length > 0) {
    return matches[0];
  }

  return pitchClasses.join(" ");
}
