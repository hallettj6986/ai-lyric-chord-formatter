import { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, SectionType, PageOrientation, convertInchesToTwip, AlignmentType, ShadingType, Table, TableCell, TableRow, WidthType, TableLayoutType, LineRuleType } from 'docx';
import saveAs from 'file-saver';
import type { FormattedSong } from '../types';
import { getSectionStyles } from '../components/OutputPanel';

// Type definitions for what the service needs
interface ExportSettings {
  fontSize: number;
  columnCount: number;
  showChordDiagrams: boolean;
  showStrumming: boolean;
  showKey: boolean;
  useColors: boolean;
  songKey: string | null;
  orientation: 'portrait' | 'landscape';
  fontTheme: string;
}

interface ChordImage {
  base64: string;
  width: number;
  height: number;
}

interface ExportData {
  song: FormattedSong;
  settings: ExportSettings;
  chordImages: { [key: string]: ChordImage };
}

const colorHexMap: { [key: string]: string } = {
  red: '#dc2626',
  orange: '#ea580c',
  yellow: '#ca8a04',
  green: '#16a34a',
  teal: '#0d9488',
  blue: '#2563eb',
  indigo: '#4f46e5',
  purple: '#9333ea',
  pink: '#db2777',
  default: '#0891b2', // cyan-600
};

// Added a map for the light background shades used in section boxes.
const colorShadeHexMap: { [key: string]: string } = {
  red: '#fef2f2',
  orange: '#fff7ed',
  yellow: '#fefce8',
  green: '#f0fdf4',
  teal: '#f0fdfa',
  blue: '#eff6ff',
  indigo: '#eef2ff',
  purple: '#faf5ff',
  pink: '#fdf2f8',
  default: '#f3f4f6', // Corresponds to gray-100
  gray: '#f3f4f6', // Explicitly add gray for the default case
};


// The font theme for the DOCX export is fixed to Arial for all text elements.
const docxExportFonts = {
  title: 'Arial',
  artist: 'Arial',
  section: 'Arial',
  chords: 'Arial',
  lyrics: 'Arial',
};

// Helper to convert base64 string to Uint8Array for docx
function base64ToUint8Array(base64: string) {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

export async function exportToDocx({ song, settings, chordImages }: ExportData): Promise<void> {
    const { fontSize, columnCount, showChordDiagrams, showStrumming, showKey, useColors, songKey, fontTheme, orientation } = settings;
    // Base font size is 11pt (22 half-points), adjusted by the UI slider.
    const baseFontSize = fontSize * 22;
    const currentTheme = docxExportFonts; // Use the fixed Arial theme, ignoring fontTheme from settings

    // Options for main headings, allowing flexible line spacing for large fonts.
    const headingParagraphOptions = {
        spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
        contextualSpacing: false,
        dontUseHtmlParagraphAutoSpacing: true,
    };

    // Stricter options for content within sections to enforce exact single line spacing.
    const sectionContentParagraphOptions = {
        spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.EXACT },
        contextualSpacing: false,
        dontUseHtmlParagraphAutoSpacing: true,
    };


    // Calculate available width for content based on orientation and columns
    const pageWidth = orientation === 'landscape' ? 11 : 8.5;
    const margin = 0.5; // in inches
    const usableWidthInches = pageWidth - (margin * 2);
    const usableWidthTwips = convertInchesToTwip(usableWidthInches);
    const columnSpacingTwips = 720; // Corresponds to 0.5 inch space between columns
    const singleColumnWidthTwips = (usableWidthTwips - (columnSpacingTwips * (columnCount - 1))) / columnCount;

    const docChildren: (Paragraph | Table)[] = [];

    docChildren.push(
        new Paragraph({
            children: [new TextRun({ text: song.title, bold: true, size: baseFontSize * 2, font: currentTheme.title })],
            heading: HeadingLevel.HEADING_1,
            ...headingParagraphOptions,
        }),
        new Paragraph({
            children: [new TextRun({ text: song.artist, size: baseFontSize * 1.25, font: currentTheme.artist })],
            heading: HeadingLevel.HEADING_2,
            ...headingParagraphOptions,
        })
    );
    
    if (showKey && songKey) {
        docChildren.push(new Paragraph({
            children: [
                new TextRun({ text: 'Key: ', bold: true, size: baseFontSize, font: currentTheme.artist }),
                new TextRun({ text: songKey, size: baseFontSize, font: currentTheme.artist }),
            ],
            ...headingParagraphOptions,
        }));
    }

    if (showChordDiagrams && Object.keys(chordImages).length > 0) {
        const imageRuns = Object.values(chordImages).map(img => {
            return new ImageRun({
                type: "png",
                data: base64ToUint8Array(img.base64),
                transformation: {
                    width: img.width,
                    height: img.height,
                },
            });
        });
        
        docChildren.push(new Paragraph({
            children: [
                new TextRun({ text: 'Chord Diagrams', bold: true, size: baseFontSize * 0.8, color: '808080' }),
            ],
            ...headingParagraphOptions,
        }));
        
        const imagesParagraph = new Paragraph({
             children: imageRuns.flatMap(imgRun => [imgRun, new TextRun("  ")]),
             ...headingParagraphOptions,
             alignment: AlignmentType.LEFT,
        });

        docChildren.push(imagesParagraph);
    }

    song.sections.forEach(section => {
        const isRepeat = section.type.toLowerCase().startsWith('repeat');
        const styles = getSectionStyles(section, song.sections, useColors);
        const headerColorName = styles.headerClasses.match(/text-([a-z]+)-/)?.[1] || 'default';
        const chordColorName = styles.chordClasses.match(/text-([a-z]+)-/)?.[1] || 'default';
        const containerColorName = styles.containerClasses.match(/bg-([a-z]+)-/)?.[1] || 'default';
        
        const headerColor = colorHexMap[headerColorName]?.replace('#', '') || '0891b2';
        const chordColor = colorHexMap[chordColorName]?.replace('#', '') || '0891b2';
        const shadingFillColor = (colorShadeHexMap[containerColorName] || colorShadeHexMap.default).replace('#', '');
        
        const sectionParagraphs: Paragraph[] = [];

        sectionParagraphs.push(new Paragraph({
            children: [
                new TextRun({
                    text: section.type,
                    bold: !isRepeat,
                    italics: isRepeat,
                    size: baseFontSize * 1.1,
                    font: currentTheme.section,
                    color: useColors ? headerColor : '000000',
                }),
            ],
            ...(!isRepeat && {
                border: {
                    bottom: {
                        color: useColors ? headerColor : "auto",
                        space: 1,
                        style: "single",
                        size: 6,
                    },
                },
            }),
            ...sectionContentParagraphOptions,
        }));

        if (showStrumming && section.strummingPattern && !isRepeat) {
            sectionParagraphs.push(new Paragraph({
                children: [
                    new TextRun({ text: 'Strum: ', size: baseFontSize * 0.8, color: '808080', bold: true, font: currentTheme.section }),
                    new TextRun({ text: section.strummingPattern, size: baseFontSize * 0.9, font: currentTheme.lyrics }),
                ],
                ...sectionContentParagraphOptions,
            }));
        }

        if (!isRepeat) {
            section.lines.forEach(line => {
                const paragraphChildren: TextRun[] = [];
                const isMeasureBarLine = (line.lyrics || '').trim().startsWith('|');

                if (line.chords) {
                    paragraphChildren.push(new TextRun({
                        text: line.chords,
                        bold: true,
                        size: baseFontSize * 0.9,
                        font: currentTheme.chords,
                        color: useColors ? chordColor : '000000'
                    }));
                    paragraphChildren.push(new TextRun({ break: 1 }));
                }

                paragraphChildren.push(new TextRun({
                    text: line.lyrics || ' ',
                    size: baseFontSize,
                    font: isMeasureBarLine ? currentTheme.chords : currentTheme.lyrics,
                    ...(isMeasureBarLine && useColors && { color: chordColor }),
                }));
                
                sectionParagraphs.push(new Paragraph({
                    children: paragraphChildren,
                    ...sectionContentParagraphOptions,
                }));
            });
        }

        const sectionTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            columnWidths: [singleColumnWidthTwips], // Explicitly set column width
            rows: [
                new TableRow({
                    children: [
                        new TableCell({
                            // Width is now controlled by the table's columnWidths property
                            children: sectionParagraphs,
                            shading: useColors ? { type: ShadingType.CLEAR, fill: shadingFillColor } : undefined,
                            margins: { top: 0, bottom: 0, left: 100, right: 100 },
                            borders: { top: { style: "nil" }, bottom: { style: "nil" }, left: { style: "nil" }, right: { style: "nil" } }
                        }),
                    ],
                }),
            ],
        });
        
        docChildren.push(sectionTable);
    });

    const doc = new Document({
        sections: [{
            properties: {
                page: {
                    size: {
                        orientation: orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
                    },
                    margin: {
                        top: convertInchesToTwip(0.5),
                        right: convertInchesToTwip(0.5),
                        bottom: convertInchesToTwip(0.5),
                        left: convertInchesToTwip(0.5),
                    },
                },
                ...(columnCount > 1 && {
                    column: {
                        space: columnSpacingTwips,
                        count: columnCount,
                    },
                }),
            },
            children: docChildren,
        }],
    });

    const blob = await Packer.toBlob(doc);
    const safeTitle = song.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const safeArtist = song.artist.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    saveAs(blob, `${safeTitle}_${safeArtist}.docx`);
}