import type { SongSection } from '../types';

const chordQualities = [
  'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'dim', 'aug', '6', 'm6', 'add9'
];

export const chromaticScale = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];

const PITCHES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const FLAT_TO_SHARP: { [key: string]: string } = {
  'Bb': 'A#', 'Cb': 'B',  'Db': 'C#',
  'Eb': 'D#', 'Fb': 'E',  'Gb': 'F#',
  'Ab': 'G#',
};

export const getRootNote = (chord: string): string => {
  if (!chord) return '';
  if (chord.length > 1 && (chord[1] === '#' || chord[1] === 'b')) {
    return chord.substring(0, 2);
  }
  return chord.substring(0, 1);
};

export const transposeChord = (chord: string, semitones: number): string => {
  if (!chord || semitones === 0) return chord;

  const rootRegex = /^[A-G](?:#|b)?/;
  const rootMatch = chord.match(rootRegex);
  if (!rootMatch) return chord;

  let root = rootMatch[0];
  const quality = chord.substring(root.length);
  
  // Normalize flats to sharps for calculation
  if (root.includes('b')) {
    root = FLAT_TO_SHARP[root] || root;
  }

  const currentIndex = PITCHES.indexOf(root);
  if (currentIndex === -1) return chord; // Not a valid pitch

  const newIndex = (currentIndex + (semitones % 12) + 12) % 12;
  const newRoot = PITCHES[newIndex];

  return newRoot + quality;
};

export const transposeChordLine = (line: string, semitones: number): string => {
  if (!line || semitones === 0) return line;

  // This regex is designed to find musical chords in a string.
  // It looks for a note (A-G), optional sharp/flat, and common chord quality suffixes.
  const chordRegex = /([A-G](?:#|b)?(?:m|maj|min|dim|aug|sus|add|7|9|11|13|6|b5|M)*)/g;
  
  return line.replace(chordRegex, (match) => transposeChord(match, semitones));
};

export const generateChordVariations = (chord: string): string[] => {
  const root = getRootNote(chord);
  if (!root || root.trim() === '') return [];

  const variations = new Set<string>();
  
  // Add major and minor first for priority
  variations.add(root);
  variations.add(root + 'm');
  
  chordQualities.forEach(q => {
    variations.add(root + q);
  });

  // Ensure original complex chord is included if it's not a basic variation
  variations.add(chord);

  // Sort by length then alphabetically for a clean look
  return Array.from(variations).sort((a, b) => a.length - b.length || a.localeCompare(b));
};

export function generateMeasureBar(chordString: string): string {
  const chords = chordString.trim().split(/\s+/).filter(Boolean);
  if (chords.length === 0) {
    return '| / / / / |';
  }

  const measures = [];
  // Group chords in pairs for measures, creating one measure of slashes for every 1-2 chords.
  for (let i = 0; i < chords.length; i += 2) {
    measures.push('/ / / /');
  }
  
  return `| ${measures.join(' | ')} |`;
}

/**
 * Finds the next available name for a section based on existing sections.
 * e.g., if "Verse 1" exists, duplicating it will return "Verse 2".
 * If "Chorus" exists, adding a new one will return "Chorus 2".
 */
export function findNextSectionName(baseType: string, sections: SongSection[]): string {
    const coreName = baseType.replace(/\s+\d+$/, '').trim();
    const pattern = new RegExp(`^${coreName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}(?:\\s(\\d+))?$`, 'i');
    
    let maxNum = 0;
    
    sections.forEach(sec => {
        const match = (sec.type || '').match(pattern);
        if (match) {
            if (match[1]) { // If it has a number, e.g., "Verse 2"
                maxNum = Math.max(maxNum, parseInt(match[1], 10));
            } else { // If it's just the base name, e.g., "Verse"
                maxNum = Math.max(maxNum, 1);
            }
        }
    });

    return `${coreName} ${maxNum + 1}`;
}