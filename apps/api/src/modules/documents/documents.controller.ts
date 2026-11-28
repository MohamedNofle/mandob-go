import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import {
  CompleteUploadDto,
  CreateDocumentDto,
  CreateUploadSessionDto,
  DocumentQueryDto,
} from './dto/document.dto';
import { DocumentsService } from './documents.service';
import { loadAppConfig } from '../../config/app.config';

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

interface UploadedFileLike {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

@ApiTags('Documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(@Inject(DocumentsService) private readonly documentsService: DocumentsService) {}

  @Post()
  @RequirePermissions('documents.upload')
  @ApiOperation({ summary: 'Register already-uploaded document metadata' })
  create(@Body() dto: CreateDocumentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.create(dto, user.id, user.companyId);
  }

  @Post('upload-session')
  @RequirePermissions('documents.upload')
  @ApiOperation({ summary: 'Create an upload session and get a server-generated storage key' })
  createUploadSession(@Body() dto: CreateUploadSessionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.createUploadSession(dto, user.id, user.companyId);
  }

  @Put(':id/upload')
  @RequirePermissions('documents.upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: loadAppConfig().maxUploadSizeBytes, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.mimetype)) {
          cb(new BadRequestException(`Unsupported file type: ${file.mimetype}`), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: 'Binary file payload in the "file" field' })
  @ApiOperation({ summary: 'Upload the binary content for a pending document' })
  upload(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedFileLike,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.storeUpload(id, file, user.companyId);
  }

  @Post(':id/complete')
  @RequirePermissions('documents.upload')
  @ApiOperation({ summary: 'Finalize an upload after checksum verification' })
  complete(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CompleteUploadDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.completeUpload(id, dto.checksum, user.companyId);
  }

  @Get()
  @RequirePermissions('documents.read')
  @ApiOperation({ summary: 'List documents with filters' })
  findAll(@Query() query: DocumentQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.findAll(
      {
        page: query.page,
        limit: query.limit,
        orderId: query.orderId,
        tripId: query.tripId,
      },
      user.companyId,
    );
  }

  @Get(':id')
  @RequirePermissions('documents.read')
  @ApiOperation({ summary: 'Get document metadata by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.findOne(id, user.companyId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('documents.delete')
  @ApiOperation({ summary: 'Soft-delete a document and remove its stored file' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.softDelete(id, user.id, user.companyId);
  }
}
