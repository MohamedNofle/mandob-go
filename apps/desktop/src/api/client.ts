const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE ??
  'http://localhost:3000/api/v1';

const TOKEN_KEY = 'mandob_token';
const REFRESH_KEY = 'mandob_refresh';

export interface ApiError {
  code: string;
  message: string;
}

export interface Paginated<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface Profile {
  id: string;
  companyId: string;
  companyName?: string;
  name: string;
  username: string;
  roleCode: string;
  permissions: string[];
}

export interface Company {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  notes?: string | null;
  status: string;
  version: number;
  isArchived?: boolean;
  createdAt: string;
}

export interface Trip {
  id: string;
  tripNumber: string;
  representativeId: string;
  driverId: string;
  vehicleId: string;
  status: string;
  plannedStartAt?: string | null;
  representative?: { id: string; employeeCode: string };
  driver?: { id: string; name: string };
  vehicle?: { id: string; plateLetters: string; plateNumbers: string };
}

export interface Representative {
  id: string;
  userId: string;
  employeeCode: string;
  status: string;
  user?: { name: string; username: string };
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  employeeCode: string;
  status: string;
}

export interface Vehicle {
  id: string;
  plateLetters: string;
  plateNumbers: string;
  vehicleType: string;
  modelYear?: number | null;
  status: string;
}

export interface Message {
  id: string;
  orderId: string;
  senderId: string;
  messageType: string;
  content?: string | null;
  clientCreatedAt: string;
  serverCreatedAt: string;
  isRead: boolean;
  attachments?: { id: string; documentId: string }[];
}

export interface DocumentRow {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: string;
  uploadStatus: string;
  orderId?: string | null;
  tripId?: string | null;
  createdAt: string;
}

export interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  actorId?: string | null;
  createdAt: string;
}

export interface SystemSetting {
  key: string;
  value: unknown;
  description?: string | null;
}

export interface UserRow {
  id: string;
  name: string;
  phone: string;
  username: string;
  status: string;
  roleId: string;
  createdAt: string;
}

export interface ImportJob {
  id: string;
  fileName: string;
  status: string;
  totalRows?: number | null;
  validRows?: number | null;
  invalidRows?: number | null;
  duplicateRows?: number | null;
  errorReport?: { errors: { row: number; reason: string }[] } | null;
  createdAt: string;
}

export class ApiClient {
  private token: string | null;
  private refreshToken: string | null;
  private refreshing: Promise<boolean> | null = null;

  constructor() {
    this.token = localStorage.getItem(TOKEN_KEY);
    this.refreshToken = localStorage.getItem(REFRESH_KEY);
  }

  setToken(token: string | null, refreshToken?: string | null): void {
    this.token = token;
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    if (refreshToken !== undefined) {
      this.refreshToken = refreshToken;
      if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
      else localStorage.removeItem(REFRESH_KEY);
    }
  }

  hasToken(): boolean {
    return Boolean(this.token);
  }

  private async raw(
    method: string,
    path: string,
    body?: unknown,
    form?: FormData,
  ): Promise<Response> {
    const headers: Record<string, string> = {};
    if (!form) headers['Content-Type'] = 'application/json';
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    return fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  }

  private async tryRefresh(): Promise<boolean> {
    if (!this.refreshToken) return false;
    if (this.refreshing) return this.refreshing;
    this.refreshing = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: this.refreshToken }),
        });
        const j = (await res.json()) as {
          success: boolean;
          data?: { accessToken: string; refreshToken?: string };
        };
        if (!res.ok || !j.success || !j.data?.accessToken) return false;
        this.setToken(j.data.accessToken, j.data.refreshToken ?? this.refreshToken);
        return true;
      } catch {
        return false;
      } finally {
        this.refreshing = null;
      }
    })();
    return this.refreshing;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res = await this.raw(method, path, body);
    if (res.status === 401 && (await this.tryRefresh())) {
      res = await this.raw(method, path, body);
    }
    const json = (await res.json()) as {
      success: boolean;
      data?: T;
      error?: ApiError;
      meta?: { pagination?: { total: number } };
    };
    if (!res.ok || !json.success) {
      if (res.status === 401) this.setToken(null, null);
      throw new Error(json.error?.message ?? `Request failed (${res.status})`);
    }
    return json.data as T;
  }

  private async requestList<T>(path: string): Promise<Paginated<T>> {
    let res = await this.raw('GET', path);
    if (res.status === 401 && (await this.tryRefresh())) {
      res = await this.raw('GET', path);
    }
    const json = (await res.json()) as {
      success: boolean;
      data?: T[];
      error?: ApiError;
      meta?: { pagination?: { page: number; limit: number; total: number; totalPages: number } };
    };
    if (!res.ok || !json.success) {
      if (res.status === 401) this.setToken(null, null);
      throw new Error(json.error?.message ?? `Request failed (${res.status})`);
    }
    const pagination = json.meta?.pagination ?? {
      page: 1,
      limit: 0,
      total: 0,
      totalPages: 0,
    };
    return { items: json.data ?? [], pagination };
  }

  private async upload<T>(path: string, form: FormData): Promise<T> {
    let res = await this.raw('PUT', path, undefined, form);
    if (res.status === 401 && (await this.tryRefresh())) {
      res = await this.raw('PUT', path, undefined, form);
    }
    const json = (await res.json()) as { success: boolean; data?: T; error?: ApiError };
    if (!res.ok || !json.success) {
      if (res.status === 401) this.setToken(null, null);
      throw new Error(json.error?.message ?? `Upload failed (${res.status})`);
    }
    return json.data as T;
  }

  async login(identifier: string, password: string) {
    const r = await this.request<{
      accessToken: string;
      refreshToken?: string;
      user: { name: string; roleCode: string };
    }>('POST', '/auth/login', { identifier, password });
    this.setToken(r.accessToken, r.refreshToken ?? null);
    return r;
  }

  me() {
    return this.request<Profile>('GET', '/auth/me');
  }

  reportSummary() {
    return this.request<{
      totals: { orders: number; activeTrips: number; deliveries: number; activeDevices: number };
      ordersByStatus: { status: string; count: number }[];
      tripsByStatus: { status: string; count: number }[];
    }>('GET', '/reports/summary');
  }

  listOrders(page = 1, limit = 20, status?: string) {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) q.set('status', status);
    return this.requestList<Order>(`/orders?${q.toString()}`);
  }

  createOrder(body: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    address: string;
    notes?: string;
  }) {
    return this.request<Order>('POST', '/orders', body);
  }

  changeOrderStatus(id: string, status: string, version: number, reasonCode?: string) {
    return this.request<Order>('POST', `/orders/${id}/status`, {
      status,
      version,
      reasonCode,
    });
  }

  archiveOrder(id: string, version: number) {
    return this.request<Order>('POST', `/orders/${id}/archive`, { version });
  }

  listTrips(page = 1, limit = 20) {
    return this.requestList<Trip>(`/trips?page=${page}&limit=${limit}`);
  }

  createTrip(body: {
    tripNumber: string;
    representativeId: string;
    driverId: string;
    vehicleId: string;
    plannedStartAt?: string;
    notes?: string;
  }) {
    return this.request<Trip>('POST', '/trips', body);
  }

  tripOrders(id: string) {
    return this.request<{ id: string; sequenceOrder: number; order: Order }[]>(
      'GET',
      `/trips/${id}/orders`,
    );
  }

  addTripOrder(id: string, orderId: string, sequenceOrder?: number) {
    return this.request<unknown>('POST', `/trips/${id}/orders`, { orderId, sequenceOrder });
  }

  removeTripOrder(id: string, orderId: string) {
    return this.request<unknown>('DELETE', `/trips/${id}/orders/${orderId}`);
  }

  changeTripStatus(id: string, status: string, closeExceptionReason?: string) {
    return this.request<Trip>('POST', `/trips/${id}/status`, {
      status,
      closeExceptionReason,
    });
  }

  listRepresentatives(page = 1, limit = 50) {
    return this.requestList<Representative>(`/representatives?page=${page}&limit=${limit}`);
  }

  createRepresentative(body: { userId: string; employeeCode: string; nationalId?: string }) {
    return this.request<Representative>('POST', '/representatives', body);
  }

  listDrivers(page = 1, limit = 50) {
    return this.requestList<Driver>(`/drivers?page=${page}&limit=${limit}`);
  }

  createDriver(body: {
    name: string;
    phone: string;
    employeeCode: string;
    licenseNumber?: string;
  }) {
    return this.request<Driver>('POST', '/drivers', body);
  }

  listVehicles(page = 1, limit = 50) {
    return this.requestList<Vehicle>(`/vehicles?page=${page}&limit=${limit}`);
  }

  createVehicle(body: {
    plateLetters: string;
    plateNumbers: string;
    vehicleType: string;
    modelYear?: number;
  }) {
    return this.request<Vehicle>('POST', '/vehicles', body);
  }

  listMessages(orderId: string, page = 1, limit = 50) {
    return this.requestList<Message>(`/messages/orders/${orderId}?page=${page}&limit=${limit}`);
  }

  sendMessage(body: {
    orderId: string;
    messageType: string;
    content?: string;
    clientCreatedAt: string;
    idempotencyKey: string;
  }) {
    return this.request<Message>('POST', '/messages', body);
  }

  markMessagesRead(orderId: string) {
    return this.request<{ updated: number }>('POST', `/messages/orders/${orderId}/read`);
  }

  listDocuments(page = 1, limit = 50, orderId?: string) {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (orderId) q.set('orderId', orderId);
    return this.requestList<DocumentRow>(`/documents?${q.toString()}`);
  }

  createUploadSession(body: {
    fileName: string;
    mimeType: string;
    fileSize: number;
    orderId?: string;
    tripId?: string;
  }) {
    return this.request<{ id: string; storageKey: string; uploadStatus: string }>(
      'POST',
      '/documents/upload-session',
      body,
    );
  }

  uploadDocument(id: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.upload<DocumentRow>(`/documents/${id}/upload`, form);
  }

  completeDocument(id: string, checksum: string) {
    return this.request<DocumentRow>('POST', `/documents/${id}/complete`, { checksum });
  }

  deleteDocument(id: string) {
    return this.request<{ id: string }>('DELETE', `/documents/${id}`);
  }

  listImports(page = 1, limit = 20) {
    return this.requestList<ImportJob>(`/imports?page=${page}&limit=${limit}`);
  }

  createImport(body: { fileName: string; storageKey: string }) {
    return this.request<ImportJob>('POST', '/imports', body);
  }

  commitImport(id: string, rows: unknown[], columnMapping?: Record<string, unknown>) {
    return this.request<ImportJob>('POST', `/imports/${id}/commit`, { rows, columnMapping });
  }

  listAudit(page = 1, limit = 50) {
    return this.requestList<AuditRow>(`/audit-logs?page=${page}&limit=${limit}`);
  }

  listSettings() {
    return this.request<SystemSetting[]>('GET', '/system/settings');
  }

  updateSetting(key: string, value: unknown) {
    return this.request<SystemSetting>('PUT', `/system/settings/${key}`, { value });
  }

  listUsers(page = 1, limit = 50) {
    return this.requestList<UserRow>(`/users?page=${page}&limit=${limit}`);
  }

  createUser(body: {
    name: string;
    phone: string;
    username: string;
    password: string;
    roleCode: string;
  }) {
    return this.request<UserRow>('POST', '/users', body);
  }

  listCompanies(page = 1, limit = 100) {
    return this.requestList<Company>(`/companies?page=${page}&limit=${limit}`);
  }

  createCompany(body: { name: string; isActive?: boolean }) {
    return this.request<Company>('POST', '/companies', body);
  }

  updateCompany(id: string, body: { name?: string; isActive?: boolean }) {
    return this.request<Company>('PATCH', `/companies/${id}`, body);
  }

  logout() {
    return this.request<{ revoked: boolean }>('POST', '/auth/logout');
  }
}

export const api = new ApiClient();
