
import React, { useState, useCallback, useEffect } from 'react';
import { formatSongLyrics, detectSongKey, simplifyChords, verifySongAccuracy, findSongLyrics } from './services/geminiService';
import type { FormattedSong, AccuracyReport, SongSection } from './types';
import InputPanel from './components/InputPanel';
import OutputPanel from './components/OutputPanel';
import { AccuracyReportPanel } from './components/AccuracyReportPanel';
import { MusicNoteIcon, SunIcon, MoonIcon } from './components/icons';

/**
 * Ensures all sections in a song object have a unique ID.
 * This is critical for React's rendering logic (using keys).
 * @param song The song object, which might be missing IDs.
 * @returns A FormattedSong object where every section has a unique ID.
 */
const withUniqueIds = (song: any): FormattedSong => {
  if (!song || !song.sections) {
    // Return a default structure or handle the error appropriately
    return { title: 'Invalid Song', artist: '', sections: [] };
  }
  return {
    ...song,
    sections: song.sections.map((section: any) => ({
      ...section,
      id: section.id || `section-${Date.now()}-${Math.random()}`
    }))
  };
};


/**
 * Performs a deep validation of a song object to ensure it conforms to the FormattedSong interface.
 * This prevents crashes from malformed data returned by the AI.
 * @param song The song object to validate.
 * @returns A boolean indicating if the song object is valid.
 */
const isValidSong = (song: any): song is FormattedSong => {
  if (!song || typeof song.title !== 'string' || typeof song.artist !== 'string' || !Array.isArray(song.sections)) {
    return false;
  }
  for (const section of song.sections) {
    // A section must be an object, have a string 'type', and an array 'lines'.
    if (!section || typeof section.type !== 'string' || !Array.isArray(section.lines)) {
      return false;
    }
    for (const line of section.lines) {
      // A line must be an object and have string 'chords' and 'lyrics'.
      if (!line || typeof line.chords !== 'string' || typeof line.lyrics !== 'string') {
        return false;
      }
    }
  }
  return true;
};

const ThemeToggle: React.FC<{ theme: 'dark' | 'light'; onToggle: () => void }> = ({ theme, onToggle }) => {
  return (
    <button
      onClick={onToggle}
      className="absolute top-1/2 -translate-y-1/2 right-0 p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-colors"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <SunIcon className="w-6 h-6 flex-shrink-0" /> : <MoonIcon className="w-6 h-6 flex-shrink-0" />}
    </button>
  );
};


const App: React.FC = () => {
  const [rawLyrics, setRawLyrics] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [artist, setArtist] = useState<string>('');
  const [formattedSong, setFormattedSong] = useState<FormattedSong | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fontTheme, setFontTheme] = useState<string>('default');
  const [columnCount, setColumnCount] = useState<number>(2);
  const [transposeOffset, setTransposeOffset] = useState<number>(0);
  const [fontSize, setFontSize] = useState<number>(1);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [songKey, setSongKey] = useState<string | null>(null);
  const [isDetectingKey, setIsDetectingKey] = useState<boolean>(false);
  const [isSimplifying, setIsSimplifying] = useState<boolean>(false);
  const [originalSongBeforeSimplification, setOriginalSongBeforeSimplification] = useState<FormattedSong | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [accuracyReport, setAccuracyReport] = useState<AccuracyReport | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, [theme]);


  const handleFormatManual = useCallback(async () => {
    if (!rawLyrics.trim()) {
      setError('Please enter some lyrics and chords.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setFormattedSong(null);
    setTransposeOffset(0); // Reset transpose on new format
    setFontSize(1); // Reset font size on new format
    setOrientation('landscape'); // Reset orientation on new format
    setSongKey(null); // Reset song key on new format
    setOriginalSongBeforeSimplification(null); // Reset simplification
    setAccuracyReport(null); // Reset accuracy report
    try {
      const result = await formatSongLyrics(rawLyrics, title);
      setFormattedSong(withUniqueIds(result));
      if (result.title) setTitle(result.title);
      if (result.artist) setArtist(result.artist);
    } catch (e) {
      console.error(e);
      setError('Failed to format lyrics. Please check the input or try again.');
    } finally {
      setIsLoading(false);
    }
  }, [rawLyrics, title]);
  
  const handleFindAndFormat = useCallback(async () => {
    if (!title.trim() || !artist.trim()) {
        setError('Please enter both a song title and an artist.');
        return;
    }
    setIsLoading(true);
    setError(null);
    setFormattedSong(null);
    setTransposeOffset(0);
    setFontSize(1);
    setOrientation('landscape');
    setSongKey(null);
    setOriginalSongBeforeSimplification(null);
    setAccuracyReport(null);
    setRawLyrics(''); // Clear raw lyrics when finding a new song

    try {
        const result = await findSongLyrics(title, artist);
        setFormattedSong(withUniqueIds(result));
        // The AI might find a more specific title/artist
        if (result.title) setTitle(result.title);
        if (result.artist) setArtist(result.artist);
    } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : 'Failed to find song. Please check the name or try manual entry.');
    } finally {
        setIsLoading(false);
    }
  }, [title, artist]);

  const handleClear = () => {
    setRawLyrics('');
    setTitle('');
    setArtist('');
    setFormattedSong(null);
    setError(null);
    setTransposeOffset(0);
    setFontSize(1);
    setOrientation('landscape');
    setSongKey(null);
    setOriginalSongBeforeSimplification(null);
    setAccuracyReport(null);
  };
  
  const handleDetectKey = useCallback(async (chords: string[]) => {
    if (chords.length === 0) {
      setError("No chords found to analyze.");
      return;
    }
    setIsDetectingKey(true);
    setError(null);
    try {
      const key = await detectSongKey(chords);
      setSongKey(key);
    } catch (e) {
      console.error(e);
      setError("Failed to detect song key.");
      setSongKey(null);
    } finally {
      setIsDetectingKey(false);
    }
  }, []);

  const handleSimplifyChords = useCallback(async () => {
    if (!formattedSong) return;

    setIsSimplifying(true);
    setError(null);
    const songToSimplify = originalSongBeforeSimplification || formattedSong;

    try {
        if (!originalSongBeforeSimplification) {
            setOriginalSongBeforeSimplification(formattedSong);
        }

        // FIX: Explicitly specify the type for `new Set` to `string` to help TypeScript's
        // type inference and ensure `allChords` is correctly typed as `string[]`.
        const allChords = [...new Set<string>(
            songToSimplify.sections
                .flatMap(s => s.lines)
                .flatMap(l => l.chords.split(/\s+/))
                .filter(c => c.trim() !== '')
        )];

        if (allChords.length === 0) {
            setIsSimplifying(false);
            return;
        }

        const chordMap = await simplifyChords(allChords);

        const simplifiedSections = songToSimplify.sections.map(section => ({
            ...section,
            lines: section.lines.map(line => {
                const parts = line.chords.split(/(\s+)/);
                const newChordParts = parts.map(part => {
                    if (chordMap[part]) {
                        const simplified = chordMap[part];
                        return simplified.padEnd(part.length, ' ');
                    }
                    return part;
                });
                return { ...line, chords: newChordParts.join('') };
            })
        }));

        setFormattedSong({
            ...songToSimplify,
            sections: simplifiedSections
        });

    } catch (e) {
        console.error(e);
        setError("Failed to simplify chords.");
        setOriginalSongBeforeSimplification(null); // Revert on error
    } finally {
        setIsSimplifying(false);
    }
}, [formattedSong, originalSongBeforeSimplification]);

const handleRevertSimplification = () => {
    if (originalSongBeforeSimplification) {
        setFormattedSong(originalSongBeforeSimplification);
        setOriginalSongBeforeSimplification(null);
        setTransposeOffset(0);
    }
};

const handleVerifyAccuracy = useCallback(async () => {
    if (!formattedSong) return;

    setIsVerifying(true);
    setError(null);
    setAccuracyReport(null);

    try {
      const report = await verifySongAccuracy(formattedSong);
      setAccuracyReport(report);
    } catch (e) {
      console.error(e);
      setError("Failed to verify song accuracy. Please try again.");
    } finally {
      setIsVerifying(false);
    }
}, [formattedSong]);

const handleCloseReport = () => {
    setAccuracyReport(null);
};

const handleApplyCorrections = (correctedSong: FormattedSong) => {
    // Validate the structure of the corrected song from the AI before applying it
    if (isValidSong(correctedSong)) {
        setFormattedSong(withUniqueIds(correctedSong));
        // Reset states that might be invalid for the new version
        setTransposeOffset(0);
        setSongKey(null);
        setOriginalSongBeforeSimplification(null);
        setAccuracyReport(null);
    } else {
        // If validation fails, show an error and close the panel instead of crashing
        console.error("The AI returned a 'correctedSong' with an invalid structure:", correctedSong);
        setError("Failed to apply corrections. The AI's suggested format was invalid.");
        setAccuracyReport(null);
    }
};

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 p-4 sm:p-6 lg:p-8 transition-colors duration-300">
      <header className="text-center mb-8 no-print relative">
        <h1 className="text-4xl sm:text-5xl font-bold text-black dark:text-white flex items-center justify-center gap-3">
          <MusicNoteIcon className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
          AI Lyric & Chord Formatter
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          Find any song or paste your own, and let AI create a beautiful, printable version.
        </p>
        <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 gap-8">
        <InputPanel
          rawLyrics={rawLyrics}
          setRawLyrics={setRawLyrics}
          title={title}
          setTitle={setTitle}
          artist={artist}
          setArtist={setArtist}
          onFindAndFormat={handleFindAndFormat}
          onFormatManual={handleFormatManual}
          onClear={handleClear}
          isLoading={isLoading}
          error={error}
        />
        <OutputPanel
          song={formattedSong}
          setSong={setFormattedSong}
          isLoading={isLoading}
          fontTheme={fontTheme}
          setFontTheme={setFontTheme}
          columnCount={columnCount}
          setColumnCount={setColumnCount}
          transposeOffset={transposeOffset}
          setTransposeOffset={setTransposeOffset}
          fontSize={fontSize}
          setFontSize={setFontSize}
          orientation={orientation}
          setOrientation={setOrientation}
          songKey={songKey}
          isDetectingKey={isDetectingKey}
          onDetectKey={handleDetectKey}
          isSimplifying={isSimplifying}
          isSimplified={!!originalSongBeforeSimplification}
          onSimplify={handleSimplifyChords}
          onRevert={handleRevertSimplification}
          isVerifying={isVerifying}
          onVerify={handleVerifyAccuracy}
        />
      </main>
      {accuracyReport && (
        <AccuracyReportPanel 
          report={accuracyReport}
          onClose={handleCloseReport}
          onApply={handleApplyCorrections}
        />
      )}
    </div>
  );
};

export default App;
