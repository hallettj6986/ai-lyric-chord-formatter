import React from 'react';
import type { ChordFingering } from '../utils/chordDiagrams';

interface ChordDiagramProps {
  chordName: string;
  fingering: ChordFingering;
  size?: 'normal' | 'small';
}

const ChordDiagram: React.FC<ChordDiagramProps> = ({ chordName, fingering, size = 'normal' }) => {
  const isSmall = size === 'small';
  const width = isSmall ? 60 : 80;
  const height = isSmall ? 75 : 100;
  const paddingTop = isSmall ? 20 : 25;
  const paddingLeft = isSmall ? 8 : 10;
  const fretCount = 4;
  const stringCount = 6;

  const diagramWidth = width - paddingLeft * 2;
  const diagramHeight = height - paddingTop - (isSmall ? 8 : 10);

  const stringSpacing = diagramWidth / (stringCount - 1);
  const fretSpacing = diagramHeight / fretCount;

  const titleFontSize = isSmall ? 12 : 14;
  const baseFretFontSize = isSmall ? 8 : 10;
  const statusTextFontSize = isSmall ? 8 : 10;
  const statusCircleRadius = isSmall ? 2.5 : 3;
  const fingerCircleRadius = isSmall ? 4 : 5;
  const barreStrokeWidth = isSmall ? 6 : 8;

  const { frets, baseFret = 1 } = fingering;

  return (
    <div className="text-center">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="bg-gray-200 dark:bg-gray-700/50 rounded-md">
        <text x={width / 2} y={isSmall ? 12 : 15} textAnchor="middle" className="fill-current text-gray-800 dark:text-white" fontSize={titleFontSize} fontWeight="bold">{chordName}</text>
        
        {/* Strings */}
        {Array.from({ length: stringCount }).map((_, i) => (
          <line key={`string-${i}`} x1={paddingLeft + i * stringSpacing} y1={paddingTop} x2={paddingLeft + i * stringSpacing} y2={paddingTop + diagramHeight} className="stroke-current text-gray-400 dark:text-gray-500" strokeWidth="1" />
        ))}

        {/* Frets */}
        {Array.from({ length: fretCount + 1 }).map((_, i) => (
          <line key={`fret-${i}`} x1={paddingLeft} y1={paddingTop + i * fretSpacing} x2={width - paddingLeft} y2={paddingTop + i * fretSpacing} className="stroke-current text-gray-400 dark:text-gray-500" strokeWidth={i === 0 && baseFret === 1 ? 3 : 1} />
        ))}
        
        {/* Base Fret Number */}
        {baseFret > 1 && (
           <text x={paddingLeft - (isSmall ? 6 : 7)} y={paddingTop + fretSpacing * 0.8} className="fill-current text-gray-500 dark:text-lightgray" fontSize={baseFretFontSize}>{baseFret}</text>
        )}

        {/* Muted/Open Strings */}
        {frets.map((fret, i) => {
          if (fret === 'x') {
            return <text key={`status-${i}`} x={paddingLeft + i * stringSpacing} y={paddingTop - (isSmall ? 3 : 4)} textAnchor="middle" className="fill-current text-gray-500" fontSize={statusTextFontSize}>x</text>;
          }
          if (fret === 0) {
            return <circle key={`status-${i}`} cx={paddingLeft + i * stringSpacing} cy={paddingTop - (isSmall ? 4 : 5)} r={statusCircleRadius} className="stroke-current text-gray-500" fill="none" strokeWidth="1" />;
          }
          return null;
        })}
        
        {/* Barre Chords */}
        {fingering.barres?.map((barre, i) => {
          const fretPosition = barre.fret - (baseFret - 1);
          if (fretPosition > 0 && fretPosition <= fretCount) {
            const startX = paddingLeft + barre.from * stringSpacing;
            const endX = paddingLeft + barre.to * stringSpacing;
            const y = paddingTop + (fretPosition * fretSpacing) - (fretSpacing / 2);
            return (
              <line 
                key={`barre-${i}`}
                x1={startX}
                y1={y}
                x2={endX}
                y2={y}
                className="stroke-current text-gray-800 dark:text-white"
                strokeWidth={barreStrokeWidth}
                strokeLinecap="round"
              />
            )
          }
          return null;
        })}

        {/* Finger Positions */}
        {frets.map((fret, i) => {
          if (typeof fret === 'number' && fret > 0) {
            const fretPosition = fret - (baseFret - 1);
            if (fretPosition > 0 && fretPosition <= fretCount) {
              return (
                <circle
                  key={`finger-${i}`}
                  cx={paddingLeft + i * stringSpacing}
                  cy={paddingTop + (fretPosition * fretSpacing) - (fretSpacing / 2)}
                  r={fingerCircleRadius}
                  className="fill-current text-gray-800 dark:text-white"
                />
              );
            }
          }
          return null;
        })}
      </svg>
    </div>
  );
};

export default ChordDiagram;