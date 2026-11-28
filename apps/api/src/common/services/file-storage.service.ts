import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, extname, isAbsolute, join, normalize, resolve, sep } from 'node:path';
import { loadAppConfig } from '../../config/app.config';

export interface StoredFileResult {
  storageKey: string;
  size: number;
  checksum: string;
}

@Injectable()
export class FileStorageService {
  private readonly root: string;

  constructor() {
    this.root = resolve(loadAppConfig().storageDir);
  }

  async save(storageKey: string, buffer: Buffer): Promise<StoredFileResult> {
    const target = this.resolveKey(storageKey);
    await fs.mkdir(dirname(target), { recursive: true });
    await fs.writeFile(target, buffer);
    return {
      storageKey,
      size: buffer.length,
      checksum: createHash('sha256').update(buffer).digest('hex'),
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    return fs.readFile(this.resolveKey(storageKey));
  }

  async remove(storageKey: string): Promise<void> {
    await fs.rm(this.resolveKey(storageKey), { force: true });
  }

  buildStorageKey(orderId: string | null, originalName: string): string {
    const safeExt = extname(originalName)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, '')
      .slice(0, 16);
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const scope = orderId ?? 'unassigned';
    return join(scope, `${unique}${safeExt}`);
  }

  private resolveKey(storageKey: string): string {
    const normalized = normalize(storageKey).replace(/^([/\\])+/, '');
    if (isAbsolute(normalized) || normalized.split(/[/\\]/).includes('..')) {
      throw new Error('Invalid storage key');
    }
    const target = resolve(this.root, normalized);
    if (target !== this.root && !target.startsWith(this.root + sep)) {
      throw new Error('Invalid storage key');
    }
    return target;
  }
}
