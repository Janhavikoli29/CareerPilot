import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { ApiError } from './ApiError.js';

export const extractTextFromBuffer = async (buffer, mimeType) => {
  try {
    if (mimeType === 'application/pdf') {
      const data = await pdfParse(buffer);
      return data.text ? data.text.trim() : '';
    }

    if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value ? result.value.trim() : '';
    }

    throw new ApiError(400, 'Unsupported file format for text extraction');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, `Failed to extract text from file: ${err.message}`);
  }
};
