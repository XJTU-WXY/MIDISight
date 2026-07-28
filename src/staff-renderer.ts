import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, StaveConnector } from "vexflow4";
import {
  type KeySpec,
  spellingTableFor,
  letterAlterationsFor,
  midiToVexKey,
  accidentalGlyphFor,
} from "./note-spelling";

export type { KeySpec };

const SPLIT_MIDI = 60;

const DESIGN_HEIGHT = 200;
const BASE_DESIGN_WIDTH = 200;

const WIDTH_PER_ACCIDENTAL = 12;

function keyDesignWidth(accidentals: number): number {
  return BASE_DESIGN_WIDTH + Math.abs(accidentals) * WIDTH_PER_ACCIDENTAL;
}

export class StaffRenderer {
  private container: HTMLDivElement;

  constructor(container: HTMLDivElement) {
    this.container = container;
  }

  render(midiNotes: number[], keySpec: KeySpec): void {
    this.container.innerHTML = "";

    const spellingTable = spellingTableFor(keySpec.accidentals);
    const letterAlterations = letterAlterationsFor(keySpec.accidentals);
    const designWidth = keyDesignWidth(keySpec.accidentals);

    const renderer = new Renderer(this.container, Renderer.Backends.SVG);
    renderer.resize(designWidth, DESIGN_HEIGHT);
    const context = renderer.getContext();

    const staveWidth = designWidth - 40;
    const trebleY = 6;
    const bassY = DESIGN_HEIGHT / 2 + 2;

    const trebleStave = new Stave(16, trebleY, staveWidth);
    trebleStave.addClef("treble");
    trebleStave.addKeySignature(keySpec.vexKey);

    const bassStave = new Stave(16, bassY, staveWidth);
    bassStave.addClef("bass");
    bassStave.addKeySignature(keySpec.vexKey);

    trebleStave.setContext(context).draw();
    bassStave.setContext(context).draw();

    const brace = new StaveConnector(trebleStave, bassStave);
    brace.setType(StaveConnector.type.BRACE);
    brace.setContext(context).draw();

    const lineLeft = new StaveConnector(trebleStave, bassStave);
    lineLeft.setType(StaveConnector.type.SINGLE_LEFT);
    lineLeft.setContext(context).draw();

    const lineRight = new StaveConnector(trebleStave, bassStave);
    lineRight.setType(StaveConnector.type.SINGLE_RIGHT);
    lineRight.setContext(context).draw();

    const trebleNotes = midiNotes.filter((n) => n >= SPLIT_MIDI).sort((a, b) => a - b);
    const bassNotes = midiNotes.filter((n) => n < SPLIT_MIDI).sort((a, b) => a - b);

    this.drawVoice(context, trebleStave, trebleNotes, "treble", spellingTable, letterAlterations);
    this.drawVoice(context, bassStave, bassNotes, "bass", spellingTable, letterAlterations);

    this.applyViewBoxScaling(designWidth);
  }


  private applyViewBoxScaling(designWidth: number): void {
    const svg = this.container.querySelector("svg");
    if (!svg) return;

    svg.setAttribute("viewBox", `0 0 ${designWidth} ${DESIGN_HEIGHT}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.removeAttribute("style");
  }

  private drawVoice(
    context: ReturnType<Renderer["getContext"]>,
    stave: Stave,
    midiNotes: number[],
    clef: "treble" | "bass",
    spellingTable: string[],
    letterAlterations: Record<string, number>
  ): void {
    const hasNotes = midiNotes.length > 0;

    const staveNote = new StaveNote({
      clef,
      keys: hasNotes
        ? midiNotes.map((m) => midiToVexKey(m, spellingTable).vexKey)
        : [clef === "treble" ? "b/4" : "d/3"],
      duration: hasNotes ? "w" : "wr",
    });

    if (hasNotes) {
      midiNotes.forEach((midi, index) => {
        const { letter: spelling } = midiToVexKey(midi, spellingTable);
        const glyph = accidentalGlyphFor(spelling, letterAlterations);
        if (glyph) {
          staveNote.addModifier(new Accidental(glyph), index);
        }
      });
    }

    const voice = new Voice({ num_beats: 4, beat_value: 4 });
    voice.setStrict(false);
    voice.addTickables([staveNote]);

    new Formatter().joinVoices([voice]).format([voice], 40);
    voice.draw(context, stave);
  }
}