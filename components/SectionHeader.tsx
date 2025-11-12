
import React, { useState, useRef } from 'react';
import type { SongSection } from '../types';
import { DragHandleIcon, PaletteIcon, DuplicateIcon, TrashIcon } from './icons';
import { ColorPalette } from './ColorPalette';

interface SectionHeaderProps {
  section: SongSection;
  theme: { section: string };
  styles: { headerClasses: string };
  onUpdate: (updates: Partial<SongSection>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isRepeat: boolean;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ section, theme, styles, onUpdate, onDuplicate, onDelete, isRepeat }) => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const paletteTriggerRef = useRef<HTMLButtonElement>(null);

  const handleTitleBlur = (e: React.FocusEvent<HTMLHeadingElement>) => {
    const newTitle = e.target.textContent?.trim();
    if (newTitle && newTitle !== section.type) {
      onUpdate({ type: newTitle });
    } else {
      // If user clears the text, revert to original
      e.target.textContent = section.type;
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLHeadingElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    }
  };

  const handleColorSelect = (color: string) => {
    onUpdate({ color });
  };
  
  const handleStrummingBlur = (e: React.FocusEvent<HTMLParagraphElement>) => {
      const newPattern = e.target.textContent ?? '';
      if(newPattern !== section.strummingPattern) {
          onUpdate({ strummingPattern: newPattern });
      }
  };

  const headerBaseClasses = "group flex items-center group-hover:bg-black/5 dark:group-hover:bg-gray-900/20 rounded-md -ml-3 pl-2 transition-colors";
  const headerContentClasses = `${theme.section} ${isRepeat ? 'font-semibold italic' : 'text-base font-bold'}`;

  return (
    <>
      <div className={`${isRepeat ? '' : `mb-1 ${styles.headerClasses}`}`}>
        <div className={headerBaseClasses}>
            <DragHandleIcon className="w-5 h-5 mr-3 text-gray-400 dark:text-gray-500 cursor-move shrink-0" />
            <h3
              contentEditable={!isRepeat}
              suppressContentEditableWarning
              onBlur={handleTitleBlur}
              onKeyDown={handleTitleKeyDown}
              className={`flex-grow outline-none focus:ring-1 focus:ring-cyan-400 rounded-sm px-1 ${headerContentClasses} ${isRepeat ? styles.headerClasses.split(' ').find(c=>c.startsWith('text-')) : ''}`}
            >
              {section.type}
            </h3>

            {!isRepeat && (
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={onDuplicate}
                  className="ml-2 flex-shrink-0 p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-800 dark:hover:text-white transition-colors"
                  aria-label="Duplicate section"
                  title="Duplicate section"
                >
                  <DuplicateIcon className="w-5 h-5 flex-shrink-0" />
                </button>
                <button 
                  ref={paletteTriggerRef}
                  onClick={() => setIsPaletteOpen(!isPaletteOpen)}
                  className="ml-1 flex-shrink-0 p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 hover:text-gray-800 dark:hover:text-white transition-colors"
                  aria-label="Change section color"
                  title="Change section color"
                >
                  <PaletteIcon className="w-5 h-5 flex-shrink-0" />
                </button>
                <button
                  onClick={onDelete}
                  className="ml-1 flex-shrink-0 p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-red-500/80 dark:hover:bg-red-600/80 hover:text-white dark:hover:text-white transition-colors"
                  aria-label="Delete section"
                  title="Delete section"
                >
                  <TrashIcon className="w-5 h-5 flex-shrink-0" />
                </button>
              </div>
            )}
        </div>
         {section.strummingPattern && !isRepeat && (
            <div className="pl-10 -mt-1 mb-1 flex items-center gap-2 strumming-pattern-display">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Strum:</span>
                <p
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={handleStrummingBlur}
                    onKeyDown={handleTitleKeyDown}
                    className="text-sm font-roboto-mono text-gray-600 dark:text-gray-300 outline-none focus:ring-1 focus:ring-cyan-400 rounded-sm px-1 flex-grow"
                    dangerouslySetInnerHTML={{ __html: section.strummingPattern }}
                />
            </div>
        )}
      </div>
      {isPaletteOpen && (
        <ColorPalette
          onSelectColor={handleColorSelect}
          onClose={() => setIsPaletteOpen(false)}
          triggerRef={paletteTriggerRef}
        />
      )}
    </>
  );
};
