import { z } from 'zod';

/**
 * Valid Bangladeshi Mobile Operator Prefixes:
 * 013, 017 (Grameenphone), 014, 019 (Banglalink), 015 (Teletalk), 016 (Airtel), 018 (Robi)
 */
const BD_MOBILE_REGEX = /^\+8801[3-9]\d{8}$/;
const INTL_E164_REGEX = /^\+[1-9]\d{7,14}$/;

export interface PhoneValidationResult {
  valid: boolean;
  e164: string;
  countryCode: string;
  operator?: string;
  error?: string;
}

/**
 * Normalizes Bangladeshi or International phone numbers to E.164 format (+8801XXXXXXXXX).
 * Examples handled:
 * - "01712345678"    -> "+8801712345678"
 * - "1712345678"     -> "+8801712345678"
 * - "8801712345678"  -> "+8801712345678"
 * - "+8801712345678" -> "+8801712345678"
 * - "+447911123456"  -> "+447911123456"
 */
export function normalizePhone(rawPhone: string, defaultCountryCode = '+880'): PhoneValidationResult {
  if (!rawPhone || typeof rawPhone !== 'string') {
    return { valid: false, e164: '', countryCode: defaultCountryCode, error: 'Phone number is required' };
  }

  // Strip spaces, dashes, parentheses
  let cleaned = rawPhone.replace(/[\s\-().]/g, '');

  // Convert leading 00 to +
  if (cleaned.startsWith('00')) {
    cleaned = '+' + cleaned.slice(2);
  }

  if (!cleaned.startsWith('+')) {
    if (defaultCountryCode === '+880' || cleaned.startsWith('880') || cleaned.startsWith('01') || /^1[3-9]\d{8}$/.test(cleaned)) {
      if (cleaned.startsWith('880')) {
        cleaned = '+' + cleaned;
      } else if (cleaned.startsWith('01')) {
        cleaned = '+88' + cleaned;
      } else if (/^1[3-9]\d{8}$/.test(cleaned)) {
        cleaned = '+880' + cleaned;
      } else {
        cleaned = defaultCountryCode + cleaned.replace(/^0+/, '');
      }
    } else {
      cleaned = defaultCountryCode + cleaned.replace(/^0+/, '');
    }
  }

  // Handle accidental +88001...
  if (cleaned.startsWith('+88001')) {
    cleaned = '+8801' + cleaned.slice(6);
  }

  if (cleaned.startsWith('+880')) {
    if (!BD_MOBILE_REGEX.test(cleaned)) {
      return {
        valid: false,
        e164: cleaned,
        countryCode: '+880',
        error: 'Enter a valid 11-digit Bangladesh mobile number (013–019)',
      };
    }

    const prefix = cleaned.slice(4, 6);
    const operatorMap: Record<string, string> = {
      '13': 'Grameenphone',
      '14': 'Banglalink',
      '15': 'Teletalk',
      '16': 'Airtel',
      '17': 'Grameenphone',
      '18': 'Robi',
      '19': 'Banglalink',
    };

    return {
      valid: true,
      e164: cleaned,
      countryCode: '+880',
      operator: operatorMap[prefix] || 'BD Operator',
    };
  }

  if (!INTL_E164_REGEX.test(cleaned)) {
    return {
      valid: false,
      e164: cleaned,
      countryCode: defaultCountryCode,
      error: 'Enter a valid international phone number in E.164 format',
    };
  }

  return {
    valid: true,
    e164: cleaned,
    countryCode: cleaned.slice(0, 3),
  };
}

/**
 * Normalizes email to lowercase and trims whitespace
 */
export function normalizeEmail(rawEmail: string | null | undefined): string {
  if (!rawEmail || typeof rawEmail !== 'string') return '';
  return rawEmail.trim().toLowerCase();
}

/**
 * Validates redirect path to prevent Open Redirect vulnerabilities.
 * Only permits same-origin relative paths starting with a single '/' and no protocol or '//'
 */
export function validateSafeRedirect(rawRedirect: string | null | undefined, fallback = '/account'): string {
  if (!rawRedirect || typeof rawRedirect !== 'string') return fallback;
  const trimmed = rawRedirect.trim();

  // Must start with '/' and NOT '//' or '/\'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  // Block embedded schemes or control characters
  if (/[\r\n\t]/.test(trimmed) || /^[a-zA-Z]+:/.test(trimmed) || trimmed.includes('://')) {
    return fallback;
  }

  return trimmed;
}

export const signupSchema = z.object({
  name: z.string().min(2, 'Full name is required').max(100),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  title: z.enum(['MR', 'MRS', 'MS', 'MSTR', 'MISS']).default('MR'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  dateOfBirth: z.string().optional().or(z.literal('')),
  nationality: z.string().default('Bangladeshi'),
  idType: z.enum(['NID', 'BIRTH_REGISTRATION', 'PASSPORT']).default('NID'),
  nidNumber: z.string().optional().or(z.literal('')),
  passportNumber: z.string().optional().or(z.literal('')),
  passportExpiry: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  countryCode: z.string().default('+880'),
  password: z.string().min(8, 'Password must be at least 8 characters').optional().or(z.literal('')),
  otpCode: z.string().optional().or(z.literal('')),
  signupTicket: z.string().optional().or(z.literal('')),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms of Service and Privacy Policy' }),
  }),
  marketingConsent: z.boolean().default(false),
  preferredLanguage: z.enum(['en', 'bn']).default('en'),
  preferredCurrency: z.enum(['BDT', 'USD']).default('BDT'),
  honeypot: z.string().max(0, 'Bot detected').optional().default(''),
});

export const loginSchema = z.object({
  method: z.enum(['EMAIL', 'PHONE_OTP', 'PASSWORD', 'PHONE_PASSWORD']).default('PASSWORD'),
  identifier: z.string().optional(),
  email: z.string().optional(),
  password: z.string().optional(),
  phone: z.string().optional(),
  countryCode: z.string().default('+880'),
  otpCode: z.string().optional(),
  totpCode: z.string().optional(),
  rememberMe: z.boolean().default(false),
  redirectTo: z.string().optional(),
  honeypot: z.string().max(0).optional().default(''),
});

export const otpRequestSchema = z.object({
  target: z.string().min(3, 'Phone or email is required'),
  countryCode: z.string().default('+880'),
  channel: z.enum(['SMS', 'EMAIL', 'WHATSAPP']).default('SMS'),
  purpose: z
    .enum(['SIGNUP', 'LOGIN', 'RESET_PASSWORD', 'VERIFY_PHONE', 'VERIFY_EMAIL', 'MERGE_BOOKING', 'REAUTH'])
    .default('LOGIN'),
  honeypot: z.string().max(0).optional().default(''),
});

export const travelerSchema = z.object({
  title: z.enum(['MR', 'MRS', 'MS', 'MSTR', 'MISS']).default('MR'),
  firstName: z.string().min(2, 'First name is required').max(60),
  lastName: z.string().min(2, 'Last name is required').max(60),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  nationality: z.string().min(2).default('Bangladeshi'),
  idType: z.enum(['NID', 'BIRTH_REGISTRATION', 'PASSPORT']).default('NID'),
  idNumber: z.string().min(5, 'Valid ID / Passport number is required').max(30),
  passportIssueDate: z.string().optional().or(z.literal('')),
  passportExpiry: z.string().optional().or(z.literal('')),
  issuingCountry: z.string().optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  mealPreference: z.string().optional().or(z.literal('')),
  seatPreference: z.string().optional().or(z.literal('')),
  frequentFlyerAirline: z.string().optional().or(z.literal('')),
  frequentFlyerNumber: z.string().optional().or(z.literal('')),
  relationship: z.enum(['SELF', 'SPOUSE', 'CHILD', 'PARENT', 'COLLEAGUE', 'OTHER']).default('SELF'),
  isDefault: z.boolean().default(false),
  isPrimary: z.boolean().default(false),
});
