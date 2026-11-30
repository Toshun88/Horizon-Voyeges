import { z } from 'zod';

const serverConfigSchema = z
  .object({
    APP_ENV: z.enum(['development', 'sandbox', 'production']).default('development'),
    ALLOW_DEMO_DATA: z
      .string()
      .transform((v) => v === 'true')
      .default('true'),
    APP_BASE_URL: z.string().url().default('http://localhost:3000'),
    DATABASE_URL: z.string().default('file:./dev.db'),
    ADMIN_PASSCODE: z.string().default('horizon2026admin'),
    WEBHOOK_SECRET: z.string().default('horizon_webhook_secret_sandbox_3891'),
    AUTH_SECRET: z.string().default('horizon_auth_session_signing_secret_2026_key'),
    DATA_ENCRYPTION_KEY: z
      .string()
      .min(64, 'DATA_ENCRYPTION_KEY must be at least 64 hex characters (32 bytes)')
      .default(process.env.DATA_ENCRYPTION_KEY || '0'.repeat(64)),
    DATA_ENCRYPTION_KEY_PREVIOUS: z.string().optional().default(''),
    DATA_ENCRYPTION_KEY_VERSION: z.coerce.number().default(1),

    // Google OAuth & CAPTCHA / Bot Protection
    GOOGLE_CLIENT_ID: z.string().optional().default(''),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
    TURNSTILE_SITE_KEY: z.string().optional().default(''),
    TURNSTILE_SECRET_KEY: z.string().optional().default(''),
    ADMIN_IP_ALLOWLIST: z.string().optional().default(''), // comma-separated IPs if enforced
    WELCOME_COUPON_ENABLED: z
      .string()
      .transform((v) => v === 'true')
      .default('true'),

    // Active Provider Selectors
    FLIGHT_PROVIDER: z.enum(['mock', 'amadeus', 'sabre', 'aggregator']).default('mock'),
    HOTEL_PROVIDER: z.enum(['mock', 'hotelbeds', 'custom']).default('mock'),
    BUS_PROVIDER: z.enum(['mock', 'local_inventory']).default('mock'),
    LAUNCH_PROVIDER: z.enum(['mock', 'local_inventory']).default('mock'),
    PAYMENT_PROVIDER: z.enum(['mock', 'sslcommerz']).default('sslcommerz'),
    PAYMENT_GATEWAYS: z.string().default('sslcommerz'),
    PAYMENT_CHANNELS_ENABLED: z
      .string()
      .default('bkash,nagad,rocket,upay,visa,mastercard,amex,nexus,internet_banking,emi,sslcommerz'),
    NOTIFICATION_PROVIDER: z.enum(['mock', 'smtp']).default('mock'),
    SMS_PROVIDER: z.enum(['mock', 'bangladesh_sms']).default('mock'),

    // AI Travel Planner Configuration & Guardrails
    AI_PLANNER_ENABLED: z
      .string()
      .transform((v) => v === 'true')
      .default('true'),
    AI_PROVIDER: z.enum(['mock', 'gemini', 'anthropic', 'openai']).default('mock'),
    AI_DAILY_TOKEN_LIMIT_USER: z.coerce.number().default(250000),
    AI_DAILY_TOKEN_LIMIT_ANON: z.coerce.number().default(75000),
    AI_MONTHLY_BUDGET_BDT: z.coerce.number().default(20000),
    GEMINI_API_KEY: z.string().optional().default(''),
    GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
    ANTHROPIC_API_KEY: z.string().optional().default(''),
    OPENAI_API_KEY: z.string().optional().default(''),

    // SSLCommerz Credentials
    SSLCOMMERZ_STORE_ID: z.string().optional().default('horizonvoyageslive'),
    SSLCOMMERZ_STORE_PASSWORD: z.string().optional().default('horizon@2026'),
    SSLCOMMERZ_IS_LIVE: z
      .string()
      .transform((v) => v === 'true')
      .default('false'),

    // bKash Credentials
    BKASH_APP_KEY: z.string().optional().default('sandbox_bkash_app_key_horizon'),
    BKASH_APP_SECRET: z.string().optional().default('sandbox_bkash_app_secret_horizon'),
    BKASH_USERNAME: z.string().optional().default('sandbox_bkash_user'),
    BKASH_PASSWORD: z.string().optional().default('sandbox_bkash_pass'),
    BKASH_BASE_URL: z
      .string()
      .default('https://tokenized.sandbox.bka.sh/v1.2.0-beta'),

    // Nagad Credentials
    NAGAD_MERCHANT_ID: z.string().optional().default('683002007104225'),
    NAGAD_PUBLIC_KEY: z.string().optional().default(''),
    NAGAD_PRIVATE_KEY: z.string().optional().default(''),
    NAGAD_BASE_URL: z
      .string()
      .default('http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs'),

    // Flight API (Amadeus / Sabre)
    FLIGHT_API_KEY: z.string().optional().default('sandbox_amadeus_client_id'),
    FLIGHT_API_SECRET: z.string().optional().default('sandbox_amadeus_client_secret'),
    FLIGHT_BASE_URL: z.string().default('https://test.api.amadeus.com'),

    // Hotel API (Hotelbeds)
    HOTEL_API_KEY: z.string().optional().default('sandbox_hotelbeds_api_key'),
    HOTEL_API_SECRET: z.string().optional().default('sandbox_hotelbeds_secret'),
    HOTEL_BASE_URL: z.string().default('https://api.test.hotelbeds.com'),

    // SMTP Notifications
    SMTP_HOST: z.string().optional().default('smtp.mailtrap.io'),
    SMTP_PORT: z.coerce.number().default(587),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASSWORD: z.string().optional().default(''),
    SMTP_FROM_EMAIL: z.string().default('no-reply@horizonvoyages.com'),
    SMTP_SECURE: z
      .string()
      .transform((v) => v === 'true')
      .default('false'),

    // Bangladeshi SMS Gateway
    SMS_API_KEY: z.string().optional().default('sandbox_sms_token_bd'),
    SMS_SENDER_ID: z.string().default('HorizonOTA'),
    SMS_BASE_URL: z.string().default('https://api.smsnet24.com/v1/sms/send'),

    // Markup Engine & Booking Time Limits
    DOMESTIC_FLIGHT_MARKUP_PERCENT: z.coerce.number().default(3), // 3% markup
    INTL_FLIGHT_MARKUP_PERCENT: z.coerce.number().default(2.5),
    FLIGHT_SERVICE_FEE_BDT: z.coerce.number().default(150),
    BOOKING_HOLD_TIMEOUT_MINUTES: z.coerce.number().default(30), // auto-cancel unpaid bookings after 30 mins
  })
  .superRefine((data, ctx) => {
    // If Amadeus is active in non-mock, check credentials
    if (data.FLIGHT_PROVIDER === 'amadeus' && data.APP_ENV === 'production') {
      if (!data.FLIGHT_API_KEY || data.FLIGHT_API_KEY.includes('sandbox')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'FLIGHT_API_KEY must be a valid live key when FLIGHT_PROVIDER=amadeus in production',
          path: ['FLIGHT_API_KEY'],
        });
      }
    }

    // If SSLCommerz is active in production
    if (data.PAYMENT_GATEWAYS.includes('sslcommerz') && data.APP_ENV === 'production') {
      if (!data.SSLCOMMERZ_STORE_ID || data.SSLCOMMERZ_STORE_ID.includes('live') === false) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'SSLCOMMERZ_STORE_ID is required for production SSLCommerz gateway',
          path: ['SSLCOMMERZ_STORE_ID'],
        });
      }
    }
  });

export type ServerConfig = z.infer<typeof serverConfigSchema>;

let cachedConfig: ServerConfig | null = null;

export function getServerConfig(): ServerConfig {
  if (cachedConfig) return cachedConfig;

  const result = serverConfigSchema.safeParse(process.env);
  if (!result.success) {
    const errorDetails = result.error.errors
      .map((e) => `[${e.path.join('.')}]: ${e.message}`)
      .join('\n');
    console.error('CRITICAL: Server configuration validation failed:\n' + errorDetails);
    throw new Error('Server configuration validation failed:\n' + errorDetails);
  }

  cachedConfig = result.data;
  return cachedConfig;
}
