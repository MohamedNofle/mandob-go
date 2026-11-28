export enum DomainEventType {
  ORDER_CREATED = 'order.created',
  ORDER_UPDATED = 'order.updated',
  ORDER_STATUS_CHANGED = 'order.status_changed',
  TRIP_CREATED = 'trip.created',
  TRIP_STARTED = 'trip.started',
  TRIP_CLOSED = 'trip.closed',
  DELIVERY_RECORDED = 'delivery.recorded',
  DEVICE_ACTIVATED = 'device.activated',
  DEVICE_REVOKED = 'device.revoked',
}

export interface DomainEvent<TPayload = Record<string, unknown>> {
  eventId: string;
  eventType: DomainEventType;
  occurredAt: string;
  actorId?: string;
  payload: TPayload;
}
