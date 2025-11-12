import React, { useEffect, useRef, useState } from 'react';
import { chromaticScale, generateChordVariations, getRootNote } from '../utils/chordUtils';

interface ChordEditorProps {
  chord: string;
  position: { top: number; left: number };
  variations: string[];
  onSelect: (newChord: string) => void;
  onClose: () => void;
}

export const ChordEditor: React.FC<ChordEditorProps> = ({ chord, position, onSelect, onClose }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [selectedRoot, setSelectedRoot] = useState(() => getRootNote(chord));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editorRef.current && !editorRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const currentVariations = generateChordVariations(selectedRoot || 'C');

  if (currentVariations.length === 0) {
    onClose();
    return null;
  }

  return (
    <div
      ref={editorRef}
      className="absolute z-10 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-lg shadow-2xl border border-gray-200 dark:border-gray-600 p-3 max-w-sm"
      style={{ top: position.top, left: position.left, transform: 'translateY(8px)' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-3">
        <p className="text-xs uppercase font-semibold text-gray-500 dark:text-gray-400 mb-2">Root Note</p>
        <div className="grid grid-cols-6 gap-1.5">
            {chromaticScale.map(note => (
                <button
                    key={note}
                    onClick={() => setSelectedRoot(note)}
                    className={`font-mono text-base rounded-md py-1 transition-all duration-150 text-center focus:outline-none focus:ring-2 focus:ring-cyan-500 ${selectedRoot === note ? 'bg-cyan-600 text-white font-bold shadow-md' : 'bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200'}`}
                >
                    {note}
                </button>
            ))}
        </div>
      </div>
      
      <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
        <p className="text-xs uppercase font-semibold text-gray-500 dark:text-gray-400 mb-2">Variations for {selectedRoot}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {currentVariations.map(variation => (
            <button
              key={variation}
              onClick={() => onSelect(variation)}
              className="bg-gray-200 hover:bg-cyan-600 hover:text-white text-gray-800 dark:bg-gray-700 dark:text-white font-mono text-sm rounded-md py-1.5 px-2 transition-colors duration-150 text-center focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {variation}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};