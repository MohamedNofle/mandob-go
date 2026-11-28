import { Module } from '@nestjs/common';
import { FileStorageService } from '../../common/services/file-storage.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  controllers: [DocumentsController],
  providers: [DocumentsService, FileStorageService],
  exports: [DocumentsService],
})
export class DocumentsModule {}
