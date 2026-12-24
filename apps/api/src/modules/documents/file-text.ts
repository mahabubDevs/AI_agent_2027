import { BadRequestException } from '@nestjs/common';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Plain text of an uploaded PDF, Word (.docx) or text file. */
export async function extractText(name: string, data: Buffer): Promise<string> {
  const extension = name.toLowerCase().split('.').pop();
  let text: string;
  try {
    if (extension === 'pdf') {
      const { extractText: fromPdf, getDocumentProxy } = await import('unpdf');
      text = (await fromPdf(await getDocumentProxy(new Uint8Array(data)), { mergePages: true })).text;
    } else if (extension === 'docx') {
      const mammoth = await import('mammoth');
      text = (await mammoth.extractRawText({ buffer: data })).value;
    } else if (extension === 'txt' || extension === 'md') {
      text = data.toString('utf8');
    } else {
      throw new BadRequestException('Use a PDF, DOCX, TXT or MD file');
    }
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException('The file could not be read');
  }
  text = text.trim();
  if (!text) throw new BadRequestException('No text was found in the file (scanned pages are not supported)');
  if (text.length > 200_000) throw new BadRequestException('The document is too long; split it into smaller files');
  return text;
}
