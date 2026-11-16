export type TravelNotificationEvent =
  | 'BOOKING_CONFIRMATION'
  | 'PAYMENT_RECEIVED'
  | 'TICKET_ISSUED'
  | 'ASSISTED_TRAIN_STATUS'
  | 'PAYMENT_FAILED'
  | 'REFUND_INITIATED'
  | 'REFUND_COMPLETED'
  | 'DEPARTURE_REMINDER'
  | 'TRIP_DELAY'
  | 'TRIP_CANCELLATION'
  | 'TERMINAL_PLATFORM_CHANGE';

export interface TravelNotificationContext {
  locale?: 'en' | 'bn';
  customerName?: string;
  bookingReference: string;
  ticketNumber?: string;
  productType?: string;
  productTitle?: string;
  amountBDT?: number;
  refundAmountBDT?: number;
  departureTime?: string;
  departureStation?: string;
  arrivalStation?: string;
  newDepartureTime?: string;
  newPlatformOrTerminal?: string;
  delayMinutes?: number;
  cancellationReason?: string;
  assistedStatus?: 'PENDING_OFFICIAL_BOOKING' | 'PNR_ASSIGNED' | 'UNAVAILABLE_REFUNDED';
  actionUrl?: string;
}

// Re-export from CommonJS implementation for universal client/server/test compatibility
const { renderTravelTemplate: jsRender } = require('./travelNotificationTemplates.js');

export function renderTravelTemplate(
  event: TravelNotificationEvent,
  ctx: TravelNotificationContext
): { subject: string; smsBody: string; emailHtml: string } {
  return jsRender(event, ctx);
}
