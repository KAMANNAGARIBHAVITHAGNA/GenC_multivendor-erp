import path from 'path';
import { supabaseAdmin } from '../lib/supabase';

/**
 * Interface for file upload/delete operations.
 * Implementations: SupabaseStorageService (production), LocalStorageService (local dev fallback).
 */
export interface StorageService {
  uploadFile(file: Express.Multer.File, folder?: string): Promise<string>;
  deleteFile(fileUrl: string): Promise<void>;
}

// ─── Supabase Storage Service ─────────────────────────────────────────────────
// Uses the existing `product-images` bucket for product media.
// Uses `customer-attachments` for customer attachment files.
// Runs entirely server-side using the Admin (secret) key — never exposes credentials.

export class SupabaseStorageService implements StorageService {
  private bucket: string;

  constructor(bucket: string = 'product-images') {
    this.bucket = bucket;
  }

  async uploadFile(file: Express.Multer.File, folder: string = ''): Promise<string> {
    if (!file.buffer) {
      throw new Error('File buffer is missing. Ensure multer is configured with memoryStorage().');
    }

    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .substring(0, 80);
    const fileName = `${folder ? folder + '/' : ''}${Date.now()}-${baseName}${ext}`;

    const { error } = await supabaseAdmin.storage
      .from(this.bucket)
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data } = supabaseAdmin.storage.from(this.bucket).getPublicUrl(fileName);
    return data.publicUrl;
  }

  async deleteFile(fileUrl: string): Promise<void> {
    // Extract the storage path from the full public URL
    // Public URL format: https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>
    try {
      const url = new URL(fileUrl);
      const marker = `/object/public/${this.bucket}/`;
      const idx = url.pathname.indexOf(marker);
      if (idx === -1) {
        // URL doesn't match this bucket — skip silently
        return;
      }
      const filePath = url.pathname.substring(idx + marker.length);

      const { error } = await supabaseAdmin.storage.from(this.bucket).remove([filePath]);
      if (error) {
        // Log but don't throw — a missing file on delete is not fatal
        console.warn(`Supabase Storage delete warning: ${error.message}`);
      }
    } catch {
      // Malformed URL or other issue — skip silently
    }
  }
}

// ─── Local Storage Service (dev fallback only) ────────────────────────────────
// Only used when NODE_ENV !== 'production'.
// Never instantiated at module level in production — avoids the /var/task/uploads crash.

import fs from 'fs';

export class LocalStorageService implements StorageService {
  private uploadDir: string;

  constructor(uploadDir: string = 'uploads') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'LocalStorageService cannot be used in production (serverless filesystem is read-only). Use SupabaseStorageService instead.',
      );
    }
    this.uploadDir = path.join(process.cwd(), uploadDir);
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const fileName = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(this.uploadDir, fileName);
    if (file.buffer) {
      await fs.promises.writeFile(filePath, file.buffer);
    } else if (file.path) {
      await fs.promises.rename(file.path, filePath);
    }
    return `/uploads/${fileName}`;
  }

  async deleteFile(fileUrl: string): Promise<void> {
    const fileName = path.basename(fileUrl);
    const filePath = path.join(this.uploadDir, fileName);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}

// ─── Factory: pick correct implementation based on environment ────────────────
// This is the only place environment is checked — no module-level filesystem ops.

export function createStorageService(bucket: string = 'product-images'): StorageService {
  if (process.env.NODE_ENV === 'production') {
    return new SupabaseStorageService(bucket);
  }
  // Local dev: use local filesystem
  const folderMap: Record<string, string> = {
    'product-images': 'uploads',
    'customer-attachments': 'uploads/attachments',
  };
  return new LocalStorageService(folderMap[bucket] ?? 'uploads');
}
