
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import type { FormattedSong, SongSection, SongLine } from '../types';
import { LoaderIcon, FontIcon, SingleColumnIcon, TwoColumnIcon, ThreeColumnIcon, PlusIcon, MinusIcon, DragHandleIcon, LandscapeIcon, PortraitIcon, AutofitIcon, ChordChartIcon, SimplifyIcon, UndoIcon, AccuracyIcon, StrummingIcon, FileExportIcon } from './icons';
import { EditableLine, PopoverState } from './EditableLine';
import { ChordEditor } from './ChordEditor';
import { generateChordVariations, transposeChordLine, transposeChord, findNextSectionName } from '../utils/chordUtils';
import PrintStyles from './PrintStyles';
import { SectionHeader } from './SectionHeader';
import ChordDiagram from './ChordDiagram';
import { getChordFingering } from '../utils/chordDiagrams';
import { suggestStrummingPatterns } from '../services/geminiService';
import { svgStringToPngBase64 } from '../utils/svgToImage';
import { exportToDocx } from '../services/docxExportService';

interface OutputPanelProps {
  song: FormattedSong | null;
  setSong: React.Dispatch<React.SetStateAction<FormattedSong | null>>;
  isLoading: boolean;
  fontTheme: string;
  setFontTheme: (theme: string) => void;
  columnCount: number;
  setColumnCount: (count: number | ((prev: number) => number)) => void;
  transposeOffset: number;
  setTransposeOffset: (offset: number | ((prev: number) => number)) => void;
  fontSize: number;
  setFontSize: (value: number | ((prev: number) => number)) => void;
  orientation: 'portrait' | 'landscape';
  setOrientation: (orientation: 'portrait' | 'landscape') => void;
  songKey: string | null;
  isDetectingKey: boolean;
  onDetectKey: (chords: string[]) => void;
  isSimplifying: boolean;
  isSimplified: boolean;
  onSimplify: () => void;
  onRevert: () => void;
  isVerifying: boolean;
  onVerify: () => void;
}

const fontThemes: { [key: string]: { name: string; title: string; artist: string; section: string; chords: string; lyrics: string } } = {
  default: {
    name: 'Default Mix',
    title: 'font-merriweather',
    artist: 'font-inter',
    section: 'font-inter',
    chords: 'font-roboto-mono',
    lyrics: 'font-merriweather',
  },
  classic: {
    name: 'Classic Serif',
    title: 'font-lora',
    artist: 'font-lora',
    section: 'font-lora',
    chords: 'font-courier-prime',
    lyrics: 'font-lora',
  },
  modern: {
    name: 'Modern Sans',
    title: 'font-lato',
    artist: 'font-lato',
    section: 'font-lato',
    chords: 'font-roboto-mono',
    lyrics: 'font-lato',
  },
  typewriter: {
    name: 'Typewriter Mono',
    title: 'font-courier-prime',
    artist: 'font-courier-prime',
    section: 'font-courier-prime',
    chords: 'font-courier-prime',
    lyrics: 'font-courier-prime',
  },
};

export const colorThemes: { [key: string]: { containerClasses: string; headerClasses: string; chordClasses: string } } = {
  red: { containerClasses: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/50', headerClasses: 'text-red-600 print:text-red-600 dark:text-red-300 border-b-2 border-red-200 dark:border-red-700/50', chordClasses: 'text-red-700 print:text-red-700 dark:text-red-300' },
  orange: { containerClasses: 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/50', headerClasses: 'text-orange-600 print:text-orange-600 dark:text-orange-300 border-b-2 border-orange-200 dark:border-orange-700/50', chordClasses: 'text-orange-700 print:text-orange-700 dark:text-orange-300' },
  yellow: { containerClasses: 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800/50', headerClasses: 'text-yellow-600 print:text-yellow-600 dark:text-yellow-300 border-b-2 border-yellow-200 dark:border-yellow-700/50', chordClasses: 'text-yellow-700 print:text-yellow-700 dark:text-yellow-300' },
  green: { containerClasses: 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800/50', headerClasses: 'text-green-600 print:text-green-600 dark:text-green-300 border-b-2 border-green-200 dark:border-green-700/50', chordClasses: 'text-green-700 print:text-green-700 dark:text-green-300' },
  teal: { containerClasses: 'bg-teal-50 border-teal-200 dark:bg-teal-900/20 dark:border-teal-800/50', headerClasses: 'text-teal-600 print:text-teal-600 dark:text-teal-300 border-b-2 border-teal-200 dark:border-teal-700/50', chordClasses: 'text-teal-700 print:text-teal-700 dark:text-teal-300' },
  blue: { containerClasses: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800/50', headerClasses: 'text-blue-600 print:text-blue-600 dark:text-blue-300 border-b-2 border-blue-200 dark:border-blue-700/50', chordClasses: 'text-blue-700 print:text-blue-700 dark:text-blue-300' },
  indigo: { containerClasses: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800/50', headerClasses: 'text-indigo-600 print:text-indigo-600 dark:text-indigo-300 border-b-2 border-indigo-200 dark:border-indigo-700/50', chordClasses: 'text-indigo-700 print:text-indigo-700 dark:text-indigo-300' },
  purple: { containerClasses: 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800/50', headerClasses: 'text-purple-600 print:text-purple-600 dark:text-purple-300 border-b-2 border-purple-200 dark:border-purple-700/50', chordClasses: 'text-purple-700 print:text-purple-700 dark:text-purple-300' },
  pink: { containerClasses: 'bg-pink-50 border-pink-200 dark:bg-pink-900/20 dark:border-pink-800/50', headerClasses: 'text-pink-600 print:text-pink-600 dark:text-pink-300 border-b-2 border-pink-200 dark:border-pink-700/50', chordClasses: 'text-pink-700 print:text-pink-700 dark:text-pink-300' },
  default: { containerClasses: 'bg-gray-100 border-gray-200 dark:bg-gray-700/50 dark:border-gray-600/50', headerClasses: 'text-cyan-600 print:text-cyan-600 dark:text-cyan-400 border-b-2 border-gray-300 dark:border-gray-600', chordClasses: 'text-cyan-700 print:text-cyan-700 dark:text-cyan-300' },
};

export const getSectionStyles = (section: SongSection, allSections: SongSection[], useColors: boolean = true): { containerClasses: string; headerClasses: string; chordClasses: string } => {
  if (!useColors) {
    return { 
        containerClasses: 'bg-transparent border-gray-200 dark:bg-transparent dark:border-gray-600/50', 
        headerClasses: 'text-black print:text-black dark:text-white border-b-2 border-gray-300 dark:border-gray-600', 
        chordClasses: 'text-black print:text-black dark:text-white' 
    };
  }
  
  if (section.color && colorThemes[section.color]) {
    return colorThemes[section.color];
  }

  const sectionType = section.type || '';

  if (sectionType.toLowerCase().startsWith('repeat')) {
    const originalTypeName = sectionType.replace(/^repeat\s+/i, '');
    const originalSection = allSections.find(s => s.type === originalTypeName);
    if (originalSection) {
      return getSectionStyles(originalSection, allSections); // Recurse to find original's color
    }
  }
  
  const lowerType = sectionType.toLowerCase();
  if (lowerType.startsWith('chorus')) return colorThemes.red;
  if (lowerType.startsWith('verse')) return colorThemes.blue;
  if (lowerType.startsWith('bridge')) return colorThemes.green;
  if (lowerType.startsWith('intro') || lowerType.startsWith('outro')) return colorThemes.yellow;
  if (lowerType.includes('solo') || lowerType.includes('instrumental')) return colorThemes.purple;
  
  return colorThemes.default;
};


const getRepeatButtonStyles = (type: string, allSections: SongSection[]): string => {
  const originalSection = allSections.find(s => s.type === type);
  const color = originalSection?.color;

  const colorMap: { [key: string]: string } = {
    red: 'bg-red-200 hover:bg-red-300 text-red-800 dark:bg-red-800 dark:hover:bg-red-700 dark:text-red-100',
    orange: 'bg-orange-200 hover:bg-orange-300 text-orange-800 dark:bg-orange-800 dark:hover:bg-orange-700 dark:text-orange-100',
    yellow: 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800 dark:bg-yellow-800 dark:hover:bg-yellow-700 dark:text-yellow-100',
    green: 'bg-green-200 hover:bg-green-300 text-green-800 dark:bg-green-800 dark:hover:bg-green-700 dark:text-green-100',
    teal: 'bg-teal-200 hover:bg-teal-300 text-teal-800 dark:bg-teal-800 dark:hover:bg-teal-700 dark:text-teal-100',
    blue: 'bg-blue-200 hover:bg-blue-300 text-blue-800 dark:bg-blue-800 dark:hover:bg-blue-700 dark:text-blue-100',
    indigo: 'bg-indigo-200 hover:bg-indigo-300 text-indigo-800 dark:bg-indigo-800 dark:hover:bg-indigo-700 dark:text-indigo-100',
    purple: 'bg-purple-200 hover:bg-purple-300 text-purple-800 dark:bg-purple-800 dark:hover:bg-purple-700 dark:text-purple-100',
    pink: 'bg-pink-200 hover:bg-pink-300 text-pink-800 dark:bg-pink-800 dark:hover:bg-pink-700 dark:text-pink-100',
  };

  if (color && colorMap[color]) return colorMap[color];

  const lowerType = (type || '').toLowerCase();
  if (lowerType.startsWith('chorus')) return colorMap.red;
  if (lowerType.startsWith('verse')) return colorMap.blue;
  if (lowerType.startsWith('bridge')) return colorMap.green;
  if (lowerType.startsWith('intro') || lowerType.startsWith('outro')) return colorMap.yellow;
  if (lowerType.includes('solo') || lowerType.includes('instrumental')) return colorMap.purple;
  
  return 'bg-cyan-200 hover:bg-cyan-300 text-cyan-800 dark:bg-cyan-800 dark:hover:bg-cyan-700 dark:text-cyan-100';
};

const generateUniqueId = () => `section-${Date.now()}-${Math.random()}`;

const EditToolbar: React.FC<{ song: FormattedSong; setSong: React.Dispatch<React.SetStateAction<FormattedSong | null>> }> = ({ song, setSong }) => {
  const [customSection, setCustomSection] = useState('');
  const predefinedSections = ['Verse', 'Chorus', 'Bridge', 'Intro', 'Outro', 'Guitar Solo', 'Instrumental'];

  const existingSectionsForRepeat = useMemo(() => {
    const sections = song.sections.map(s => s.type);
    return [...new Set(sections.filter(type => !(type || '').toLowerCase().startsWith('repeat')))];
  }, [song.sections]);

  const handleAddSection = (type: string) => {
    if (!type.trim()) return;
    setSong(currentSong => {
      if (!currentSong) return null;
      const newName = findNextSectionName(type, currentSong.sections);
      const newSection: SongSection = {
        id: generateUniqueId(),
        type: newName,
        lines: [{ chords: '', lyrics: '' }]
      };
      return { ...currentSong, sections: [...currentSong.sections, newSection] };
    });
  };
  
  const handleAddCustomSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (customSection.trim()) {
      handleAddSection(customSection.trim());
      setCustomSection('');
    }
  };

  const handleRepeatSection = (type: string) => {
    setSong(currentSong => {
      if (!currentSong) return null;
      const newSection: SongSection = {
        id: generateUniqueId(),
        type: `Repeat ${type}`,
        lines: []
      };
      return { ...currentSong, sections: [...currentSong.sections, newSection] };
    });
  };

  return (
    <div className="no-print mt-6 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
      <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold uppercase mb-3 px-1 tracking-wider">Edit Sections</p>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-gray-800 dark:text-gray-200 font-medium mb-2 text-xs uppercase tracking-wider">Add New Section</h4>
          <div className="flex flex-wrap gap-2 mb-3">
            {predefinedSections.map(section => (
              <button key={section} onClick={() => handleAddSection(section)} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-200 text-sm font-semibold py-1 px-3 rounded-full transition-colors duration-200">
                + {section}
              </button>
            ))}
          </div>
          <form onSubmit={handleAddCustomSection} className="flex gap-2">
            <input
              type="text"
              value={customSection}
              onChange={(e) => setCustomSection(e.target.value)}
              placeholder="Or type a custom name (e.g., Interlude)"
              className="flex-grow bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 text-sm px-3 py-1.5 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder-gray-500 dark:placeholder-gray-400 transition"
            />
            <button
              type="submit"
              className="bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-700 dark:hover:bg-cyan-600 text-white text-sm font-semibold py-1 px-4 rounded-md transition-colors duration-200 disabled:bg-gray-400 dark:disabled:bg-gray-500 disabled:cursor-not-allowed"
              disabled={!customSection.trim()}
            >
              Add
            </button>
          </form>
        </div>
        {existingSectionsForRepeat.length > 0 && (
          <div>
            <h4 className="text-gray-800 dark:text-gray-200 font-medium mb-2 text-xs uppercase tracking-wider">Repeat Existing Section</h4>
            <div className="flex flex-wrap gap-2">
              {existingSectionsForRepeat.map(section => (
                <button key={`repeat-${section}`} onClick={() => handleRepeatSection(section)} className={`text-sm font-semibold py-1 px-3 rounded-full transition-colors duration-200 ${getRepeatButtonStyles(section, song.sections)}`}>
                  Repeat: {section}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


const OutputPanel: React.FC<OutputPanelProps> = ({ song, setSong, isLoading, fontTheme, setFontTheme, columnCount, setColumnCount, transposeOffset, setTransposeOffset, fontSize, setFontSize, orientation, setOrientation, songKey, isDetectingKey, onDetectKey, isSimplifying, isSimplified, onSimplify, onRevert, isVerifying, onVerify }) => {
  const [activePopover, setActivePopover] = useState<PopoverState & { sectionId: string; lineIndex: number } | null>(null);
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);
  const [showChordDiagrams, setShowChordDiagrams] = useState<boolean>(true);
  const [isSuggestingStrumming, setIsSuggestingStrumming] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const pageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const displaySong = useMemo(() => {
    if (!song) return null;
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
    if (!displaySong) return [];
    const chords = displaySong.sections
        .flatMap(section => section.lines)
        .flatMap(line => line.chords.split(/\s+/))
        .filter(chord => chord.trim() !== '');
    return [...new Set(chords)];
  }, [displaySong]);

  const handleLineChange = (editedLine: SongLine, sectionId: string, lineIndex: number) => {
    setSong(currentSong => {
      if (!currentSong) return null;
      const baseLine = {
        ...editedLine,
        chords: transposeChordLine(editedLine.chords, -transposeOffset),
      };
      const newSections = currentSong.sections.map(section => {
          if (section.id === sectionId) {
              const newLines = [...section.lines];
              newLines[lineIndex] = baseLine;
              return { ...section, lines: newLines };
          }
          return section;
      });
      return { ...currentSong, sections: newSections };
    });
  };
  
  const handleChordSelect = (newTransposedChord: string) => {
    if (!activePopover) return;
    const { sectionId, lineIndex, rangeInfo } = activePopover;
    const baseChord = transposeChord(newTransposedChord, -transposeOffset);

    setSong(currentSong => {
        if (!currentSong) return null;
        const newSections = currentSong.sections.map(section => {
            if (section.id === sectionId) {
                const originalLine = section.lines[lineIndex];
                const originalChords = originalLine.chords;
                const newOriginalChords = originalChords.substring(0, rangeInfo.start) + baseChord + originalChords.substring(rangeInfo.end);
                const newLines = [...section.lines];
                newLines[lineIndex] = { ...originalLine, chords: newOriginalChords };
                return { ...section, lines: newLines };
            }
            return section;
        });
        return { ...currentSong, sections: newSections };
    });
    setActivePopover(null);
  };

  const handleDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggedSectionId(sectionId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnter = (e: React.DragEvent, sectionId: string) => {
    setDragOverSectionId(sectionId);
  };
  
  const handleDragEnd = () => {
    setDraggedSectionId(null);
    setDragOverSectionId(null);
  };
  
  const handleDrop = () => {
    if (!draggedSectionId || !dragOverSectionId || draggedSectionId === dragOverSectionId) {
      handleDragEnd();
      return;
    }
    setSong(currentSong => {
      if (!currentSong) return null;
      const draggedIndex = currentSong.sections.findIndex(s => s.id === draggedSectionId);
      const dragOverIndex = currentSong.sections.findIndex(s => s.id === dragOverSectionId);
      
      const newSections = [...currentSong.sections];
      const [removed] = newSections.splice(draggedIndex, 1);
      newSections.splice(dragOverIndex, 0, removed);
      return { ...currentSong, sections: newSections };
    });
    handleDragEnd();
  };

  const handleUpdateSection = (sectionId: string, updates: Partial<SongSection>) => {
    setSong(currentSong => {
        if (!currentSong) return null;

        const sectionIndex = currentSong.sections.findIndex(s => s.id === sectionId);
        if (sectionIndex === -1) return currentSong;

        const oldType = currentSong.sections[sectionIndex].type;
        const newType = updates.type;

        // Start by updating the target section immutably
        let updatedSections = currentSong.sections.map((section, index) => {
            if (index === sectionIndex) {
                return { ...section, ...updates };
            }
            return section;
        });

        // If the type changed, update all 'Repeat' sections immutably as well
        if (newType && oldType !== newType) {
            updatedSections = updatedSections.map(section => {
                if (section.type === `Repeat ${oldType}`) {
                    return { ...section, type: `Repeat ${newType}` };
                }
                return section;
            });
        }

        return { ...currentSong, sections: updatedSections };
    });
};


  const handleDuplicateSection = (sectionId: string) => {
    setSong(currentSong => {
      if (!currentSong) return null;
      const sectionIndex = currentSong.sections.findIndex(s => s.id === sectionId);
      if (sectionIndex === -1) return currentSong;

      const sectionToDuplicate = currentSong.sections[sectionIndex];

      const newSection: SongSection = {
        ...JSON.parse(JSON.stringify(sectionToDuplicate)),
        id: generateUniqueId(),
      };
      
      newSection.type = findNextSectionName(sectionToDuplicate.type, currentSong.sections);
      
      const newSections = [...currentSong.sections];
      newSections.splice(sectionIndex + 1, 0, newSection);
      
      return { ...currentSong, sections: newSections };
    });
  };

  const handleDeleteSection = (sectionIdToDelete: string) => {
    if (window.confirm('Are you sure you want to delete this section? Any "Repeat" sections that reference it will also be removed.')) {
      setSong(currentSong => {
        if (!currentSong) return null;
  
        const sectionToDelete = currentSong.sections.find(s => s.id === sectionIdToDelete);
        const typeToDelete = sectionToDelete ? sectionToDelete.type : null;
  
        const newSections = currentSong.sections.filter(section => {
          if (section.id === sectionIdToDelete) {
            return false;
          }
          if (typeToDelete && section.type === `Repeat ${typeToDelete}`) {
            return false;
          }
          return true;
        });
  
        return {
          ...currentSong,
          sections: newSections,
        };
      });
    }
  };
  
  const handleDetectKeyClick = () => {
    if (!song) return;

    const allChords = song.sections
      .flatMap(section => section.lines)
      .flatMap(line => line.chords.split(/\s+/))
      .filter(chord => chord.trim() !== '');

    const uniqueChords = [...new Set(allChords)];
    onDetectKey(uniqueChords);
  };

  const handleSuggestStrumming = async () => {
    if (!song) return;
    setIsSuggestingStrumming(true);
    try {
        const patterns = await suggestStrummingPatterns(song);
        setSong(currentSong => {
            if (!currentSong) return null;
            const newSections = currentSong.sections.map(section => {
                const baseType = section.type.replace(/\s*\d+\s*$/, '').trim();
                const pattern = patterns[section.type] || patterns[baseType];
                if (pattern) {
                    return { ...section, strummingPattern: pattern };
                }
                return section;
            });
            return { ...currentSong, sections: newSections };
        });
    } catch (e) {
        console.error("Failed to suggest strumming patterns", e);
    } finally {
        setIsSuggestingStrumming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter') {
          e.preventDefault();
          (e.target as HTMLElement).blur();
      }
  };

  const handleTitleBlur = (e: React.FocusEvent<HTMLHeadingElement>) => {
      const newTitle = e.target.textContent?.trim();
      if (song && newTitle && newTitle !== song.title) {
          setSong(currentSong => currentSong ? { ...currentSong, title: newTitle } : null);
      } else if (song) {
          e.target.textContent = song.title;
      }
  };

  const handleArtistBlur = (e: React.FocusEvent<HTMLHeadingElement>) => {
      const newArtist = e.target.textContent?.trim();
      if (song && newArtist && newArtist !== song.artist) {
          setSong(currentSong => currentSong ? { ...currentSong, artist: newArtist } : null);
      } else if (song) {
          e.target.textContent = song.artist;
      }
  };

  const handleExportDocx = async () => {
    if (!displaySong) return;
    setIsExporting(true);
    try {
        let chordImages: { [key: string]: { base64: string; width: number; height: number } } = {};

        if (showChordDiagrams && uniqueTransposedChords.length > 0) {
            const tempContainer = document.createElement('div');
            tempContainer.style.position = 'absolute';
            tempContainer.style.left = '-9999px';
            tempContainer.style.opacity = '0';
            document.body.appendChild(tempContainer);

            const chordDiagramsRoot = createRoot(tempContainer);
            const diagramsToRender = uniqueTransposedChords.map(chord => {
                const fingering = getChordFingering(chord);
                return fingering ? <ChordDiagram key={chord} chordName={chord} fingering={fingering} size="small" /> : null;
            }).filter(Boolean);

            chordDiagramsRoot.render(<div style={{ display: 'flex', gap: '8px' }}>{diagramsToRender}</div>);

            await new Promise(resolve => setTimeout(resolve, 200));

            const svgElements = tempContainer.querySelectorAll('svg');
            for (const svgElement of Array.from(svgElements)) {
                const titleElement = svgElement.querySelector('text');
                if (titleElement && titleElement.textContent) {
                    const chordName = titleElement.textContent;
                    const { base64, width, height } = await svgStringToPngBase64(svgElement.outerHTML, 60, 75);
                    chordImages[chordName] = { base64, width, height };
                }
            }

            chordDiagramsRoot.unmount();
            document.body.removeChild(tempContainer);
        }

        await exportToDocx({
            song: displaySong,
            settings: {
                fontSize,
                columnCount,
                showChordDiagrams,
                showStrumming: true, // Assume true for direct export
                showKey: !!songKey, // Assume true if key exists
                useColors: true, // Assume true for direct export
                songKey: songKey,
                orientation,
                fontTheme,
            },
            chordImages
        });

    } catch (error) {
        console.error("Failed to export DOCX:", error);
    } finally {
        setIsExporting(false);
    }
};

  const currentTheme = fontThemes[fontTheme];

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
          <LoaderIcon className="w-12 h-12 animate-spin text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
          <p className="mt-4 text-lg">AI is working its magic...</p>
        </div>
      );
    }

    if (!displaySong) {
      return (
        <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500">
          <p className="text-lg">Your formatted song sheet will appear here.</p>
        </div>
      );
    }
    
    const columnClasses: { [key: number]: string } = {
      1: 'columns-1',
      2: 'columns-1 md:columns-2',
      3: 'columns-1 md:columns-3',
    };
    
    const orientationClasses = orientation === 'landscape'
      ? 'aspect-[11/8.5] max-w-6xl'
      : 'aspect-[8.5/11] max-w-4xl';


    return (
      <>
        <PrintStyles orientation={orientation} />
        <div className="no-print flex flex-wrap items-center justify-end gap-x-4 gap-y-2 mb-4">
            <div className="flex items-center gap-2 mr-auto flex-wrap">
                <button
                    onClick={handleDetectKeyClick}
                    disabled={isDetectingKey}
                    className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-3 rounded-md transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                    {isDetectingKey && <LoaderIcon className="w-4 h-4 animate-spin flex-shrink-0" />}
                    {isDetectingKey ? 'Detecting...' : 'Detect Key'}
                </button>
                 {isSimplified ? (
                    <button onClick={onRevert} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-3 rounded-md transition-colors duration-200 flex items-center gap-2 text-sm">
                        <UndoIcon className="w-4 h-4 flex-shrink-0" />
                        Revert Chords
                    </button>
                ) : (
                    <button onClick={onSimplify} disabled={isSimplifying} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-3 rounded-md transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                        {isSimplifying ? <LoaderIcon className="w-4 h-4 animate-spin flex-shrink-0" /> : <SimplifyIcon className="w-4 h-4 flex-shrink-0" />}
                        {isSimplifying ? 'Simplifying...' : 'Simplify Chords'}
                    </button>
                )}
                <button onClick={handleSuggestStrumming} disabled={isSuggestingStrumming} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-3 rounded-md transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                    {isSuggestingStrumming ? <LoaderIcon className="w-4 h-4 animate-spin flex-shrink-0" /> : <StrummingIcon className="w-4 h-4 flex-shrink-0" />}
                    {isSuggestingStrumming ? 'Thinking...' : 'Suggest Strumming'}
                </button>
                <button onClick={onVerify} disabled={isVerifying} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-3 rounded-md transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                    {isVerifying ? <LoaderIcon className="w-4 h-4 animate-spin flex-shrink-0" /> : <AccuracyIcon className="w-4 h-4 flex-shrink-0" />}
                    {isVerifying ? 'Verifying...' : 'Check Accuracy'}
                </button>
            </div>

            <div className="flex items-center gap-2 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
            <button onClick={() => setTransposeOffset(v => (v as number) - 1)} className="p-1.5 rounded text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-900 dark:hover:text-white" aria-label="Transpose down" title="Transpose down"><MinusIcon className="w-5 h-5 flex-shrink-0" /></button>
            <span className="font-mono font-bold text-gray-900 dark:text-white w-8 text-center" title={`Transposed ${transposeOffset > 0 ? '+' : ''}${transposeOffset} semitones`}>{transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}</span>
            <button onClick={() => setTransposeOffset(v => (v as number) + 1)} className="p-1.5 rounded text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-900 dark:hover:text-white" aria-label="Transpose up" title="Transpose up"><PlusIcon className="w-5 h-5 flex-shrink-0" /></button>
            </div>
            <div className="flex items-center gap-2 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
                <button onClick={() => setFontSize(prev => Math.max(0.5, (prev as number) - 0.05))} className="p-1.5 rounded text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-900 dark:hover:text-white" aria-label="Decrease font size" title="Decrease font size"><MinusIcon className="w-5 h-5 flex-shrink-0" /></button>
                <span className="font-mono font-bold text-gray-900 dark:text-white w-12 text-center" title="Current font size">{Math.round(fontSize * 100)}%</span>
                <button onClick={() => setFontSize(prev => Math.min(2.0, (prev as number) + 0.05))} className="p-1.5 rounded text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-900 dark:hover:text-white" aria-label="Increase font size" title="Increase font size"><PlusIcon className="w-5 h-5 flex-shrink-0" /></button>
            </div>
            <select
              value={fontTheme}
              onChange={(e) => setFontTheme(e.target.value)}
              className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white font-semibold py-2 px-2 rounded-md transition-colors duration-200 focus:ring-cyan-500 focus:outline-none text-sm"
              aria-label="Change font theme"
            >
              {Object.entries(fontThemes).map(([key, theme]) => (
                <option key={key} value={key}>{theme.name}</option>
              ))}
            </select>
            <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
                <button onClick={() => setColumnCount(1)} className={`p-1.5 rounded ${columnCount === 1 ? 'bg-white dark:bg-gray-800 text-cyan-600 dark:text-cyan-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'} `} title="Single Column"><SingleColumnIcon className="w-5 h-5 flex-shrink-0" /></button>
                <button onClick={() => setColumnCount(2)} className={`p-1.5 rounded ${columnCount === 2 ? 'bg-white dark:bg-gray-800 text-cyan-600 dark:text-cyan-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'} `} title="Two Columns"><TwoColumnIcon className="w-5 h-5 flex-shrink-0" /></button>
                <button onClick={() => setColumnCount(3)} className={`p-1.5 rounded ${columnCount === 3 ? 'bg-white dark:bg-gray-800 text-cyan-600 dark:text-cyan-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'} `} title="Three Columns"><ThreeColumnIcon className="w-5 h-5 flex-shrink-0" /></button>
            </div>
             <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700 rounded-md p-1">
                <button onClick={() => setOrientation('portrait')} className={`p-1.5 rounded ${orientation === 'portrait' ? 'bg-white dark:bg-gray-800 text-cyan-600 dark:text-cyan-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'} `} title="Portrait Orientation"><PortraitIcon className="w-5 h-5 flex-shrink-0" /></button>
                <button onClick={() => setOrientation('landscape')} className={`p-1.5 rounded ${orientation === 'landscape' ? 'bg-white dark:bg-gray-800 text-cyan-600 dark:text-cyan-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'} `} title="Landscape Orientation"><LandscapeIcon className="w-5 h-5 flex-shrink-0" /></button>
            </div>
            <button
              onClick={() => setShowChordDiagrams(!showChordDiagrams)}
              className={`p-1.5 rounded flex items-center gap-2 font-semibold text-sm py-2 px-3 transition-colors duration-200 ${showChordDiagrams ? 'bg-cyan-600 text-white' : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white'}`}
              title="Show/Hide Chord Diagrams"
            >
              <ChordChartIcon className="w-5 h-5 flex-shrink-0" />
              Chords
            </button>
            <button
                onClick={handleExportDocx}
                disabled={isExporting}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 flex items-center gap-2 transform hover:scale-105 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed"
            >
                {isExporting ? <LoaderIcon className="w-5 h-5 animate-spin flex-shrink-0" /> : <FileExportIcon className="w-5 h-5 flex-shrink-0" />}
                {isExporting ? 'Exporting...' : 'Export .docx'}
            </button>
        </div>

        <div id="print-area" ref={pageRef} className={`w-full mx-auto bg-white dark:bg-gray-800 shadow-lg p-8 sm:p-12 transition-all duration-300 ${orientationClasses}`}>
          <div id="print-area-content" ref={contentRef} style={{ fontSize: `${fontSize}rem` }}>
            <div className="flex justify-between items-start gap-8 mb-8">
                <div>
                    <h1 
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={handleTitleBlur}
                        onKeyDown={handleKeyDown}
                        className={`${currentTheme.title} text-4xl font-bold text-gray-900 dark:text-white mb-1 break-words outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-gray-100 dark:focus:bg-gray-900/50 rounded-sm px-1 -mx-1`}
                    >
                        {displaySong.title}
                    </h1>
                    <h2
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={handleArtistBlur}
                        onKeyDown={handleKeyDown}
                        className={`${currentTheme.artist} text-xl text-gray-600 dark:text-gray-400 outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-gray-100 dark:focus:bg-gray-900/50 rounded-sm px-1 -mx-1`}
                    >
                        {displaySong.artist}
                    </h2>
                    {songKey && (
                        <p className={`${currentTheme.artist} text-lg text-gray-700 dark:text-gray-300 mt-4 song-key-display`}>
                            <span className="font-semibold">Key:</span> {songKey}
                        </p>
                    )}
                </div>
                
                {showChordDiagrams && uniqueTransposedChords.length > 0 && (
                <div className="no-print flex-shrink-0 chord-diagrams-wrapper max-w-sm">
                    <div className="flex flex-wrap gap-x-2 gap-y-3 justify-end">
                    {uniqueTransposedChords.map(chord => {
                        const fingering = getChordFingering(chord);
                        return fingering ? <ChordDiagram key={chord} chordName={chord} fingering={fingering} size="small" /> : null;
                    })}
                    </div>
                </div>
                )}
            </div>
            
            {showChordDiagrams && uniqueTransposedChords.length > 0 && (
              <div className="hidden print:block mb-8 p-4 bg-gray-100 rounded-lg chord-diagrams-wrapper break-inside-avoid">
                <h3 className="text-sm font-bold text-gray-600 mb-3">Chord Diagrams</h3>
                <div className="flex flex-wrap gap-2">
                  {uniqueTransposedChords.map(chord => {
                    const fingering = getChordFingering(chord);
                    return fingering ? <ChordDiagram key={chord} chordName={chord} fingering={fingering} size="small" /> : null;
                  })}
                </div>
              </div>
            )}

            <div id="print-area-sections" className={`space-y-0 ${columnClasses[columnCount]}`} onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}>
              {displaySong.sections.map((section, index) => {
                const isInstrumental = (section.type || '').toLowerCase().includes('solo') || (section.type || '').toLowerCase().includes('instrumental');
                const isRepeat = (section.type || '').toLowerCase().startsWith('repeat');
                const styles = getSectionStyles(section, displaySong.sections);
                return (
                  <div
                    key={section.id}
                    className={`p-2 rounded-lg border break-inside-avoid ${styles.containerClasses}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, section.id)}
                    onDragEnter={(e) => handleDragEnter(e, section.id)}
                    onDragEnd={handleDragEnd}
                    style={{ opacity: draggedSectionId === section.id ? 0.5 : 1 }}
                  >
                    <SectionHeader 
                      section={section} 
                      theme={{section: currentTheme.section}} 
                      styles={styles}
                      onUpdate={(updates) => handleUpdateSection(section.id, updates)}
                      onDuplicate={() => handleDuplicateSection(section.id)}
                      onDelete={() => handleDeleteSection(section.id)}
                      isRepeat={isRepeat}
                    />
                    
                    {!isRepeat && (
                      <div className="space-y-1">
                        {section.lines.map((line, lineIndex) => (
                          <EditableLine
                            key={lineIndex}
                            line={line}
                            previousLine={lineIndex > 0 ? section.lines[lineIndex - 1] : undefined}
                            theme={{
                              chords: currentTheme.chords,
                              lyrics: currentTheme.lyrics,
                              chordColor: styles.chordClasses
                            }}
                            onLineChange={(editedLine) => handleLineChange(editedLine, section.id, lineIndex)}
                            onChordClick={(state) => setActivePopover({ ...state, sectionId: section.id, lineIndex })}
                            isInstrumentalSection={isInstrumental}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {song && <EditToolbar song={song} setSong={setSong} />}
        {activePopover && (
          <ChordEditor
            chord={activePopover.chord}
            position={activePopover.position}
            variations={generateChordVariations(activePopover.chord)}
            onSelect={handleChordSelect}
            onClose={() => setActivePopover(null)}
          />
        )}
      </>
    );
  };

  return (
    <div className={`transition-all duration-300 ${!song && !isLoading ? 'opacity-50' : ''}`}>
      {renderContent()}
    </div>
  );
};

export default OutputPanel;
