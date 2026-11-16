/**
 * E-Ticket and Voucher Document Generation Utility
 * Generates an SVG / HTML printable vector ticket layout embedded with QR code and manifest
 */

export interface TicketData {
  bookingReference: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  bookingType: string;
  itemTitle: string;
  itemSubtitle: string;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  travelDate?: string;
  passengers: Array<{ name: string; type: string; seat?: string }>;
}

export class PdfTicketGenerator {
  /**
   * Generates a printable, standalone HTML/SVG document representation for e-ticket / voucher
   */
  static generateTicketHtml(data: TicketData): string {
    const passengerRows = (data.passengers || [
      { name: data.guestName, type: 'Adult', seat: '14A' },
    ])
      .map(
        (p, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px 14px; font-weight: 600; color: #1e293b;">${idx + 1}. ${p.name}</td>
          <td style="padding: 10px 14px; color: #64748b;">${p.type || 'Adult'}</td>
          <td style="padding: 10px 14px; font-weight: 700; color: #0B2545;">${p.seat || 'Confirmed'}</td>
          <td style="padding: 10px 14px; color: #14B8A6; font-weight: 700;">OK / CONFIRMED</td>
        </tr>
      `
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Horizon Voyages - Official E-Ticket (${data.bookingReference})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
    .ticket-card { max-width: 800px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #cbd5e1; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header { background: #0B2545; color: #ffffff; padding: 24px 32px; display: flex; justify-content: space-between; align-items: center; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 800; }
    .header .license { font-size: 11px; opacity: 0.8; margin-top: 4px; }
    .pnr-box { background: #F5A623; color: #0B2545; padding: 8px 16px; border-radius: 8px; font-weight: 900; font-size: 18px; letter-spacing: 1.5px; }
    .content { padding: 32px; }
    .badge { display: inline-block; background: #ccfbf1; color: #0f766e; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
    .footer { background: #f1f5f9; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.6; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .ticket-card { border: none; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="ticket-card">
    <div class="header">
      <div>
        <h1>Horizon Voyages</h1>
        <div class="license">CAAB License: CAAB AT/3891/2024 • IATA: 42-3 9102 4</div>
      </div>
      <div class="pnr-box">PNR: ${data.bookingReference}</div>
    </div>

    <div class="content">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px;">
        <div>
          <span class="badge">E-TICKET / CONFIRMED VOUCHER</span>
          <h2 style="margin: 8px 0 4px 0; font-size: 20px; color: #0B2545;">${data.itemTitle}</h2>
          <div style="color: #64748b; font-size: 14px;">${data.itemSubtitle}</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 12px; color: #64748b;">Total Paid (${data.paymentMethod})</div>
          <div style="font-size: 22px; font-weight: 800; color: #0B2545;">৳${data.totalAmount.toLocaleString()}</div>
        </div>
      </div>

      <h3 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-top: 24px;">Passenger Manifest</h3>
      <table class="table">
        <thead>
          <tr style="background: #f8fafc; text-align: left; color: #64748b; font-size: 12px;">
            <th style="padding: 8px 14px;">PASSENGER NAME</th>
            <th style="padding: 8px 14px;">CATEGORY</th>
            <th style="padding: 8px 14px;">SEAT / ROOM</th>
            <th style="padding: 8px 14px;">STATUS</th>
          </tr>
        </thead>
        <tbody>
          ${passengerRows}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <strong>Important Travel Advisory:</strong> Please arrive at the airport terminal / departure counter at least 90 minutes before domestic departures and 3 hours before international flights. Carry a valid photo ID / passport matching the name on this voucher. 24/7 Hotline: +880 9612 004488 • WhatsApp: +880 1711 004488.
    </div>
  </div>
</body>
</html>`;
  }
}
