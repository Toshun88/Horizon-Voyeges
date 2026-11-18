import { z } from 'zod';

// ============================================================================
// TRAVELER & TRIP INTAKE SCHEMAS
// ============================================================================

export const TravelerPartySchema = z.object({
  adults: z.number().int().min(1).default(1),
  children: z.number().int().min(0).default(0),
  infants: z.number().int().min(0).default(0),
});

export type TravelerParty = z.infer<typeof TravelerPartySchema>;

export const TripTypeEnum = z.enum([
  'leisure',
  'family',
  'honeymoon',
  'adventure',
  'business',
  'hajj_umrah',
  'solo',
  'cultural',
]);
export type TripType = z.infer<typeof TripTypeEnum>;

export const TripPaceEnum = z.enum(['relaxed', 'moderate', 'fast_paced']);
export type TripPace = z.infer<typeof TripPaceEnum>;

export const TransportPreferenceEnum = z.enum(['flight', 'train', 'bus', 'launch', 'any']);
export type TransportPreference = z.infer<typeof TransportPreferenceEnum>;

export const HotelStarLevelEnum = z.enum(['3_star', '4_star', '5_star', 'boutique', 'budget', 'any']);
export type HotelStarLevel = z.infer<typeof HotelStarLevelEnum>;

export const PlannerFormInputSchema = z.object({
  destination: z.string().trim().min(1, 'Destination is required or select "suggest"'),
  origin: z.string().trim().default('Dhaka'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  durationDays: z.number().int().min(1).max(30).default(3),
  flexibleMonth: z.string().optional(),
  travelers: TravelerPartySchema.default({ adults: 1, children: 0, infants: 0 }),
  budgetMinBDT: z.number().int().min(0).default(15000),
  budgetMaxBDT: z.number().int().min(1000).default(45000),
  tripType: TripTypeEnum.default('leisure'),
  pace: TripPaceEnum.default('moderate'),
  interests: z.array(z.string()).default([]), // e.g. ["beach", "food", "photography", "history"]
  preferredTransport: TransportPreferenceEnum.default('any'),
  hotelStarLevel: HotelStarLevelEnum.default('any'),
  dietaryNeeds: z.string().trim().default(''), // e.g. "Halal food only", "Vegetarian"
  accessibilityNeeds: z.string().trim().default(''), // e.g. "Wheelchair accessible", "Senior friendly"
  currency: z.enum(['BDT', 'USD']).default('BDT'),
  language: z.enum(['en', 'bn']).default('en'),
});

export type PlannerFormInput = z.infer<typeof PlannerFormInputSchema>;

// ============================================================================
// STRUCTURED ITINERARY SCHEMAS
// ============================================================================

export const TimeSlotEnum = z.enum(['morning', 'afternoon', 'evening', 'night']);
export type TimeSlot = z.infer<typeof TimeSlotEnum>;

export const ActivitySchema = z.object({
  id: z.string(),
  timeSlot: TimeSlotEnum,
  timeRange: z.string().optional(), // e.g. "09:00 AM - 11:30 AM"
  title: z.string(),
  description: z.string(),
  location: z.string(),
  durationMinutes: z.number().int().positive().default(90),
  approxCostBDT: z.number().int().min(0).default(0),
  category: z.enum(['sightseeing', 'meal', 'travel', 'relaxation', 'adventure', 'shopping', 'cultural']),
  dietaryNotes: z.string().optional(),
  accessibilityNotes: z.string().optional(),
  alternativeActivity: z.string().optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const TransportLegSchema = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  mode: z.enum(['flight', 'train', 'bus', 'launch', 'taxi', 'cng', 'walking', 'ferry', 'speedboat']),
  durationMinutes: z.number().int().positive(),
  approxCostBDT: z.number().int().min(0),
  operatorSuggestion: z.string().optional(), // e.g. "Biman Bangladesh", "Green Line", "Subarna Express"
  notes: z.string().optional(),
});
export type TransportLeg = z.infer<typeof TransportLegSchema>;

export const DayPlanSchema = z.object({
  dayNumber: z.number().int().min(1),
  date: z.string().optional(), // YYYY-MM-DD if fixed dates provided
  theme: z.string(), // e.g. "Coastal Exploration & Sunset at Inani"
  summary: z.string(),
  activities: z.array(ActivitySchema).min(1),
  travelLegs: z.array(TransportLegSchema).default([]),
  mealsIncluded: z.array(z.string()).default([]), // e.g. ["Breakfast at Hotel", "Fresh Seafood Lunch at Laboni Beach"]
  freeTimeNotice: z.string().optional(),
  dayBudgetBDT: z.number().int().min(0),
});
export type DayPlan = z.infer<typeof DayPlanSchema>;

export const BudgetCategoryBreakdownSchema = z.object({
  transportBDT: z.number().int().min(0),
  accommodationBDT: z.number().int().min(0),
  activitiesBDT: z.number().int().min(0),
  mealsBDT: z.number().int().min(0),
  contingencyAndFeesBDT: z.number().int().min(0),
  totalBDT: z.number().int().min(0),
  perPersonBDT: z.number().int().min(0),
  totalUSD: z.number().min(0),
  perPersonUSD: z.number().min(0),
  exchangeRateBDTPerUSD: z.number().default(122.5),
});
export type BudgetCategoryBreakdown = z.infer<typeof BudgetCategoryBreakdownSchema>;

export const PracticalInfoSchema = z.object({
  destinationName: z.string(),
  bestTimeToVisit: z.string(),
  weatherSummary: z.string(),
  localTransportTips: z.string(),
  safetyNotes: z.string(),
  visaAndDocuments: z.object({
    requiresVisa: z.boolean(),
    visaType: z.string(), // e.g. "No Visa (Domestic BD)", "Visa on Arrival", "E-Visa"
    documentChecklist: z.array(z.string()),
    officialPortalUrl: z.string().optional(),
    officialDisclaimer: z.string(),
  }),
  currencyAndPlug: z.object({
    localCurrency: z.string(),
    approxExchangeRate: z.string(),
    powerPlugType: z.string(), // e.g. "Type C, D, G (220V/50Hz)"
    cardAcceptance: z.string(), // e.g. "bKash & cash widely accepted"
  }),
  festivalAndPeakWarnings: z.string().optional(),
  isVerifiedData: z.boolean().default(true),
  officialSourceCitation: z.string(),
});
export type PracticalInfo = z.infer<typeof PracticalInfoSchema>;

export const RealOptionSchema = z.object({
  id: z.string(),
  productType: z.enum(['FLIGHT', 'HOTEL', 'BUS', 'LAUNCH', 'TRAIN', 'PACKAGE']),
  title: z.string(),
  supplierReference: z.string(),
  subtitle: z.string().optional(),
  origin: z.string().optional(),
  destination: z.string().optional(),
  operator: z.string().optional(),
  departureTime: z.string().optional(),
  arrivalTime: z.string().optional(),
  rating: z.number().optional(),
  priceBDT: z.number().int().positive(),
  pricePaisa: z.number().int().positive(),
  currency: z.literal('BDT').default('BDT'),
  source: z.string(), // e.g. "Amadeus GDS", "Hotelbeds", "Bangladesh Railway Official", "BIWTA"
  fetchedAt: z.string(), // ISO string
  expiresAt: z.string(),
  isAvailable: z.boolean().default(true),
  availabilityNote: z.string().default('Real-time seat / room hold upon booking step'),
  bookingActionPayload: z.record(z.any()),
});
export type RealOption = z.infer<typeof RealOptionSchema>;

export const DestinationSuggestionSchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string(),
  image: z.string(),
  tagline: z.string(),
  matchScore: z.number().min(0).max(100),
  reasonForSuggestion: z.string(),
  estimatedCostPerPersonBDT: z.number().int(),
  visaRequirement: z.string(),
  bestMonth: z.string(),
  isDomestic: z.boolean().default(true),
});
export type DestinationSuggestion = z.infer<typeof DestinationSuggestionSchema>;

export const PlanDiffSchema = z.object({
  summary: z.string(),
  changedDays: z.array(z.number().int()),
  addedActivitiesCount: z.number().int().default(0),
  removedActivitiesCount: z.number().int().default(0),
  costDifferenceBDT: z.number().int().default(0), // negative means cheaper, positive means more expensive
  previousTotalBDT: z.number().int(),
  newTotalBDT: z.number().int(),
});
export type PlanDiff = z.infer<typeof PlanDiffSchema>;

export const TripPlanSchema = z.object({
  id: z.string(),
  title: z.string(),
  destinationSummary: z.string(),
  origin: z.string().default('Dhaka'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  durationDays: z.number().int().min(1),
  durationNights: z.number().int().min(0),
  travelers: TravelerPartySchema,
  currency: z.enum(['BDT', 'USD']).default('BDT'),
  budget: BudgetCategoryBreakdownSchema,
  days: z.array(DayPlanSchema).min(1),
  realOptions: z.array(RealOptionSchema).default([]),
  practicalInfo: PracticalInfoSchema,
  alternativeSuggestions: z.array(z.string()).default([]),
  honestDisclaimer: z.string().default(
    'AI-generated suggestion. Prices and availability are confirmed at booking. Official visa regulations apply.'
  ),
  versionNumber: z.number().int().default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TripPlan = z.infer<typeof TripPlanSchema>;
