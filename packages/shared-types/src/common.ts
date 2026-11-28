export interface AuthenticatedUser {
  id: string;
  username: string;
  name: string;
  roleCode: string;
  permissions: string[];
  sessionId: string;
  deviceId?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta: {
    requestId: string;
    pagination?: PaginationMeta;
    [key: string]: unknown;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    requestId: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}
