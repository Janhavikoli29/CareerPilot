import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        'Invalid file type. Only PDF and DOCX documents are supported.'
      ),
      false
    );
  }
};

export const uploadResume = multer({
  storage,
  limits: {
    fileSize: 4 * 1024 * 1024 // 4 MB max (within Vercel's 4.5 MB function payload limit)
  },
  fileFilter
}).single('resume');
