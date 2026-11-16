import prisma from '@/lib/prisma';
import crypto from 'crypto';

export interface MaskedCustomerProfile {
  id: string;
  name: string;
  primaryPhone: string;
  maskedPhone: string;
  primaryEmail: string;
  maskedEmail: string;
  maskedNid: string;
  maskedPassport: string;
  isVip: boolean;
  preferredChannel: string;
  language: string;
  lifetimeValuePaisa: number;
  totalBookingsCount: number;
  consentMarketing: boolean;
}

export class CrmService {
  /**
   * Normalizes Bangladeshi phone numbers to E.164 (+8801XXXXXXXXX)
   */
  public static normalizePhone(phone: string): string {
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+880')) return cleaned;
    if (cleaned.startsWith('880')) return `+${cleaned}`;
    if (cleaned.startsWith('01')) return `+88${cleaned}`;
    if (cleaned.startsWith('1')) return `+880${cleaned}`;
    return cleaned;
  }

  /**
   * Masks sensitive PII for display
   */
  public static maskNid(nid: string | null | undefined): string {
    if (!nid) return 'N/A';
    if (nid.length <= 4) return '****';
    return `${nid.slice(0, 3)}${'*'.repeat(Math.max(4, nid.length - 3))}`;
  }

  public static maskPassport(passport: string | null | undefined): string {
    if (!passport) return 'N/A';
    if (passport.length <= 4) return '****';
    return `${passport.slice(0, 2)}****${passport.slice(-2)}`;
  }

  public static maskPhone(phone: string | null | undefined): string {
    if (!phone) return 'N/A';
    if (phone.length < 8) return '****';
    return `${phone.slice(0, 6)}****${phone.slice(-4)}`;
  }

  public static maskEmail(email: string | null | undefined): string {
    if (!email || !email.includes('@')) return 'N/A';
    const [user, domain] = email.split('@');
    if (user.length <= 2) return `*@${domain}`;
    return `${user[0]}${'*'.repeat(Math.min(5, user.length - 2))}${user.slice(-1)}@${domain}`;
  }

  /**
   * Interpolates template variables e.g. {{customer_name}}
   */
  public static interpolateTemplate(template: string, vars: Record<string, any>): string {
    let result = template;
    for (const [key, value] of Object.entries(vars)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, value != null ? String(value) : '');
    }
    return result;
  }

  /**
   * Automatically resolves or creates a unified Customer identity
   * by phone, email, or booking reference.
   */
  public static async findOrCreateCustomer(params: {
    name?: string;
    phone?: string;
    email?: string;
    bookingRef?: string;
    source?: string;
  }): Promise<{ customer: any; isNew: boolean }> {
    const normalizedPhone = params.phone ? this.normalizePhone(params.phone) : null;
    const cleanEmail = params.email ? params.email.trim().toLowerCase() : null;

    // 1. Try finding by phone
    if (normalizedPhone) {
      const existing = await prisma.customer.findFirst({
        where: { primaryPhone: normalizedPhone },
        include: { contactMethods: true },
      });
      if (existing) return { customer: existing, isNew: false };
    }

    // 2. Try finding by email
    if (cleanEmail) {
      const existing = await prisma.customer.findFirst({
        where: { primaryEmail: cleanEmail },
        include: { contactMethods: true },
      });
      if (existing) return { customer: existing, isNew: false };
    }

    // 3. Try finding via booking reference
    if (params.bookingRef) {
      const booking = await prisma.booking.findUnique({
        where: { bookingReference: params.bookingRef },
      });
      if (booking) {
        const bookingPhone = this.normalizePhone(booking.guestPhone);
        const existing = await prisma.customer.findFirst({
          where: {
            OR: [
              { primaryPhone: bookingPhone },
              { primaryEmail: booking.guestEmail.toLowerCase() },
            ],
          },
          include: { contactMethods: true },
        });
        if (existing) return { customer: existing, isNew: false };

        // Create new customer from booking
        const newCust = await prisma.customer.create({
          data: {
            name: booking.guestName,
            primaryPhone: bookingPhone,
            primaryEmail: booking.guestEmail.toLowerCase(),
            consentSource: params.source || 'BOOKING',
            totalBookingsCount: 1,
            lifetimeValuePaisa: BigInt(booking.totalAmountPaisa || booking.totalAmount * 100),
            contactMethods: {
              create: [
                { type: 'PHONE', value: bookingPhone, isPrimary: true, isVerified: true },
                { type: 'EMAIL', value: booking.guestEmail.toLowerCase(), isPrimary: true, isVerified: true },
              ],
            },
          },
          include: { contactMethods: true },
        });
        return { customer: newCust, isNew: true };
      }
    }

    // 4. Create new customer record
    const createdName = params.name || (normalizedPhone ? `Guest (${normalizedPhone.slice(-4)})` : 'Walk-in Traveler');
    const newCustomer = await prisma.customer.create({
      data: {
        name: createdName,
        primaryPhone: normalizedPhone,
        primaryEmail: cleanEmail,
        consentSource: params.source || 'OMNICHANNEL_INBOUND',
        contactMethods: {
          create: [
            ...(normalizedPhone ? [{ type: 'PHONE', value: normalizedPhone, isPrimary: true }] : []),
            ...(cleanEmail ? [{ type: 'EMAIL', value: cleanEmail, isPrimary: !normalizedPhone }] : []),
          ],
        },
      },
      include: { contactMethods: true },
    });

    return { customer: newCustomer, isNew: true };
  }

  /**
   * Logs access to unmasked customer PII for security compliance (Non-Negotiable Rule 1)
   */
  public static async auditPiiAccess(params: {
    staffId: string;
    staffName: string;
    customerId: string;
    reason: string;
    ipAddress?: string;
  }): Promise<void> {
    await prisma.auditLog.create({
      data: {
        userId: params.staffId,
        actor: 'STAFF',
        action: 'PII_ACCESS',
        entityType: 'CUSTOMER',
        entityId: params.customerId,
        severity: 'WARN',
        ipAddress: params.ipAddress || '127.0.0.1',
        detailsJson: JSON.stringify({
          staffName: params.staffName,
          accessReason: params.reason,
          timestamp: new Date().toISOString(),
        }),
      },
    });
  }

  /**
   * Computes authentic CSAT and NPS metrics strictly from real SurveyResponse rows
   * (Non-Negotiable Rule 2 - No fabricated data)
   */
  public static calculateCsatNps(surveys: Array<{ csatScore: number; npsScore?: number | null }>): {
    totalResponses: number;
    csatPercentage: number;
    csatAverage: number;
    npsScore: number;
    promoterCount: number;
    passiveCount: number;
    detractorCount: number;
  } {
    if (!surveys || surveys.length === 0) {
      return {
        totalResponses: 0,
        csatPercentage: 0,
        csatAverage: 0,
        npsScore: 0,
        promoterCount: 0,
        passiveCount: 0,
        detractorCount: 0,
      };
    }

    const total = surveys.length;
    let positiveCsat = 0;
    let sumCsat = 0;
    let promoters = 0;
    let passives = 0;
    let detractors = 0;
    let npsRatedCount = 0;

    for (const s of surveys) {
      sumCsat += s.csatScore;
      if (s.csatScore >= 4) {
        positiveCsat++;
      }

      if (s.npsScore != null && !isNaN(s.npsScore)) {
        npsRatedCount++;
        if (s.npsScore >= 9) promoters++;
        else if (s.npsScore >= 7) passives++;
        else detractors++;
      }
    }

    const csatPercentage = Math.round((positiveCsat / total) * 100);
    const csatAverage = parseFloat((sumCsat / total).toFixed(2));
    const npsScore = npsRatedCount > 0 ? Math.round(((promoters - detractors) / npsRatedCount) * 100) : 0;

    return {
      totalResponses: total,
      csatPercentage,
      csatAverage,
      npsScore,
      promoterCount: promoters,
      passiveCount: passives,
      detractorCount: detractors,
    };
  }

  /**
   * Enforces Non-Negotiable Rule 3:
   * Rejects marketing messages if consentMarketing is false.
   */
  public static validateMarketingConsent(customer: {
    consentMarketing: boolean;
    unsubscribeToken?: string | null;
  }): { allowed: boolean; reason?: string; unsubscribeUrl?: string } {
    if (!customer.consentMarketing) {
      return {
        allowed: false,
        reason: 'Customer has not provided recorded consent for marketing broadcasts.',
      };
    }

    const token = customer.unsubscribeToken || 'global';
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://horizonvoyages.com';
    const unsubscribeUrl = `${baseUrl}/unsubscribe?token=${token}`;

    return {
      allowed: true,
      unsubscribeUrl,
    };
  }
}
