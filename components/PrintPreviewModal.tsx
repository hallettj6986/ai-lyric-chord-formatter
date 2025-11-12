
import React, { useState, useMemo } from 'react';
import type { FormattedSong } from '../types';
import { transposeChordLine } from '../utils/chordUtils';
import { getChordFingering } from '../utils/chordDiagrams';
import ChordDiagram from './ChordDiagram';
import { getSectionStyles } from './OutputPanel';
import { LandscapeIcon, MinusIcon, PlusIcon, PortraitIcon, PrintIcon, SingleColumnIcon, ThreeColumnIcon, TwoColumnIcon, XIcon } from './icons';

interface PrintPreviewModalProps {
    song: FormattedSong;
    transposeOffset: number;
    isOpen: boolean;
    onClose: () => void;
    initialSettings: {
        fontTheme: string;
        fontSize: number;
        columnCount: number;
        orientation: 'portrait' | 'landscape';
        songKey: string | null;
    };
}

const fontThemes: { [key: string]: { title: string; artist: string; section: string; chords: string; lyrics: string } } = {
  default: { title: 'font-merriweather', artist: 'font-inter', section: 'font-inter', chords: 'font-roboto-mono', lyrics: 'font-merriweather' },
  classic: { title: 'font-lora', artist: 'font-lora', section: 'font-lora', chords: 'font-courier-prime', lyrics: 'font-lora' },
  modern: { title: 'font-lato', artist: 'font-lato', section: 'font-lato', chords: 'font-roboto-mono', lyrics: 'font-lato' },
  typewriter: { title: 'font-courier-prime', artist: 'font-courier-prime', section: 'font-courier-prime', chords: 'font-courier-prime', lyrics: 'font-courier-prime' },
};

const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ song, transposeOffset, isOpen, onClose, initialSettings }) => {
    const [fontSize, setFontSize] = useState(initialSettings.fontSize);
    const [columnCount, setColumnCount] = useState(initialSettings.columnCount);
    const [orientation, setOrientation] = useState(initialSettings.orientation);
    const [showChordDiagrams, setShowChordDiagrams] = useState(true);
    const [showStrumming, setShowStrumming] = useState(true);
    const [showKey, setShowKey] = useState(true);
    const [useColors, setUseColors] = useState(true);

    const displaySong = useMemo(() => {
        if (transposeOffset === 0) return song;
        return {
            ...song,
            sections: song.sections.map(section => ({
                ...section,
                lines: section.lines.map(line => ({
                    ...line,
                    chords: transposeChordLine(line.chords, transposeOffset),
                })),
            })),
        };
    }, [song, transposeOffset]);

    const uniqueTransposedChords = useMemo(() => {
        const chords = displaySong.sections
            .flatMap(section => section.lines)
            .flatMap(line => line.chords.split(/\s+/))
            .filter(chord => chord.trim() !== '');
        return [...new Set(chords)];
    }, [displaySong]);
    
    if (!isOpen) return null;

    const currentTheme = fontThemes[initialSettings.fontTheme];
    const columnClasses: { [key: number]: string } = {
        1: 'columns-1',
        2: 'columns-2',
        3: 'columns-3',
    };
    const orientationClasses = orientation === 'landscape' ? 'w-[11in] h-[8.5in]' : 'w-[8.5in] h-[11in]';

    return (
        <div className="fixed inset-0 bg-gray-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-gray-100 dark:bg-gray-800 rounded-lg shadow-2xl w-full h-full flex flex-col" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <header className="flex-shrink-0 bg-white dark:bg-gray-900 p-3 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Print Preview</h2>
                    <div className="flex items-center gap-2">
                        <button onClick={() => window.print()} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 flex items-center gap-2 transform hover:scale-105">
                            <PrintIcon className="w-5 h-5 flex-shrink-0"/>
                            Print
                        </button>
                        <button onClick={onClose} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700">
                            <XIcon className="w-6 h-6 flex-shrink-0"/>
                        </button>
                    </div>
                </header>

                <div className="flex-grow flex p-4 gap-4 overflow-hidden">
                    {/* Settings Panel */}
                    <div className="w-64 flex-shrink-0 bg-white dark:bg-gray-900 rounded-md p-4 space-y-6 overflow-y-auto no-print">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Font Size</label>
                            <div className="flex items-center gap-2 mt-1">
                                <button onClick={() => setFontSize(s => Math.max(0.5, s - 0.05))} className="p-1.5 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"><MinusIcon className="w-5 h-5 flex-shrink-0"/></button>
                                <span className="font-mono font-bold w-12 text-center">{Math.round(fontSize * 100)}%</span>
                                <button onClick={() => setFontSize(s => Math.min(2.0, s + 0.05))} className="p-1.5 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"><PlusIcon className="w-5 h-5 flex-shrink-0"/></button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Columns</label>
                            <div className="flex items-center gap-1 mt-1 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
                                <button onClick={() => setColumnCount(1)} className={`p-1.5 rounded w-full ${columnCount === 1 ? 'bg-white dark:bg-gray-800 text-cyan-500' : 'text-gray-600 dark:text-gray-300'}`}><SingleColumnIcon className="w-5 h-5 mx-auto flex-shrink-0"/></button>
                                <button onClick={() => setColumnCount(2)} className={`p-1.5 rounded w-full ${columnCount === 2 ? 'bg-white dark:bg-gray-800 text-cyan-500' : 'text-gray-600 dark:text-gray-300'}`}><TwoColumnIcon className="w-5 h-5 mx-auto flex-shrink-0"/></button>
                                <button onClick={() => setColumnCount(3)} className={`p-1.5 rounded w-full ${columnCount === 3 ? 'bg-white dark:bg-gray-800 text-cyan-500' : 'text-gray-600 dark:text-gray-300'}`}><ThreeColumnIcon className="w-5 h-5 mx-auto flex-shrink-0"/></button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Orientation</label>
                            <div className="flex items-center gap-1 mt-1 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
                                <button onClick={() => setOrientation('portrait')} className={`p-1.5 rounded w-full ${orientation === 'portrait' ? 'bg-white dark:bg-gray-800 text-cyan-500' : 'text-gray-600 dark:text-gray-300'}`}><PortraitIcon className="w-5 h-5 mx-auto flex-shrink-0"/></button>
                                <button onClick={() => setOrientation('landscape')} className={`p-1.5 rounded w-full ${orientation === 'landscape' ? 'bg-white dark:bg-gray-800 text-cyan-500' : 'text-gray-600 dark:text-gray-300'}`}><LandscapeIcon className="w-5 h-5 mx-auto flex-shrink-0"/></button>
                            </div>
                        </div>
                         <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                             <label className="flex items-center justify-between">
                                 <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Colors</span>
                                 <input type="checkbox" checked={useColors} onChange={e => setUseColors(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500" />
                             </label>
                             <label className="flex items-center justify-between">
                                 <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Key</span>
                                 <input type="checkbox" checked={showKey} onChange={e => setShowKey(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500" />
                             </label>
                             <label className="flex items-center justify-between">
                                 <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Strumming</span>
                                 <input type="checkbox" checked={showStrumming} onChange={e => setShowStrumming(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500" />
                             </label>
                             <label className="flex items-center justify-between">
                                 <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Chord Diagrams</span>
                                 <input type="checkbox" checked={showChordDiagrams} onChange={e => setShowChordDiagrams(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500" />
                             </label>
                         </div>
                    </div>

                    {/* Preview Area */}
                    <div className="flex-grow bg-gray-500/50 rounded-md overflow-auto flex items-start justify-center p-4">
                        <div id="print-area" className={`bg-white text-black shadow-lg p-8 scale-95 origin-top ${orientationClasses}`}>
                           <div id="print-area-content" style={{ fontSize: `${fontSize * 14}px` }}> {/* Base font size e.g. 14px */}
                               <div className="flex justify-between items-start gap-8 mb-6">
                                   <div>
                                       <h1 className={`${currentTheme.title} text-3xl font-bold`}>{displaySong.title}</h1>
                                       <h2 className={`${currentTheme.artist} text-lg`}>{displaySong.artist}</h2>
                                       {showKey && initialSettings.songKey && <p className={`${currentTheme.artist} text-base mt-2`}><span className="font-semibold">Key:</span> {initialSettings.songKey}</p>}
                                   </div>
                               </div>

                               {showChordDiagrams && uniqueTransposedChords.length > 0 && (
                                   <div className="mb-6 p-2 bg-gray-100 rounded-md break-inside-avoid">
                                       <h3 className="text-xs font-bold text-gray-500 mb-2">Chord Diagrams</h3>
                                       <div className="flex flex-wrap gap-1">
                                           {uniqueTransposedChords.map(chord => {
                                               const fingering = getChordFingering(chord);
                                               return fingering ? <ChordDiagram key={chord} chordName={chord} fingering={fingering} size="small" /> : null;
                                           })}
                                       </div>
                                   </div>
                               )}

                               <div className={`space-y-0 ${columnClasses[columnCount]}`}>
                                   {displaySong.sections.map((section) => {
                                       const isRepeat = section.type.toLowerCase().startsWith('repeat');
                                       const styles = getSectionStyles(section, displaySong.sections, useColors);
                                       return (
                                           <div key={section.id} className="p-1 break-inside-avoid">
                                               <h3 className={`${currentTheme.section} text-base font-bold ${styles.headerClasses} ${isRepeat ? 'italic' : ''}`}>{section.type}</h3>
                                               {showStrumming && section.strummingPattern && !isRepeat && <p className="text-xs font-roboto-mono text-gray-600 pl-4">Strum: {section.strummingPattern}</p>}
                                               {!isRepeat && section.lines.map((line, lineIndex) => (
                                                   <div key={lineIndex}>
                                                       {line.chords && <pre className={`${currentTheme.chords} font-bold text-[0.875em] ${styles.chordClasses}`}>{line.chords}</pre>}
                                                       <p className={`${currentTheme.lyrics} text-[1em]`}>{line.lyrics || <>&nbsp;</> }</p>
                                                   </div>
                                               ))}
                                           </div>
                                       );
                                   })}
                               </div>
                           </div>
                       </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrintPreviewModal;
