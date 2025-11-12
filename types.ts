export interface SongLine {
  chords: string;
  lyrics: string;
}

export interface SongSection {
  id: string; // Unique ID for stable rendering
  type: string;
  lines: SongLine[];
  color?: string; // Optional custom color for the section
  strummingPattern?: string; // Optional suggested strumming pattern
}

export interface FormattedSong {
  title: string;
  artist: string;
  sections: SongSection[];
}

export interface Source {
  uri: string;
  title: string;
}

export interface AccuracyReport {
  feedback: string;
  sources: Source[];
  correctedSong?: FormattedSong | null;
}