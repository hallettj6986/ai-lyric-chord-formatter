import { GoogleGenAI, Type } from "@google/genai";
import type { FormattedSong, AccuracyReport, Source } from '../types';

// Determine API key from environment (works on Vercel and local)
const API_KEY =
  import.meta.env.VITE_GEMINI_API_KEY ||
  process.env.VITE_GEMINI_API_KEY ||
  process.env.GEMINI_API_KEY ||
  process.env.API_KEY;

if (!API_KEY) {
  throw new Error("Gemini API key not set. Please check your environment variables.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const songSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "The title of the song. If not found, guess based on lyrics.",
    },
    artist: {
      type: Type.STRING,
      description: "The artist of the song. If not found, leave as 'Unknown Artist'.",
    },
    sections: {
      type: Type.ARRAY,
      description: "An array of song sections like Verse, Chorus, etc.",
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description:
              "The name of the section, taken directly from headers in the source text (e.g., 'Verse 1', 'Guitar Solo'). If no header is present, infer it logically (e.g., 'Verse 1', 'Chorus').",
          },
          lines: {
            type: Type.ARRAY,
            description: "An array of lines, where each line has chords and lyrics.",
            items: {
              type: Type.OBJECT,
              properties: {
                chords: {
                  type: Type.STRING,
                  description:
                    "A single line of chords, space-aligned to the lyrics below. Can be empty.",
                },
                lyrics: {
                  type: Type.STRING,
                  description: "A single line of lyrics.",
                },
              },
              required: ["chords", "lyrics"],
            },
          },
        },
        required: ["type", "lines"],
      },
    },
  },
  required: ["title", "artist", "sections"],
};

export async function findSongLyrics(title: string, artist: string): Promise<FormattedSong> {
  const prompt = `
    Find the most accurate and popular chords and lyrics for the song "${title}" by "${artist}".
    After finding the song data, your primary and most important task is to format it into a single, valid JSON object.

    CRITICAL JSON STRUCTURE REQUIREMENTS:
    The JSON object must have a top-level property called "sections". This "sections" property must be an array.
    Each element in the "sections" array is an object representing a part of the song and MUST have a "type" property (e.g., "Verse 1", "Chorus", "Bridge") and a "lines" property (an array of chord/lyric pairs).

    KEY FORMATTING INSTRUCTIONS:
    1.  **Identify and Label Sections:** You MUST divide the song into logical sections. Use common headers found in the source text (like '[Verse 1]', '[Chorus]') as the value for the "type" property. If no explicit headers exist, you must logically infer them (e.g., identify repeating parts as "Chorus"). Do not put the entire song into a single section.
    2.  **Align Chords and Lyrics:** For each lyrical line, there must be a corresponding chord line. The 'chords' string MUST be perfectly space-aligned with the 'lyrics' string below it. Both strings must have the exact same length. Add spaces to the lyric line if needed to maintain alignment under long chords.
    3.  **Handle No-Chord Lines:** If a line has no chords, the 'chords' string must be an empty string ("").
    4.  **Instrumentals:** For instrumental sections, the 'lyrics' field can contain measure bars (e.g., "| / / / / |") with chords above.
    5.  **Title/Artist:** The song title and artist should only be in their top-level fields, not inside the sections.

    EXAMPLE of a single section object within the "sections" array:
    {
      "type": "Verse 1",
      "lines": [
        {
          "chords": "G        D",
          "lyrics": "Some lyrics here"
        },
        {
          "chords": "Em       C",
          "lyrics": "More lyrics here"
        }
      ]
    }

    IMPORTANT: Your entire response must be ONLY the raw JSON object. Do not include any other text, comments, or markdown formatting like \`\`\`json.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      // responseMimeType and responseSchema removed to comply with tool usage rules
    },
  });

  const jsonText = response.text.trim().replace(/```json\n?|\n?```/g, '');
  try {
    const songData = JSON.parse(jsonText);
    if (songData && songData.sections && Array.isArray(songData.sections)) {
      return songData as FormattedSong;
    } else {
      throw new Error("Parsed JSON does not match expected song structure.");
    }
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    console.error("Raw response text:", jsonText);
    throw new Error("The AI returned an invalid song format. Please try refining your search or entering the lyrics manually.");
  }
}

export async function formatSongLyrics(rawLyrics: string, titleHint: string): Promise<FormattedSong> {
  const prompt = `
    Analyze the following raw text which contains song lyrics and chords. Format it into the provided JSON schema.
    
    IMPORTANT FORMATTING RULES:
    1.  Structure the song into sections (e.g., 'Verse 1', 'Chorus', 'Bridge', 'Guitar Solo').
    2.  For each line of lyrics, place the corresponding chords on a separate line directly above it.
    3.  The 'chords' string must be a single line of text. Align chords perfectly with the lyrics below them by using spaces. The length of the 'chords' string should match the 'lyrics' string. If a chord is longer than the syllable it's over, add spaces to the lyric line to maintain alignment. If there are no chords for a line, the 'chords' string should be empty.
    4.  If a section is purely instrumental (like a solo), the 'lyrics' line can represent measure bars (e.g., '| / / / / |') and the 'chords' line should contain the chords for that measure.
    5.  Do not include the song title or artist within the formatted sections. The title and artist are handled separately in the JSON schema.
    6.  Identify the main sections clearly. If the source material uses headers like "[Verse 1]", use "Verse 1" as the section 'type'. If no headers are present, infer the structure logically.
    7.  If a title is provided as a hint, use it. Otherwise, infer the title and artist from the text.
    
    Title Hint: "${titleHint || 'Not provided'}"
    
    Raw Text:
    ---
    ${rawLyrics}
    ---
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: songSchema,
    },
  });
  
  const jsonText = response.text.trim();
  try {
    const songData = JSON.parse(jsonText);
    if (songData && songData.sections && Array.isArray(songData.sections)) {
      return songData as FormattedSong;
    } else {
      throw new Error("Parsed JSON does not match expected song structure.");
    }
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    console.error("Raw response text:", jsonText);
    throw new Error("The AI returned an invalid song format. Please check your input or try again.");
  }
}

export async function detectSongKey(chords: string[]): Promise<string> {
  const prompt = `
    Analyze the following list of chords from a song and determine its most likely musical key.
    Respond with only the name of the key (e.g., "G Major", "A Minor"). Do not add any other explanation.
    Chords: ${chords.join(', ')}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  return response.text.trim();
}

export async function simplifyChords(chords: string[]): Promise<{ [key: string]: string }> {
  const prompt = `
    Analyze this list of chords: [${chords.join(', ')}].
    For each chord, suggest a simpler, more common, or easier-to-play version if one exists.
    - Major 7ths (e.g., Cmaj7) can often be simplified to the major chord (C).
    - Minor 7ths (e.g., Am7) can often be simplified to the minor chord (Am).
    - Complex chords like 9ths, 11ths, 13ths, or altered chords (e.g., G7b9) can be simplified to a basic 7th or triad.
    - If a chord is already simple (e.g., G, C, Am, D), it should map to itself.
    Return the result as a JSON object where each key is an original chord and its value is the simplified chord.
    Example response: { "Cmaj7": "C", "Am7": "Am", "G": "G" }
    Do not include any other text or explanation in your response.
  `;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: { responseMimeType: "application/json" }
  });

  try {
    const jsonText = response.text.trim().replace(/```json\n?|\n?```/g, '');
    return JSON.parse(jsonText);
  } catch (e) {
    console.error("Failed to parse chord simplification response", e);
    throw new Error("Could not simplify chords.");
  }
}

export async function verifySongAccuracy(song: FormattedSong): Promise<AccuracyReport> {
    const songString = `Title: ${song.title}\nArtist: ${song.artist}\n\n${song.sections.map(s => `[${s.type}]\n${s.lines.map(l => `${l.chords}\n${l.lyrics}`).join('\n')}`).join('\n\n')}`;
    const prompt = `
      Please act as a music expert and verify the accuracy of the following song sheet for "${song.title}" by "${song.artist}".
      Use Google Search to find common versions of the song's chords and lyrics.
      Your entire response must be a single, raw JSON object. Do not include any markdown formatting, backticks, or other text.
      
      The JSON object MUST have the following structure:
      - "feedback": (string) A brief summary of your findings. Are the chords and lyrics generally correct? Are there common variations? Mention any significant discrepancies you find.
      - "sources": (array of objects) A list of up to 3 URLs of the most reliable sources you found (e.g., from well-known guitar tab websites). Each object should have "uri" and "title".
      - "correctedSong": (object or null) If you find significant errors, provide a corrected version of the song. If the song is accurate, set this to null.

      CRITICAL STRUCTURE FOR "correctedSong":
      If "correctedSong" is not null, it MUST follow this exact JSON structure:
      1. It must be an object with "title" (string), "artist" (string), and "sections" (array) properties.
      2. The "sections" property must be an array of section objects.
      3. Each section object MUST have a "type" property (string, e.g., "Verse 1") and a "lines" property (an array).
      4. Each element in the "lines" array MUST be an object with two string properties: "chords" and "lyrics".
      5. The "chords" string MUST be perfectly space-aligned with the "lyrics" string.
      
      EXAMPLE of a "correctedSong" object:
      "correctedSong": {
        "title": "Yesterday",
        "artist": "The Beatles",
        "sections": [
          {
            "type": "Verse 1",
            "lines": [
              {
                "chords": "G        D",
                "lyrics": "Yesterday, all my troubles..."
              },
              {
                "chords": "Em       C",
                "lyrics": "seemed so far away..."
              }
            ]
          }
        ]
      }

      Here is the song data to verify:
      ---
      ${songString}
      ---
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const jsonText = response.text.trim().replace(/```json\n?|\n?```/g, '');
    try {
        const report = JSON.parse(jsonText);
        // Add sources from grounding chunks if they exist
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (groundingChunks) {
            const webSources: Source[] = groundingChunks
                .filter(chunk => chunk.web)
                .map(chunk => ({
                    uri: chunk.web!.uri!,
                    title: chunk.web!.title!,
                }));
            report.sources = [...(report.sources || []), ...webSources];
            // De-duplicate sources
            report.sources = Array.from(new Map(report.sources.map((item: Source) => [item['uri'], item])).values());
        }
        return report as AccuracyReport;
    } catch (e) {
        console.error('Failed to parse accuracy report', e);
        console.error("Raw response text:", jsonText);
        throw new Error("Could not verify song accuracy.");
    }
}

export async function suggestStrummingPatterns(song: FormattedSong): Promise<{[sectionType: string]: string}> {
    const sectionTitles = song.sections.map(s => s.type).join(', ');
    const prompt = `
    Act as a rhythm guitar expert. For a song with the following sections: [${sectionTitles}], suggest a simple and common strumming pattern for each unique section type (e.g., Verse, Chorus, Bridge).
    Use 'D' for a down-strum and 'U' for an up-strum. A space separates strums. A typical 4/4 measure might be "D DU UDU".
    Provide your response as a JSON object where the keys are the section types (e.g., "Verse 1", "Chorus") and the values are the suggested strumming pattern strings.
    If multiple sections have the same base type (e.g., "Verse 1", "Verse 2"), provide one pattern for the base type ("Verse").
    
    Example Song Sections: "Intro, Verse 1, Chorus, Verse 2, Chorus, Bridge, Outro"
    Example Response: { "Intro": "D D D D", "Verse": "D DU UDU", "Chorus": "D D UDU", "Bridge": "D U D U D U D U", "Outro": "D" }
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });

    try {
        const jsonText = response.text.trim().replace(/```json\n?|\n?```/g, '');
        const patterns = JSON.parse(jsonText);
        
        // Normalize patterns so "Verse 1", "Verse 2" both get "Verse" pattern
        const normalizedPatterns: {[sectionType: string]: string} = {};
        const basePatterns: {[baseType: string]: string} = {};
        Object.keys(patterns).forEach(key => {
            const baseType = key.replace(/\s*\d+\s*$/, '').trim(); // "Verse 1" -> "Verse"
            basePatterns[baseType] = patterns[key];
        });

        song.sections.forEach(section => {
             const baseType = section.type.replace(/\s*\d+\s*$/, '').trim();
             if (basePatterns[baseType]) {
                 normalizedPatterns[section.type] = basePatterns[baseType];
             } else if(basePatterns[section.type]) {
                normalizedPatterns[section.type] = basePatterns[section.type];
             }
        });
        
        return normalizedPatterns;

    } catch (e) {
        console.error("Failed to parse strumming pattern response", e);
        throw new Error("Could not suggest strumming patterns.");
    }
}
