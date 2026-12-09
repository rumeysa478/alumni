/**
 * @file src/services/storage.service.d.ts
 * @description IStorageService arayüzü ve Cloudinary / Yerel Depolama Adaptörleri TypeScript tanımları
 */

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface StorageUploadOptions {
  folder?: string;
  resourceType?: 'auto' | 'raw' | 'image' | 'video';
  originalName?: string;
  mimeType?: string;
  publicId?: string;
}

export interface StorageUploadResult {
  success: boolean;
  provider: 'cloudinary' | 'local';
  fallback: boolean;
  url: string;
  publicId: string;
  originalName: string;
  mimeType: string;
  size: number;
  timestamp: string;
  error?: string;
}

export interface UploadedFileInput {
  buffer: Buffer;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

export interface IStorageService {
  getProviderName(): 'cloudinary' | 'local';
  uploadBuffer(buffer: Buffer, options?: StorageUploadOptions): Promise<StorageUploadResult>;
  uploadPdf(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
  uploadAvatar(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
}

export declare class LocalStorageService implements IStorageService {
  constructor(baseDir?: string);
  getProviderName(): 'cloudinary' | 'local';
  uploadBuffer(buffer: Buffer, options?: StorageUploadOptions): Promise<StorageUploadResult>;
  uploadPdf(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
  uploadAvatar(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
}

export declare class CloudinaryStorageService extends LocalStorageService {
  constructor(
    configOverrides?: Partial<CloudinaryConfig>,
    uploaderOverride?: {
      upload_stream: (options: Record<string, any>, cb: (err: any, result: any) => void) => NodeJS.WritableStream;
    }
  );
  isConfigured(): boolean;
  getProviderName(): 'cloudinary' | 'local';
  uploadBuffer(buffer: Buffer, options?: StorageUploadOptions): Promise<StorageUploadResult>;
}

export declare class StorageService implements IStorageService {
  constructor(adapter?: IStorageService);
  getProviderName(): 'cloudinary' | 'local';
  uploadBuffer(buffer: Buffer, options?: StorageUploadOptions): Promise<StorageUploadResult>;
  uploadPdf(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
  uploadAvatar(file: UploadedFileInput, folder?: string): Promise<StorageUploadResult>;
}

export declare function getCloudinaryConfig(overrides?: Partial<CloudinaryConfig>): CloudinaryConfig;
export declare function resolveApplicationCvUrl(
  req: { file?: UploadedFileInput; body?: Record<string, any> },
  user?: { cv_url?: string | null; cvUrl?: string | null } | null
): Promise<string | null>;
export declare const storageService: StorageService;
export default storageService;
