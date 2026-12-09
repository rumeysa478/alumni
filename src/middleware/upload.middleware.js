/**
 * @file src/middleware/upload.middleware.js
 * @description Multer Bellek İçi Dosya Yükleme ve Doğrulama Middleware'leri (PDF CV: max 5MB, Avatar: max 2MB)
 * @author Rumeysa Aydın
 */

import multer from 'multer';

export const CV_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const AVATAR_MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const memoryStorage = multer.memoryStorage();

/**
 * CV (PDF) Multer Yapılandırması — Sadece application/pdf (.pdf), max 5MB
 */
export const cvUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: CV_MAX_SIZE_BYTES
  },
  fileFilter: (req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    const ext = String(file.originalname || '').toLowerCase();
    const isPdf = mime === 'application/pdf' || (mime === 'application/octet-stream' && ext.endsWith('.pdf'));

    if (!isPdf || !ext.endsWith('.pdf')) {
      const err = new Error('Yalnızca PDF (.pdf) formatında CV dosyaları yüklenebilir.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }

    cb(null, true);
  }
});

/**
 * Profil Fotoğrafı (Avatar) Multer Yapılandırması — JPEG, PNG, WebP, max 2MB
 */
export const avatarUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: AVATAR_MAX_SIZE_BYTES
  },
  fileFilter: (req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_AVATAR_MIME_TYPES.includes(mime)) {
      const err = new Error('Profil fotoğrafı yalnızca JPEG, PNG veya WebP formatında olabilir.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }

    cb(null, true);
  }
});

/**
 * Multer dosya yükleme hatalarını API (JSON 400) ve Web (redirect/render 400) için zarifçe yakalar
 * @param {string} fieldName Form dosya alanı adı (örn: 'cv', 'avatar')
 * @param {'cv'|'avatar'} kind Doğrulama türü
 */
export function handleSingleUpload(fieldName = 'cv', kind = 'cv') {
  const uploader = kind === 'avatar' ? avatarUpload.single(fieldName) : cvUpload.single(fieldName);
  const maxLabel = kind === 'avatar' ? '2MB' : '5MB';

  return (req, res, next) => {
    // JSON / URL-encoded istekler dosya göndermiyorsa Multer'ı atla (geriye dönük tam uyumluluk)
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (!contentType.includes('multipart/form-data')) {
      return next();
    }

    uploader(req, res, (err) => {
      if (!err) return next();

      let message = err.message || 'Dosya yükleme doğrulaması başarısız.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = `Dosya boyutu izin verilen ${maxLabel} sınırını aşıyor.`;
      }

      const isApi = req.originalUrl?.startsWith('/api') || !req.accepts?.('html');
      if (isApi) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message
        });
      }

      const referer = req.get('referer') || req.originalUrl || '/';
      const baseTarget = referer.split('?')[0];
      return res.redirect(`${baseTarget}?error=${encodeURIComponent(message)}`);
    });
  };
}

export const handleCvUpload = (fieldName = 'cv') => handleSingleUpload(fieldName, 'cv');
export const handleAvatarUpload = (fieldName = 'avatar') => handleSingleUpload(fieldName, 'avatar');

export default {
  cvUpload,
  avatarUpload,
  handleCvUpload,
  handleAvatarUpload,
  CV_MAX_SIZE_BYTES,
  AVATAR_MAX_SIZE_BYTES
};
