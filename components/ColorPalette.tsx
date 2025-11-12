import React, { useEffect, useRef } from 'react';
import { colorThemes } from './OutputPanel';

interface ColorPaletteProps {
  onSelectColor: (color: string) => void;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement>;
}

const colorSwatchClasses: { [key: string]: string } = {
  red: 'bg-red-500 ring-red-300',
  orange: 'bg-orange-500 ring-orange-300',
  yellow: 'bg-yellow-500 ring-yellow-300',
  green: 'bg-green-500 ring-green-300',
  teal: 'bg-teal-500 ring-teal-300',
  blue: 'bg-blue-500 ring-blue-300',
  indigo: 'bg-indigo-500 ring-indigo-300',
  purple: 'bg-purple-500 ring-purple-300',
  pink: 'bg-pink-500 ring-pink-300',
  default: 'bg-gray-400 ring-gray-200',
};

export const ColorPalette: React.FC<ColorPaletteProps> = ({ onSelectColor, onClose, triggerRef }) => {
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const positionStyle: React.CSSProperties = {};
  if (triggerRef.current) {
    const rect = triggerRef.current.getBoundingClientRect();
    positionStyle.top = rect.bottom + window.scrollY + 8;
    positionStyle.left = rect.left + window.scrollX;
  }

  return (
    <div
      ref={paletteRef}
      className="absolute z-20 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-lg shadow-2xl border border-gray-200 dark:border-gray-600 p-3"
      style={positionStyle}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-5 gap-2">
        {Object.keys(colorThemes).map(colorKey => (
          <button
            key={colorKey}
            onClick={() => {
              onSelectColor(colorKey);
              onClose();
            }}
            className={`w-8 h-8 rounded-full transition-transform duration-150 transform hover:scale-110 focus:outline-none focus:ring-2 ${colorSwatchClasses[colorKey]}`}
            aria-label={`Select ${colorKey} color`}
          />
        ))}
      </div>
    </div>
  );
};