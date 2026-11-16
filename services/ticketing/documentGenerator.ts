import prisma from '@/lib/prisma';
import crypto from 'crypto';
import { getServerConfig } from '@/lib/serverConfig';

export interface GeneratedDocumentResult {
  ticketId: string;
  ticketNumber: string;
  documentId: string;
  documentType: string;
  verificationCode: string;
  qrPayload: string;
  issuerStatement: string;
  watermark: string | null;
  htmlSnapshot: string;
}

export interface IssueDocumentsParams {
  bookingId: string;
  operator?: string;
  customWatermark?: string;
}

export class DocumentGenerator {
  /**
   * Generate sequential fiscal year invoice number e.g. "INV-2026-00001"
   */
  static async generateInvoice(bookingId: string): Promise<any> {
    const fiscalYear = new Date().getFullYear().toString();

    // Find highest sequence number for this fiscal year
    const lastInvoice = await prisma.invoice.findFirst({
      where: { fiscalYear },
      orderBy: { sequenceNumber: 'desc' },
    });

    const sequenceNumber = (lastInvoice?.sequenceNumber || 0) + 1;
    const seqPadded = sequenceNumber.toString().padStart(5, '0');
    const invoiceNumber = `INV-${fiscalYear}-${seqPadded}`;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new Error(`Booking ${bookingId} not found`);
    }

    const subtotalPaisa = booking.totalAmountPaisa > 0 ? booking.totalAmountPaisa : Math.round(booking.totalAmount * 100);
    const vatPaisa = Math.round(booking.taxAmount * 100);
    const discountPaisa = Math.round(booking.discountAmount * 100);
    const gatewayFeePaisa = booking.gatewayFeePaisa > 0 ? booking.gatewayFeePaisa : Math.round(booking.convenienceFee * 100);

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        bookingId,
        fiscalYear,
        sequenceNumber,
        customerName: booking.guestName,
        customerEmail: booking.guestEmail,
        customerPhone: booking.guestPhone,
        subtotalPaisa,
        vatPaisa,
        serviceFeePaisa: gatewayFeePaisa,
        discountPaisa,
        gatewayFeePaisa,
        totalPaisa: subtotalPaisa,
        status: booking.status === 'PAID' || booking.status === 'CONFIRMED' ? 'PAID' : 'ISSUED',
      },
    });

    return invoice;
  }

  /**
   * Issues multi-product ticket or voucher for a booking with full compliance.
   */
  static async issueDocuments(params: IssueDocumentsParams): Promise<GeneratedDocumentResult> {
    const { bookingId, operator = 'SYSTEM', customWatermark } = params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        items: true,
        payments: true,
      },
    });

    if (!booking) {
      throw new Error(`Booking ${bookingId} not found`);
    }

    const config = getServerConfig();
    const appBaseUrl = config.APP_BASE_URL || 'https://horizonvoyages.com';

    // Parse booking items metadata
    let firstItemData: any = {};
    let travelersData: any[] = [];
    if (booking.items && booking.items[0]?.detailsJson) {
      try {
        const parsed = JSON.parse(booking.items[0].detailsJson);
        firstItemData = parsed.item || {};
        travelersData = parsed.travelers || [];
      } catch (e) {
        firstItemData = {};
      }
    }

    const passengerNames = travelersData.length > 0
      ? travelersData.map((t: any) => `${t.title || 'MR'} ${t.firstName} ${t.lastName}`.trim())
      : [booking.guestName];

    // Determine Product Attributes
    const type = booking.bookingType.toUpperCase();
    let productType = type;
    let issuerType = 'OPERATOR_ISSUED';
    let issuerName = 'Horizon Voyages';
    let productTitle = booking.items[0]?.title || `${type} Booking`;
    let documentType = 'TICKET';
    let issuerStatement = '';
    let watermark: string | null = customWatermark || null;
    let initialStatus = 'ISSUED';

    const trainMode = (process.env.TRAIN_BOOKING_MODE || 'assisted').toLowerCase();

    switch (type) {
      case 'BUS':
        documentType = 'TICKET';
        issuerType = 'OPERATOR_ISSUED';
        issuerName = firstItemData.operator || firstItemData.trip?.operator || 'Hanif Enterprise';
        productTitle = `${issuerName} - ${firstItemData.coachType || 'AC Bus'}`;
        issuerStatement = `Official Bus E-Ticket issued by ${issuerName}. Valid for travel upon showing SMS/QR at boarding counter.`;
        break;

      case 'LAUNCH':
        documentType = 'TICKET';
        issuerType = 'OPERATOR_ISSUED';
        issuerName = firstItemData.operator || firstItemData.trip?.operator || 'MV Sundarban-10';
        productTitle = `${issuerName} - ${firstItemData.coachType || 'River Vessel Cabin'}`;
        issuerStatement = `Official River Vessel Boarding Pass registered with BIWTA Sadarghat Inland Port.`;
        break;

      case 'TRAIN':
        if (trainMode === 'assisted') {
          documentType = 'RECEIPT';
          issuerType = 'ASSISTED_RECEIPT';
          issuerName = 'Bangladesh Railway (Assisted Concierge)';
          productTitle = `${firstItemData.trainName || 'Intercity Express'} (#${firstItemData.trainNumber || 'BR'})`;
          issuerStatement = `Booking Receipt & Concierge Request. Official Bangladesh Railway ticket will be issued by authorized agent.`;
          watermark = watermark || 'PENDING OFFICIAL ISSUANCE';
          initialStatus = 'PENDING_OFFICIAL_ISSUANCE';
        } else {
          documentType = 'TICKET';
          issuerType = 'OPERATOR_ISSUED';
          issuerName = 'Bangladesh Railway';
          productTitle = `${firstItemData.trainName || 'Intercity Express'} (#${firstItemData.trainNumber || 'BR'})`;
          issuerStatement = `Official E-Ticket issued by Bangladesh Railway (e-ticket.railway.gov.bd).`;
        }
        break;

      case 'FLIGHT':
        documentType = 'TICKET';
        issuerType = 'OPERATOR_ISSUED';
        issuerName = firstItemData.airlineName || 'Biman Bangladesh Airlines';
        productTitle = `Flight ${firstItemData.flightNumber || 'BG'} (${firstItemData.fromCity || 'DAC'} to ${firstItemData.toCity || 'CXB'})`;
        issuerStatement = `Electronic Ticket Passenger Itinerary & Receipt issued under IATA passenger conventions.`;
        break;

      case 'HOTEL':
        documentType = 'VOUCHER';
        issuerType = 'SUPPLIER_VOUCHER';
        issuerName = firstItemData.hotel?.name || firstItemData.name || 'Hotel Partner';
        productTitle = `${issuerName} - ${firstItemData.room?.name || 'Deluxe Room'}`;
        issuerStatement = `Guaranteed Accommodation Voucher. Present this voucher at hotel reception upon check-in.`;
        break;

      case 'PACKAGE':
        documentType = 'VOUCHER';
        issuerType = 'AGENCY_CONFIRMATION';
        issuerName = 'Horizon Voyages Tour Operations';
        productTitle = firstItemData.title || 'Holiday Package';
        issuerStatement = `Confirmed Holiday Package Itinerary & Service Voucher issued by Horizon Voyages Ltd.`;
        break;

      case 'VISA':
        documentType = 'RECEIPT';
        issuerType = 'AGENCY_CONFIRMATION';
        issuerName = 'Horizon Voyages Visa Concierge';
        productTitle = `Visa Facilitation Service - ${firstItemData.country || 'Destination'}`;
        issuerStatement = `Official Visa Facilitation Receipt & Embassy Document Checklist.`;
        break;

      default:
        documentType = 'RECEIPT';
        issuerType = 'AGENCY_CONFIRMATION';
        issuerName = 'Horizon Voyages Limited';
        productTitle = 'Travel & Hospitality Services';
        issuerStatement = `Service Confirmation and Payment Receipt.`;
        break;
    }

    if (booking.status === 'CANCELLED') {
      watermark = 'CANCELLED';
      initialStatus = 'CANCELLED';
    } else if (booking.status === 'REFUNDED') {
      watermark = 'REFUNDED';
      initialStatus = 'VOIDED';
    }

    // Ticket Number
    const ticketSeq = Math.floor(100000 + Math.random() * 900000);
    const ticketNumber = `TKT-${new Date().getFullYear()}-${ticketSeq}`;

    // Secure Verification Code (8-char alphanumeric hex)
    const verificationCode = `HV-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const qrPayload = `${appBaseUrl}/verify/${verificationCode}`;

    // Render HTML Snapshot for Print / Thermal / PDF
    const htmlSnapshot = this.renderTicketHtml({
      ticketNumber,
      verificationCode,
      bookingReference: booking.bookingReference,
      documentType,
      issuerName,
      issuerStatement,
      productTitle,
      productType,
      passengers: passengerNames,
      bookingDate: booking.createdAt.toISOString(),
      amountBDT: booking.totalAmount,
      watermark,
      status: initialStatus,
      itemData: firstItemData,
      qrPayload,
    });

    // Check if ticket already exists for booking
    let ticket = await prisma.ticket.findFirst({
      where: { bookingId },
    });

    if (ticket) {
      ticket = await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          productTitle,
          issuerName,
          status: initialStatus,
          passengerNames: JSON.stringify(passengerNames),
          passengerCount: passengerNames.length,
        },
      });
    } else {
      ticket = await prisma.ticket.create({
        data: {
          ticketNumber,
          bookingId,
          productType,
          issuerType,
          issuerName,
          productTitle,
          passengerNames: JSON.stringify(passengerNames),
          passengerCount: passengerNames.length,
          status: initialStatus,
        },
      });
    }

    // Set any previous documents as not current
    await prisma.ticketDocument.updateMany({
      where: { ticketId: ticket.id },
      data: { isCurrent: false },
    });

    // Create current document version
    const document = await prisma.ticketDocument.create({
      data: {
        ticketId: ticket.id,
        documentType,
        documentVersion: 1,
        verificationCode,
        qrPayload,
        issuerStatement,
        watermark,
        htmlSnapshot,
        isCurrent: true,
      },
    });

    return {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      documentId: document.id,
      documentType,
      verificationCode,
      qrPayload,
      issuerStatement,
      watermark,
      htmlSnapshot,
    };
  }

  /**
   * Render high-fidelity, printer-friendly (A4 & 80mm thermal responsive) HTML snapshot
   */
  static renderTicketHtml(data: {
    ticketNumber: string;
    verificationCode: string;
    bookingReference: string;
    documentType: string;
    issuerName: string;
    issuerStatement: string;
    productTitle: string;
    productType: string;
    passengers: string[];
    bookingDate: string;
    amountBDT: number;
    watermark: string | null;
    status: string;
    itemData: any;
    qrPayload: string;
  }): string {
    const formattedDate = new Date(data.bookingDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${data.documentType} - ${data.bookingReference}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 20px;
      line-height: 1.5;
    }
    .ticket-container {
      max-width: 800px;
      margin: 0 auto;
      border: 2px solid #0f172a;
      border-radius: 12px;
      padding: 30px;
      position: relative;
      background: #ffffff;
    }
    .watermark {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-30deg);
      font-size: 54px;
      font-weight: 900;
      color: rgba(225, 29, 72, 0.15);
      text-transform: uppercase;
      letter-spacing: 4px;
      pointer-events: none;
      z-index: 10;
      white-space: nowrap;
      border: 4px dashed rgba(225, 29, 72, 0.2);
      padding: 10px 40px;
      border-radius: 16px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 20px;
      margin-bottom: 25px;
    }
    .brand {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: -0.5px;
      color: #0f172a;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      background: #0f172a;
      color: #ffffff;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 25px;
    }
    .info-box {
      background: #f8fafc;
      padding: 15px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .info-label {
      font-size: 11px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .info-value {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
    }
    .issuer-statement {
      margin-top: 20px;
      padding: 12px;
      background: #f1f5f9;
      border-left: 4px solid #0f172a;
      font-size: 12px;
      color: #334155;
      font-style: italic;
    }
    .footer {
      margin-top: 30px;
      padding-top: 15px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #64748b;
    }
    .qr-box {
      text-align: right;
    }
    .qr-text {
      font-family: monospace;
      font-weight: bold;
      font-size: 12px;
      color: #0f172a;
    }
    @media print {
      body { padding: 0; }
      .ticket-container { border: 1.5px solid #000; }
    }
  </style>
</head>
<body>
  <div class="ticket-container">
    ${data.watermark ? `<div class="watermark">${data.watermark}</div>` : ''}

    <div class="header">
      <div>
        <div class="brand">HORIZON VOYAGES</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Premium Bangladesh Travel & Logistics</div>
      </div>
      <div style="text-align: right;">
        <span class="badge">${data.documentType}</span>
        <div style="font-size: 13px; font-weight: bold; margin-top: 6px;">Ref: ${data.bookingReference}</div>
        <div style="font-size: 11px; color: #64748b;">${data.ticketNumber}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="info-box">
        <div class="info-label">Service / Route</div>
        <div class="info-value">${data.productTitle}</div>
        <div style="font-size: 12px; color: #475569; margin-top: 4px;">Operator: ${data.issuerName}</div>
      </div>
      <div class="info-box">
        <div class="info-label">Status & Verification</div>
        <div class="info-value" style="color: ${data.status === 'PAID' || data.status === 'ISSUED' ? '#059669' : '#d97706'};">${data.status}</div>
        <div style="font-size: 12px; color: #475569; margin-top: 4px;">Security Code: <strong>${data.verificationCode}</strong></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="info-box">
        <div class="info-label">Passenger(s)</div>
        <div class="info-value">${data.passengers.join(', ')}</div>
        <div style="font-size: 12px; color: #475569; margin-top: 4px;">Total Passengers: ${data.passengers.length}</div>
      </div>
      <div class="info-box">
        <div class="info-label">Amount Paid / Reserved</div>
        <div class="info-value">BDT ${data.amountBDT.toLocaleString()}</div>
        <div style="font-size: 12px; color: #475569; margin-top: 4px;">Issued on: ${formattedDate}</div>
      </div>
    </div>

    <div class="issuer-statement">
      <strong>Issuer Statement:</strong> ${data.issuerStatement}
    </div>

    <div class="footer">
      <div>
        Horizon Voyages Ltd. &bull; Helpline: +880 1675-360022 &bull; Support: support@horizonvoyages.com
      </div>
      <div class="qr-box">
        <div class="qr-text">Scan to Verify</div>
        <div style="font-size: 10px; color: #64748b;">${data.qrPayload}</div>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();
  }
}
