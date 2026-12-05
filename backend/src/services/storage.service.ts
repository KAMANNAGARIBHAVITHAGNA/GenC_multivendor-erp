import fs from 'fs';
import path from 'path';

/**
 * Interface representing a generic file upload service.
 * Can be swapped with an AWS S3 implementation in the future.
 */
export interface StorageService {
  uploadFile(file: Express.Multer.File): Promise<string>;
  deleteFile(fileUrl: string): Promise<void>;
}

export class LocalStorageService implements StorageService {
  private uploadDir: string;

  constructor(uploadDir: string = 'uploads') {
    this.uploadDir = path.join(process.cwd(), uploadDir);
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const fileName = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(this.uploadDir, fileName);

    // If multer is configured to use MemoryStorage, file.buffer will be available.
    if (file.buffer) {
      await fs.promises.writeFile(filePath, file.buffer);
    } else if (file.path) {
      // If multer is configured to use DiskStorage, move the file.
      await fs.promises.rename(file.path, filePath);
    }

    // In a real S3 implementation, this would be an S3 URL.
    // For local, we return a virtual URL path.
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
