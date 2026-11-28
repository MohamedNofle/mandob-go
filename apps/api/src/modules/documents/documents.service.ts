import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, Document, UploadStatus } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { FileStorageService } from '../../common/services/file-storage.service';
import { loadAppConfig } from '../../config/app.config';
import { CreateDocumentDto, CreateUploadSessionDto } from './dto/document.dto';

@Injectable()
export class DocumentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(FileStorageService) private readonly storage: FileStorageService,
  ) {}

  async create(dto: CreateDocumentDto, uploadedById: string, companyId: string): Promise<Document> {
    try {
      return await this.prisma.document.create({
        data: {
          companyId,
          fileName: dto.fileName,
          storageKey: dto.storageKey,
          mimeType: dto.mimeType,
          fileSize: BigInt(dto.fileSize),
          checksum: dto.checksum,
          uploadStatus: UploadStatus.COMPLETED,
          orderId: dto.orderId ?? null,
          tripId: dto.tripId ?? null,
          uploadedById,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A document with the same storage key already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async createUploadSession(dto: CreateUploadSessionDto, uploadedById: string, companyId: string) {
    const storageKey = this.storage.buildStorageKey(dto.orderId ?? null, dto.fileName);
    const document = await this.prisma.document.create({
      data: {
        companyId,
        fileName: dto.fileName,
        storageKey,
        mimeType: dto.mimeType,
        fileSize: BigInt(dto.fileSize),
        checksum: '',
        uploadStatus: UploadStatus.PENDING,
        orderId: dto.orderId ?? null,
        tripId: dto.tripId ?? null,
        uploadedById,
      },
    });
    return {
      id: document.id,
      storageKey: document.storageKey,
      uploadStatus: document.uploadStatus,
      maxUploadSizeBytes: loadAppConfig().maxUploadSizeBytes,
    };
  }

  async storeUpload(
    id: string,
    file: { buffer: Buffer; mimetype?: string },
    companyId: string,
  ): Promise<Document> {
    if (!file || !file.buffer) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'No file content was provided in the "file" field',
        HttpStatus.BAD_REQUEST,
      );
    }
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
    if (file.mimetype && !allowed.has(file.mimetype)) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        `Unsupported file type: ${file.mimetype}`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const doc = await this.findOne(id, companyId);
    if (doc.uploadStatus === UploadStatus.COMPLETED) {
      throw new AppException(
        ErrorCode.CONFLICT,
        'Document upload already completed',
        HttpStatus.CONFLICT,
      );
    }
    const maxBytes = loadAppConfig().maxUploadSizeBytes;
    if (file.buffer.length > maxBytes) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        `File exceeds maximum size of ${maxBytes} bytes`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const stored = await this.storage.save(doc.storageKey, file.buffer);
    return this.prisma.document.update({
      where: { id: doc.id },
      data: {
        fileSize: BigInt(stored.size),
        checksum: stored.checksum,
        uploadStatus: UploadStatus.UPLOADING,
      },
    });
  }

  async completeUpload(id: string, checksum: string, companyId: string): Promise<Document> {
    const doc = await this.findOne(id, companyId);
    if (doc.uploadStatus === UploadStatus.PENDING) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Document has no uploaded content to complete',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (doc.checksum !== checksum) {
      await this.prisma.document.update({
        where: { id: doc.id },
        data: { uploadStatus: UploadStatus.FAILED },
      });
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Checksum mismatch; uploaded file is corrupt',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.prisma.document.update({
      where: { id: doc.id },
      data: { uploadStatus: UploadStatus.COMPLETED },
    });
  }

  async findAll(
    query: {
      page: number;
      limit: number;
      orderId?: string;
      tripId?: string;
    },
    companyId: string,
  ) {
    const where: Prisma.DocumentWhereInput = { companyId, isDeleted: false };
    if (query.orderId) where.orderId = query.orderId;
    if (query.tripId) where.tripId = query.tripId;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.document.count({ where }),
      this.prisma.document.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string, companyId: string): Promise<Document> {
    const doc = await this.prisma.document.findFirst({
      where: { id, companyId, isDeleted: false },
    });
    if (!doc) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Document not found', HttpStatus.NOT_FOUND);
    }
    return doc;
  }

  async softDelete(
    id: string,
    deletedById: string,
    companyId: string,
  ): Promise<{ id: string; isDeleted: true }> {
    const doc = await this.findOne(id, companyId);
    await this.prisma.document.update({
      where: { id: doc.id },
      data: { isDeleted: true, deletedAt: new Date(), deletedById },
    });
    await this.storage.remove(doc.storageKey).catch(() => undefined);
    return { id: doc.id, isDeleted: true };
  }
}
