export interface ChordFingering {
  frets: (number | 'x')[];
  baseFret?: number;
  barres?: { from: number; to: number; fret: number }[];
}

const chordLibrary: { [key: string]: ChordFingering } = {
  // A chords
  'A': { frets: ['x', 0, 2, 2, 2, 0] },
  'Am': { frets: ['x', 0, 2, 2, 1, 0] },
  'A7': { frets: ['x', 0, 2, 0, 2, 0] },
  'Amaj7': { frets: ['x', 0, 2, 1, 2, 0] },

  // B chords
  'B': { baseFret: 2, frets: ['x', 2, 4, 4, 4, 2], barres: [{ from: 1, to: 5, fret: 2}] },
  'Bm': { baseFret: 2, frets: ['x', 2, 4, 4, 3, 2], barres: [{ from: 1, to: 5, fret: 2}] },
  'B7': { baseFret: 2, frets: ['x', 2, 1, 2, 0, 2] },

  // C chords
  'C': { frets: ['x', 3, 2, 0, 1, 0] },
  'Cmaj7': { frets: ['x', 3, 2, 0, 0, 0] },
  'C7': { frets: ['x', 3, 2, 3, 1, 0] },
  'Cadd9': { frets: ['x', 3, 2, 0, 3, 0] },

  // D chords
  'D': { frets: ['x', 'x', 0, 2, 3, 2] },
  'Dm': { frets: ['x', 'x', 0, 2, 3, 1] },
  'D7': { frets: ['x', 'x', 0, 2, 1, 2] },
  'Dsus4': { frets: ['x', 'x', 0, 2, 3, 3] },
  
  // E chords
  'E': { frets: [0, 2, 2, 1, 0, 0] },
  'Em': { frets: [0, 2, 2, 0, 0, 0] },
  'E7': { frets: [0, 2, 0, 1, 0, 0] },

  // F chords
  'F': { frets: [1, 3, 3, 2, 1, 1], barres: [{ from: 0, to: 5, fret: 1 }] },
  'Fm': { frets: [1, 3, 3, 1, 1, 1], barres: [{ from: 0, to: 5, fret: 1 }] },
  'Fmaj7': { frets: ['x', 'x', 3, 2, 1, 0] },

  // G chords
  'G': { frets: [3, 2, 0, 0, 0, 3] },
  'G7': { frets: [3, 2, 0, 0, 0, 1] },

  // Flat chords (to be aliased by sharp chords)
  'Bb': { baseFret: 6, frets: [6, 8, 8, 7, 6, 6], barres: [{ from: 0, to: 5, fret: 6 }] },
  'Db': { baseFret: 4, frets: ['x', 4, 6, 6, 6, 4], barres: [{ from: 1, to: 5, fret: 4 }] },
  'Eb': { baseFret: 6, frets: ['x', 6, 8, 8, 8, 6], barres: [{ from: 1, to: 5, fret: 6 }] },
  'Gb': { baseFret: 2, frets: [2, 4, 4, 3, 2, 2], barres: [{ from: 0, to: 5, fret: 2 }] },
  'Ab': { baseFret: 4, frets: [4, 6, 6, 5, 4, 4], barres: [{ from: 0, to: 5, fret: 4 }] },
};

// FIX: (L46-50) Moved alias definitions outside of the main chordLibrary object literal.
// This resolves the "used before its declaration" error by ensuring chordLibrary is fully initialized
// before being referenced.
chordLibrary['A#'] = chordLibrary['Bb'];
chordLibrary['C#'] = chordLibrary['Db'];
chordLibrary['D#'] = chordLibrary['Eb'];
chordLibrary['F#'] = chordLibrary['Gb'];
chordLibrary['G#'] = chordLibrary['Ab'];

export const getChordFingering = (chordName: string): ChordFingering | null => {
  return chordLibrary[chordName] || null;
};
