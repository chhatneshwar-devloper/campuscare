import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const hasCloudinary = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    cb(null, unique);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max per file
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, MP4, WEBM, PDF.');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

export async function persistUploadedFiles(files = []) {
  const results = [];
  for (const file of files) {
    const resourceType = file.mimetype.startsWith('video/')
      ? 'video'
      : file.mimetype === 'application/pdf'
        ? 'document'
        : 'image';

    if (hasCloudinary) {
      try {
        const uploaded = await cloudinary.uploader.upload(file.path, {
          folder: 'campuscare',
          resource_type: resourceType === 'document' ? 'raw' : resourceType,
        });
        fs.unlink(file.path, () => {});
        results.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          resourceType,
          originalName: file.originalname,
        });
        continue;
      } catch (err) {
        console.warn('[Upload] Cloudinary upload failed, falling back to local storage:', err.message);
      }
    }

    results.push({
      url: `/uploads/${file.filename}`,
      publicId: file.filename,
      resourceType,
      originalName: file.originalname,
    });
  }
  return results;
}
