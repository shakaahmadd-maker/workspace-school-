import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface StoredFileResult {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StorageProvider {
  saveBuffer(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    folder: string;
  }): Promise<StoredFileResult>;
  resolveReadablePath(storageKey: string): string;
  deleteFile(storageKey: string): Promise<void>;
}

export const ALLOWED_UPLOAD_MIMES = new Set<string>([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * LocalVolumeStorageProvider persists uploads to UPLOAD_DIR (Docker/Dokploy persistent volume).
 * Implementing the StorageProvider interface allows swapping to S3/R2 later without touching routes.
 */
class LocalVolumeStorageProvider implements StorageProvider {
  private readonly baseDir: string;

  constructor(uploadDir: string) {
    this.baseDir = path.resolve(uploadDir);
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  private assertSafePath(targetPath: string): string {
    const resolved = path.resolve(targetPath);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid file path outside configured storage volume.');
    }
    return resolved;
  }

  async saveBuffer(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    folder: string;
  }): Promise<StoredFileResult> {
    if (!ALLOWED_UPLOAD_MIMES.has(params.mimeType)) {
      throw new Error('Unsupported file type. Upload PDF, JPG, PNG, or WEBP only.');
    }
    if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
      throw new Error('File exceeds the 5 MB upload limit.');
    }

    const safeFolder = params.folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const ext = MIME_EXTENSIONS[params.mimeType] || '.bin';
    const fileId = crypto.randomUUID();
    const storageKey = `${safeFolder}/${fileId}${ext}`;

    const fullPath = this.assertSafePath(path.join(this.baseDir, storageKey));
    const parentDir = path.dirname(fullPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    await fs.promises.writeFile(fullPath, params.buffer);

    return {
      storageKey,
      originalName: path.basename(params.originalName).slice(0, 160),
      mimeType: params.mimeType,
      sizeBytes: params.buffer.byteLength,
    };
  }

  resolveReadablePath(storageKey: string): string {
    const normalizedKey = storageKey.replace(/^\/+/, '');
    const fullPath = this.assertSafePath(path.join(this.baseDir, normalizedKey));
    if (!fs.existsSync(fullPath)) {
      throw new Error('Stored file not found.');
    }
    return fullPath;
  }

  async deleteFile(storageKey: string): Promise<void> {
    const normalizedKey = storageKey.replace(/^\/+/, '');
    const fullPath = this.assertSafePath(path.join(this.baseDir, normalizedKey));
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

const uploadDir = process.env.UPLOAD_DIR || './uploads';
export const storageProvider: StorageProvider = new LocalVolumeStorageProvider(uploadDir);
