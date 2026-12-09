/**
 * @file src/services/storage.service.js
 * @description Harici Dosya & PDF Depolama Servisi (Cloudinary upload_stream + Güvenli Yerel Fallback)
 * @author Rumeysa Aydın
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';

dotenv.config();

function isTestEnvironment() {
  return (
    process.env.NODE_ENV === 'test' ||
    process.execArgv.includes('--test') ||
    process.argv.includes('--test') ||
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    (Boolean(process.argv[1]) && /[\\/]test[\\/].+\.test\.[jt]s$/.test(process.argv[1]))
  );
}

function cleanPlaceholder(val) {
  const s = String(val || '').trim();
  return /^<[^>]+>$/.test(s) ? '' : s;
}

/**
 * Çevresel değişkenlerden Cloudinary yapılandırmasını okur
 */
export function getCloudinaryConfig(overrides = {}) {
  return {
    cloudName: cleanPlaceholder(overrides.cloudName ?? process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: cleanPlaceholder(overrides.apiKey ?? process.env.CLOUDINARY_API_KEY),
    apiSecret: cleanPlaceholder(overrides.apiSecret ?? process.env.CLOUDINARY_API_SECRET)
  };
}

function sanitizeFileName(name = 'document.pdf') {
  const ext = path.extname(name) || '';
  const base = path.basename(name, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'file';
  const id = crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now().toString(36);
  return { ext: ext.toLowerCase(), safeBase: `${id}-${base}`, filename: `${id}-${base}${ext.toLowerCase()}` };
}

/**
 * Yerel Disk Depolama Adaptörü (public/uploads/...)
 * Cloudinary kimlik bilgileri tanımlanmadığında veya bağlantı koptuğunda güvenli fallback sağlar.
 */
export class LocalStorageService {
  constructor(baseDir = path.resolve(process.cwd(), 'public', 'uploads')) {
    this.baseDir = baseDir;
  }

  getProviderName() {
    return 'local';
  }

  async uploadBuffer(buffer, options = {}) {
    if (!Buffer.isBuffer(buffer)) {
      throw new Error('Geçersiz dosya tamponu (Buffer bekleniyor).');
    }

    const folder = String(options.folder || 'resumes').replace(/^connext\//, '').replace(/[^a-zA-Z0-9/_-]/g, '');
    const originalName = options.originalName || 'document.pdf';
    const mimeType = options.mimeType || 'application/pdf';
    const { filename, safeBase } = sanitizeFileName(originalName);

    const targetDir = path.join(this.baseDir, folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const filePath = path.join(targetDir, filename);
    await fs.promises.writeFile(filePath, buffer);

    const cleanFolder = folder.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const publicUrl = `/uploads/${cleanFolder ? `${cleanFolder}/` : ''}${filename}`;

    return {
      success: true,
      provider: 'local',
      fallback: true,
      url: publicUrl,
      publicId: `${cleanFolder}/${safeBase}`,
      originalName,
      mimeType,
      size: buffer.length,
      timestamp: new Date().toISOString()
    };
  }

  async uploadPdf(file, folder = 'connext/resumes') {
    if (!file || !file.buffer) {
      throw new Error('Yüklenecek PDF dosyası bulunamadı.');
    }
    return this.uploadBuffer(file.buffer, {
      folder,
      resourceType: 'auto',
      originalName: file.originalname || 'cv.pdf',
      mimeType: file.mimetype || 'application/pdf'
    });
  }

  async uploadAvatar(file, folder = 'connext/avatars') {
    if (!file || !file.buffer) {
      throw new Error('Yüklenecek görsel dosyası bulunamadı.');
    }
    return this.uploadBuffer(file.buffer, {
      folder,
      resourceType: 'image',
      originalName: file.originalname || 'avatar.png',
      mimeType: file.mimetype || 'image/png'
    });
  }
}

/**
 * Resmi Cloudinary upload_stream Adaptörü (PDF & Avatar Depolama)
 * Kimlik bilgileri yoksa veya gönderim başarısız olursa otomatik LocalStorageService fallback'ine düşer.
 */
export class CloudinaryStorageService extends LocalStorageService {
  constructor(configOverrides = {}, uploaderOverride = null) {
    super();
    this.config = getCloudinaryConfig(configOverrides);
    this.uploaderOverride = uploaderOverride;
  }

  isConfigured() {
    if (this.uploaderOverride) return true;
    return Boolean(this.config.cloudName && this.config.apiKey && this.config.apiSecret);
  }

  getProviderName() {
    return this.isConfigured() ? 'cloudinary' : 'local';
  }

  async uploadBuffer(buffer, options = {}) {
    if (!Buffer.isBuffer(buffer)) {
      throw new Error('Geçersiz dosya tamponu (Buffer bekleniyor).');
    }

    if (!this.isConfigured()) {
      return super.uploadBuffer(buffer, options);
    }

    const folder = options.folder || 'connext/resumes';
    const resourceType = options.resourceType || 'auto';
    const originalName = options.originalName || 'document.pdf';
    const mimeType = options.mimeType || 'application/octet-stream';
    const { safeBase, ext } = sanitizeFileName(originalName);

    const uploadOptions = {
      folder,
      resource_type: resourceType,
      public_id: options.publicId || (resourceType === 'raw' ? `${safeBase}${ext}` : safeBase),
      use_filename: true,
      unique_filename: true
    };

    try {
      let uploader = this.uploaderOverride;
      if (!uploader) {
        cloudinary.config({
          cloud_name: this.config.cloudName,
          api_key: this.config.apiKey,
          api_secret: this.config.apiSecret,
          secure: true
        });
        uploader = cloudinary.uploader;
      }

      const result = await new Promise((resolve, reject) => {
        const stream = uploader.upload_stream(uploadOptions, (err, res) => {
          if (err) return reject(err);
          resolve(res);
        });
        stream.end(buffer);
      });

      return {
        success: true,
        provider: 'cloudinary',
        fallback: false,
        url: result.secure_url || result.url,
        publicId: result.public_id || uploadOptions.public_id,
        originalName,
        mimeType,
        size: buffer.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.warn(`[CLOUDINARY FALLBACK] Yükleme başarısız (${error.message}), yerel depolamaya düşülüyor.`);
      const localResult = await super.uploadBuffer(buffer, options);
      return {
        ...localResult,
        error: error.message
      };
    }
  }
}

/**
 * Uygulama katmanının kullandığı birleşik StorageService Facade
 */
export class StorageService {
  constructor(adapter = null) {
    if (adapter) {
      this.adapter = adapter;
    } else if (isTestEnvironment()) {
      this.adapter = new LocalStorageService();
    } else {
      const cfg = getCloudinaryConfig();
      const hasCloudinary = Boolean(cfg.cloudName && cfg.apiKey && cfg.apiSecret);
      this.adapter = hasCloudinary ? new CloudinaryStorageService(cfg) : new LocalStorageService();
    }
  }

  getProviderName() {
    return this.adapter.getProviderName();
  }

  uploadBuffer(buffer, options) {
    return this.adapter.uploadBuffer(buffer, options);
  }

  uploadPdf(file, folder = 'connext/resumes') {
    return this.adapter.uploadPdf(file, folder);
  }

  uploadAvatar(file, folder = 'connext/avatars') {
    return this.adapter.uploadAvatar(file, folder);
  }
}

export const storageService = new StorageService();

/**
 * İş başvurusu sırasında yüklenen PDF dosyası, kayıtlı profil CV'si veya manuel URL'den
 * nihai resume_url değerini çözer.
 */
export async function resolveApplicationCvUrl(req, user = null) {
  if (req?.file && req.file.buffer) {
    const uploadResult = await storageService.uploadPdf(req.file, 'connext/resumes');
    return uploadResult.url;
  }

  const useSaved =
    req?.body?.useSavedCv === true ||
    req?.body?.useSavedCv === 'true' ||
    req?.body?.use_saved_cv === 'true' ||
    req?.body?.use_saved_cv === 'on';

  const savedUserCv = user?.cv_url || user?.cvUrl || null;
  if (useSaved && savedUserCv) {
    return savedUserCv;
  }

  const manualUrl = String(req?.body?.resume_url || req?.body?.resumeUrl || '').trim();
  if (manualUrl) {
    return manualUrl;
  }

  return savedUserCv || null;
}

export default storageService;
