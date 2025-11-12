import { Canvg } from 'canvg';

/**
 * Converts an SVG string to a base64 encoded PNG.
 * @param svgString The SVG content as a string.
 * @param width The desired width of the output PNG.
 * @param height The desired height of the output PNG.
 * @returns A promise that resolves with the base64 string, width, and height.
 */
export async function svgStringToPngBase64(svgString: string, width: number, height: number): Promise<{ base64: string, width: number, height: number }> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
      throw new Error("Could not get canvas context for image conversion");
  }

  const v = await Canvg.from(ctx, svgString);
  await v.render();
  
  const dataUrl = canvas.toDataURL('image/png');
  // The result contains the data as a URL. We only need the base64 part.
  const base64data = dataUrl.split(',')[1];
  return { base64: base64data, width, height };
}
