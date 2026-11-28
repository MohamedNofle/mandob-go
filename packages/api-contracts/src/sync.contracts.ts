export interface PushSyncOperationRequest {
  operationId: string;
  entityType: string;
  entityId: string;
  operationType: string;
  deviceSequence: number;
  payload: Record<string, unknown>;
  clientCreatedAt: string;
}

export interface PushSyncOperationResponse {
  operationId: string;
  status: string;
  duplicate: boolean;
}

export interface SendMessageRequest {
  orderId: string;
  messageType: 'TEXT' | 'IMAGE' | 'SYSTEM';
  content?: string;
  clientCreatedAt: string;
  idempotencyKey: string;
  attachmentIds?: string[];
}

export interface CreateDocumentRequest {
  fileName: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  checksum: string;
  orderId?: string;
  tripId?: string;
}

export interface CommitImportJobRequest {
  rows: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    address: string;
  }[];
  columnMapping?: Record<string, unknown>;
}
