export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface CreateOrderRequest {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  notes?: string;
  extraFields?: Record<string, unknown>;
}

export interface UpdateOrderRequest {
  customerName?: string;
  customerPhone?: string;
  address?: string;
  notes?: string;
  extraFields?: Record<string, unknown>;
  version: number;
}

export interface ChangeOrderStatusRequest {
  status: 'PENDING' | 'IN_PROGRESS' | 'DELIVERED' | 'REJECTED' | 'POSTPONED' | 'RETURNED';
  reasonCode?: string;
  reasonNotes?: string;
  version: number;
}

export interface CreateTripRequest {
  tripNumber: string;
  representativeId: string;
  driverId: string;
  vehicleId: string;
  plannedStartAt?: string;
  notes?: string;
}

export interface AddTripOrderRequest {
  orderId: string;
  sequenceOrder?: number;
}

export interface ChangeTripStatusRequest {
  status: 'DRAFT' | 'PLANNED' | 'ACTIVE' | 'REVIEW' | 'CLOSED' | 'CANCELLED';
  closeExceptionReason?: string;
}

export interface RecordDeliveryEventRequest {
  orderId: string;
  tripId?: string;
  eventType: string;
  deviceEventAt: string;
  deviceSequence: number;
  idempotencyKey: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface RecordDeliveryEventResponse {
  received: true;
  duplicate: boolean;
  eventId?: string;
  isClockSkewed?: boolean;
}

export interface CreateVehicleRequest {
  plateLetters: string;
  plateNumbers: string;
  vehicleType: string;
  modelYear?: number;
  notes?: string;
}

export interface CreateDriverRequest {
  name: string;
  phone: string;
  employeeCode: string;
  licenseNumber?: string;
  notes?: string;
}

export interface CreateRepresentativeRequest {
  userId: string;
  employeeCode: string;
  nationalId?: string;
  hiredAt?: string;
}
