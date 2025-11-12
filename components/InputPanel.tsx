
import React, { useState } from 'react';
import { MusicNoteIcon, TrashIcon, LoaderIcon, SearchIcon } from './icons';

interface InputPanelProps {
  rawLyrics: string;
  setRawLyrics: (value: string) => void;
  title: string;
  setTitle: (value: string) => void;
  artist: string;
  setArtist: (value: string) => void;
  onFindAndFormat: () => void;
  onFormatManual: () => void;
  onClear: () => void;
  isLoading: boolean;
  error: string | null;
}

const InputPanel: React.FC<InputPanelProps> = ({
  rawLyrics,
  setRawLyrics,
  title,
  setTitle,
  artist,
  setArtist,
  onFindAndFormat,
  onFormatManual,
  onClear,
  isLoading,
  error,
}) => {
  const [activeTab, setActiveTab] = useState<'find' | 'manual'>('find');

  return (
    <div className="flex flex-col space-y-4 no-print">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
                onClick={() => setActiveTab('find')}
                className={`flex-1 py-3 text-center font-semibold transition-colors duration-200 rounded-tl-lg ${activeTab === 'find' ? 'bg-white text-cyan-600 dark:bg-gray-800 dark:text-cyan-400' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-700/50 dark:text-gray-400 dark:hover:bg-gray-700'}`}
            >
                Find Song Online
            </button>
            <button
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-3 text-center font-semibold transition-colors duration-200 rounded-tr-lg ${activeTab === 'manual' ? 'bg-white text-cyan-600 dark:bg-gray-800 dark:text-cyan-400' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-700/50 dark:text-gray-400 dark:hover:bg-gray-700'}`}
            >
                Paste Manually
            </button>
        </div>
        
        {/* Tab Content */}
        {activeTab === 'find' ? (
            <div className="p-4 space-y-4">
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Song Title (e.g., Yesterday)"
                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder-gray-500 dark:placeholder-gray-400 transition"
                    autoComplete="off"
                />
                <input
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    placeholder="Artist (e.g., The Beatles)"
                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder-gray-500 dark:placeholder-gray-400 transition"
                    autoComplete="off"
                />
            </div>
        ) : (
            <div className="flex flex-col">
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Song Title (optional, AI will guess if blank)"
                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 p-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder-gray-500 dark:placeholder-gray-400 border-b border-gray-200 dark:border-gray-600 transition"
                    autoComplete="off"
                />
                <textarea
                    value={rawLyrics}
                    onChange={(e) => setRawLyrics(e.target.value)}
                    placeholder="Paste your lyrics and chords here...&#10;&#10;Example:&#10;[Verse 1]&#10;G Em C D&#10;Yesterday, all my troubles seemed so far away"
                    className="w-full h-80 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 p-4 rounded-b-lg resize-y focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-sm"
                    spellCheck="false"
                />
            </div>
        )}
      </div>

      {error && <div className="text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/50 p-3 rounded-md text-center">{error}</div>}
      <div className="flex flex-col sm:flex-row gap-4">
        {activeTab === 'find' ? (
            <button
                onClick={onFindAndFormat}
                disabled={isLoading || !title.trim() || !artist.trim()}
                className="flex-1 flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-md transition-all duration-200 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
            >
                {isLoading ? (
                    <>
                        <LoaderIcon className="animate-spin w-5 h-5 flex-shrink-0" />
                        Finding...
                    </>
                ) : (
                    <>
                        <SearchIcon className="w-5 h-5 flex-shrink-0" />
                        Find & Format Song
                    </>
                )}
            </button>
        ) : (
            <button
                onClick={onFormatManual}
                disabled={isLoading || !rawLyrics.trim()}
                className="flex-1 flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-md transition-all duration-200 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
            >
                {isLoading ? (
                    <>
                        <LoaderIcon className="animate-spin w-5 h-5 flex-shrink-0" />
                        Formatting...
                    </>
                ) : (
                    <>
                        <MusicNoteIcon className="w-5 h-5 flex-shrink-0" />
                        Format Lyrics
                    </>
                )}
            </button>
        )}
        <button
          onClick={onClear}
          disabled={isLoading}
          className="w-full sm:w-auto bg-gray-600 hover:bg-gray-500 dark:bg-gray-700 dark:hover:bg-gray-600 text-white dark:text-gray-200 font-bold py-3 px-4 rounded-md transition-colors duration-200 disabled:bg-gray-400/80 dark:disabled:bg-gray-600/50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <TrashIcon className="w-5 h-5 flex-shrink-0" />
          Clear
        </button>
      </div>
    </div>
  );
};

export default InputPanel;
