
import React, { useRef, memo, useCallback } from 'react';
import type { SongLine } from '../types';
import { generateMeasureBar } from '../utils/chordUtils';
import { PlusIcon } from './icons';

export interface PopoverState {
  chord: string;
  position: { top: number; left: number };
  rangeInfo: { start: number; end: number };
  node: Node;
}

interface EditableLineProps {
  line: SongLine;
  previousLine?: SongLine;
  theme: {
    chords: string;
    lyrics: string;
    chordColor: string;
  };
  onLineChange: (line: SongLine) => void;
  onChordClick: (state: PopoverState) => void;
  isInstrumentalSection: boolean;
}

const EditableLineComponent: React.FC<EditableLineProps> = ({ line, previousLine, theme, onLineChange, onChordClick, isInstrumentalSection }) => {
  const chordRef = useRef<HTMLPreElement>(null);
  const lyricRef = useRef<HTMLParagraphElement>(null);

  const isMeasureBarLine = line.lyrics.trim().startsWith('|');
  const repeatMatch = line.lyrics.match(/\s(x\d+)$/i); // More flexible regex
  const currentRepeat = repeatMatch ? repeatMatch[1] : null;
  const baseLyrics = repeatMatch ? line.lyrics.substring(0, repeatMatch.index) : line.lyrics;

  const handleBlur = () => {
    const newChords = chordRef.current?.textContent ?? '';
    const rawLyrics = lyricRef.current?.textContent ?? '';

    // ALWAYS clean the user's input first to get the true base content.
    const cleanedBaseLyrics = rawLyrics.replace(/\u00A0/g, ' ').trim();

    let finalLyrics: string;

    if (isMeasureBarLine) {
        // For measure bars, re-append the repeat count to the cleaned base.
        finalLyrics = (currentRepeat ? `${cleanedBaseLyrics} ${currentRepeat}` : cleanedBaseLyrics).trim();
    } else {
        // For normal lyrics or empty lines, the final version is just the cleaned content.
        finalLyrics = cleanedBaseLyrics;
    }

    // Only call the update function if a meaningful change has occurred.
    if (newChords !== line.chords || finalLyrics !== line.lyrics) {
        onLineChange({ chords: newChords, lyrics: finalLyrics });
    }
  };
  
  const handleAddRepeat = useCallback(() => {
    const trimmedBase = baseLyrics.trim();
    if (!trimmedBase) return;
    const newLyrics = `${trimmedBase} x2`;
    onLineChange({ chords: line.chords, lyrics: newLyrics });
  }, [baseLyrics, line.chords, onLineChange]);
  
  const handleRepeatBlur = useCallback((e: React.FocusEvent<HTMLSpanElement>) => {
    const newRepeatText = e.currentTarget.textContent || '';
    const digits = newRepeatText.replace(/[^0-9]/g, '');
    const sanitizedRepeat = digits ? `x${digits}` : '';

    const newLyrics = (baseLyrics.trim() + (sanitizedRepeat ? ` ${sanitizedRepeat}` : '')).trim();

    if (newLyrics !== line.lyrics) {
      onLineChange({ chords: line.chords, lyrics: newLyrics });
    }
  }, [baseLyrics, line.chords, line.lyrics, onLineChange]);

  const handleChordClick = useCallback((e: React.MouseEvent<HTMLPreElement>) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return;
  
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
  
    if (node.nodeType !== Node.TEXT_NODE) return;
  
    const textContent = node.textContent || '';
    const caretPosition = range.startOffset;
  
    let start = textContent.lastIndexOf(' ', caretPosition - 1) + 1;
    let end = textContent.indexOf(' ', caretPosition);
    if (end === -1) {
      end = textContent.length;
    }
  
    const potentialChord = textContent.substring(start, end).trim();
    if (!potentialChord) return;

    const preciseEnd = start + potentialChord.length;
  
    const tempRange = document.createRange();
    tempRange.setStart(node, start);
    tempRange.setEnd(node, preciseEnd);
    const rect = tempRange.getBoundingClientRect();
  
    onChordClick({
      chord: potentialChord,
      position: { top: rect.bottom + window.scrollY, left: rect.left + window.scrollX },
      rangeInfo: { start: start, end: preciseEnd },
      node: node,
    });
  }, [onChordClick]);
  
  const handleAddMeasureBar = useCallback(() => {
    const chordsToUse = previousLine?.chords || '';
    const measureBar = generateMeasureBar(chordsToUse);
    onLineChange({ chords: line.chords, lyrics: measureBar });
  }, [previousLine, line.chords, onLineChange]);


  const isEmptyLyricLine = !line.lyrics || line.lyrics.replace(/\u00A0/g, ' ').trim() === '';

  if (isInstrumentalSection && isEmptyLyricLine) {
    return (
      <div className="group break-inside-avoid">
        {line.chords && (
          <pre
            ref={chordRef}
            contentEditable
            suppressContentEditableWarning
            onBlur={handleBlur}
            onClick={handleChordClick}
            className={`font-bold text-[0.875em] leading-tight outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-gray-100 dark:focus:bg-gray-900/50 rounded-sm px-1 -mx-1 whitespace-pre-wrap break-words ${theme.chords} ${theme.chordColor}`}
            dangerouslySetInnerHTML={{ __html: line.chords }}
            spellCheck="false"
          />
        )}
        <button
          onClick={handleAddMeasureBar}
          className="w-full text-left p-1 my-0.5 rounded-sm bg-gray-200/50 hover:bg-gray-200 dark:bg-gray-700/50 dark:hover:bg-gray-700 transition-colors text-gray-500 dark:text-gray-400 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-2"
        >
          <PlusIcon className="w-4 h-4 flex-shrink-0" />
          <span className="font-mono text-sm">Add Measure Bar</span>
        </button>
      </div>
    );
  }

  return (
    <div className="group relative break-inside-avoid">
      {line.chords && (
        <pre
          ref={chordRef}
          contentEditable
          suppressContentEditableWarning
          onBlur={handleBlur}
          onClick={handleChordClick}
          className={`font-bold text-[0.875em] leading-tight outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-gray-100 dark:focus:bg-gray-900/50 rounded-sm px-1 -mx-1 whitespace-pre-wrap break-words ${theme.chords} ${theme.chordColor}`}
          dangerouslySetInnerHTML={{ __html: line.chords }}
          spellCheck="false"
        />
      )}
      <div className="flex items-baseline gap-2">
        <p
            ref={lyricRef}
            contentEditable
            suppressContentEditableWarning
            onBlur={handleBlur}
            className={`text-gray-800 dark:text-gray-200 text-[1em] leading-tight outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-gray-100 dark:focus:bg-gray-900/50 rounded-sm px-1 -mx-1 break-words ${
            isMeasureBarLine 
            ? `font-roboto-mono tracking-wider ${theme.chordColor}`
            : `flex-grow ${theme.lyrics}`
            }`}
            dangerouslySetInnerHTML={{ __html: (isMeasureBarLine ? baseLyrics : line.lyrics) || '&nbsp;' }}
            spellCheck="false"
        />
        {isMeasureBarLine && (
            currentRepeat ? (
                <span
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={handleRepeatBlur}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLElement).blur(); } }}
                    className={`flex-shrink-0 text-xs font-mono font-bold rounded px-1.5 py-0.5 transition-colors outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-800 focus:ring-cyan-500 ${theme.chordColor} bg-gray-200 dark:bg-gray-700`}
                    dangerouslySetInnerHTML={{ __html: currentRepeat }}
                />
            ) : (
                <button
                    onClick={handleAddRepeat}
                    contentEditable={false} // Prevent button from being editable or capturing focus in a weird way
                    className={`flex-shrink-0 text-xs font-mono font-bold rounded px-1.5 py-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-800 focus:ring-cyan-500 text-gray-500 bg-gray-200/50 hover:bg-gray-300 dark:bg-gray-700/50 dark:hover:bg-gray-600`}
                    title="Add repeat count"
                >
                x?
                </button>
            )
        )}
      </div>
    </div>
  );
};

export const EditableLine = memo(EditableLineComponent);
