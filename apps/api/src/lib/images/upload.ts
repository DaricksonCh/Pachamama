import type { RequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../app-error';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/**
 * Campo `image` (un archivo) + hasta `fields` campos de texto; traduce los errores de multer a
 * AppError.
 */
export function imageUpload(fields = 4): RequestHandler {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields, parts: fields + 1 },
  }).single('image');

  return (req, res, next) => {
    upload(req, res, (err: unknown) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new AppError(413, 'IMAGE_TOO_LARGE', 'Image larger than 10 MB'));
        }
        return next(new AppError(400, 'INVALID_UPLOAD', 'Invalid upload'));
      }
      next(err);
    });
  };
}
