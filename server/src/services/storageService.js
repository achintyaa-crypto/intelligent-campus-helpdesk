import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import env from '../config/env.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const localUploadDir = path.resolve(__dirname, '../../uploads');

// Ensure local upload directory exists
if (!fs.existsSync(localUploadDir)) {
  fs.mkdirSync(localUploadDir, { recursive: true });
}

// Check if Cloudinary is configured
const isCloudinaryActive = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

if (isCloudinaryActive) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  logger.info(`☁️ Cloudinary Storage active with cloud: ${env.CLOUDINARY_CLOUD_NAME}`);
} else {
  logger.info(`💾 Local disk storage active (uploads/) - Set CLOUDINARY credentials for cloud hosting`);
}

/**
 * Uploads a Multer file to either Cloudinary or local disk
 * @param {Object} file - The file object provided by Multer
 * @returns {Promise<Object>} The standardized attachment metadata
 */
export const processUpload = async (file) => {
  if (!file) return null;

  if (isCloudinaryActive && file.path) {
    try {
      // Upload to Cloudinary under dedicated folder
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'campus_helpdesk_attachments',
        resource_type: 'auto',
        use_filename: true,
        unique_filename: true,
      });

      // Remove temporary local file after successful cloud upload
      if (fs.existsSync(file.path)) {
        fs.unlink(file.path, (err) => {
          if (err) logger.warn(`Could not delete temp file ${file.path}: ${err.message}`);
        });
      }

      return {
        filename: path.basename(result.secure_url),
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size || result.bytes,
        path: result.secure_url,
        publicId: result.public_id,
        uploadedAt: new Date(),
      };
    } catch (cloudErr) {
      logger.error(`Cloudinary upload failed: ${cloudErr.message}. Falling back to local storage.`);
    }
  }

  // Local Disk Fallback
  return {
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    path: `/uploads/${file.filename}`,
    publicId: null,
    uploadedAt: new Date(),
  };
};

/**
 * Deletes an attachment from Cloudinary or local disk
 * @param {Object} attachment - The attachment object containing path/publicId/filename
 */
export const deleteAttachmentFile = async (attachment) => {
  if (!attachment) return;

  // 1. Delete from Cloudinary if publicId is present
  if (attachment.publicId && isCloudinaryActive) {
    try {
      await cloudinary.uploader.destroy(attachment.publicId);
      logger.info(`☁️ Deleted Cloudinary asset: ${attachment.publicId}`);
      return;
    } catch (cloudErr) {
      logger.warn(`Failed to destroy Cloudinary asset ${attachment.publicId}: ${cloudErr.message}`);
    }
  }

  // 2. Delete from local disk
  if (attachment.filename) {
    const localFilePath = path.resolve(localUploadDir, attachment.filename);
    if (fs.existsSync(localFilePath)) {
      fs.unlink(localFilePath, (err) => {
        if (err) logger.warn(`Could not delete local file ${attachment.filename}: ${err.message}`);
        else logger.info(`💾 Deleted local file: ${attachment.filename}`);
      });
    }
  }
};

export default {
  processUpload,
  deleteAttachmentFile,
};
