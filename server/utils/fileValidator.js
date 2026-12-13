export const validateMagicBytes = (buffer, mimeType) => {
  if (!buffer || buffer.length < 4) {
    return false;
  }

  // PDF magic bytes: 0x25 0x50 0x44 0x46 (%PDF)
  if (
    mimeType === 'application/pdf' &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return true;
  }

  // DOCX magic bytes: 0x50 0x4B 0x03 0x04 (PK..)
  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4B &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    return true;
  }

  return false;
};
