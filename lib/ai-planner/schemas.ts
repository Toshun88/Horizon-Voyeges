import { z } from 'zod';

// ============================================================================
// GROUP TOUR INTAKE & PARTY SCHEMAS (UNIVERSITY RAG TOUR, STUDY TOUR, BATCH)
// ============================================================================

export const TravelerPartySchema = z.object({
  adults: z.number().int().min(2, 'Group tours require at least 2 members').max(500).default(30),
  children: z.number().int().min(0).default(0),
  infants: z.number().int().min(0).default(0),
});

export type TravelerParty = z.infer<typeof TravelerPartySchema>;

export const TripTypeEnum = z.enum([
  'university_rag_tour',
  'study_tour',
  'batch_reunion',
  'friends_group',
  'corporate_retreat',
]);
export type TripType = z.infer<typeof TripTypeEnum>;

export const RoomSharingEnum = z.enum(['quad', 'triple', 'twin']);
export type RoomSharing = z.infer<typeof RoomSharingEnum>;

export const TripPaceEnum = z.enum(['relaxed', 'moderate', 'fast_paced']);
export type TripPace = z.infer<typeof TripPaceEnum>;

export const TransportPreferenceEnum = z.enum(['bus', 'train', 'launch', 'flight', 'any']);
export type TransportPreference = z.infer<typeof TransportPreferenceEnum>;

export const HotelStarLevelEnum = z.enum(['budget', '3_star', '4_star', '5_star', 'any']);
export type HotelStarLevel = z.infer<typeof HotelStarLevelEnum>;

export const PlannerFormInputSchema = z.object({
  destination: z.string().trim().min(1, 'Destination is required or select "suggest"'),
  origin: z.string().trim().default('Dhaka'),
  groupName: z.string().trim().max(80).optional().default(''),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  durationDays: z.number().int().min(1).max(14).default(3),
  flexibleMonth: z.string().optional(),
  travelers: TravelerPartySchema.default({ adults: 30, children: 0, infants: 0 }),
  budgetMinBDT: z.number().int().min(0).default(2500),
  budgetMaxBDT: z.number().int().min(1000).default(5500),
  budgetMode: z.enum(['per_person', 'total']).default('per_person'),
  tripType: TripTypeEnum.default('university_rag_tour'),
  roomSharing: RoomSharingEnum.default('quad'),
  pace: TripPaceEnum.default('moderate'),
  interests: z.array(z.string()).default(['bonfire', 'sports', 'sightseeing']),
  preferredTransport: TransportPreferenceEnum.default('bus'),
  hotelStarLevel: HotelStarLevelEnum.default('budget'),
  dietaryNeeds: z.string().trim().default('Halal Group Catering'),
  accessibilityNeeds: z.string().trim().default(''),
  currency: z.enum(['BDT', 'USD']).default('BDT'),
  language: z.enum(['en', 'bn']).default('en'),
});

export type PlannerFormInput = z.infer<typeof PlannerFormInputSchema>;

// ============================================================================
// STRUCTURED GROUP ITINERARY SCHEMAS
// ============================================================================

export const TimeSlotEnum = z.enum(['morning', 'afternoon', 'evening', 'night']);
export type TimeSlot = z.infer<typeof TimeSlotEnum>;

export const ActivitySchema = z.object({
  id: z.string(),
  timeSlot: TimeSlotEnum,
  timeRange: z.string().optional(),
  title: z.string(),
  description: z.string(),
  location: z.string(),
  durationMinutes: z.number().int().positive().default(90),
  approxCostBDT: z.number().int().min(0).default(0), // Estimated per-member cost in BDT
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
  approxCostBDT: z.number().int().min(0), // Per-member fare estimate
  operatorSuggestion: z.string().optional(),
  notes: z.string().optional(),
});
export type TransportLeg = z.infer<typeof TransportLegSchema>;

export const DayPlanSchema = z.object({
  dayNumber: z.number().int().min(1),
  date: z.string().optional(),
  theme: z.string(),
  summary: z.string(),
  activities: z.array(ActivitySchema).min(1),
  travelLegs: z.array(TransportLegSchema).default([]),
  mealsIncluded: z.array(z.string()).default([]),
  freeTimeNotice: z.string().optional(),
  dayBudgetBDT: z.number().int().min(0), // Per-member day cost estimate
});
export type DayPlan = z.infer<typeof DayPlanSchema>;

export const GroupTourExpenseItemSchema = z.object({
  id: z.string(),
  category: z.enum(['transport', 'accommodation', 'meals', 'activities', 'reserve']),
  title: z.string(),
  description: z.string(),
  amountBDT: z.number().int().min(0),
  perPersonBDT: z.number().int().min(0),
});
export type GroupTourExpenseItem = z.infer<typeof GroupTourExpenseItemSchema>;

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
  routeDistanceKm: z.number().int().min(0).optional(),
  expenseItems: z.array(GroupTourExpenseItemSchema).optional(),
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
    visaType: z.string(),
    documentChecklist: z.array(z.string()),
    officialPortalUrl: z.string().optional(),
    officialDisclaimer: z.string(),
  }),
  currencyAndPlug: z.object({
    localCurrency: z.string(),
    approxExchangeRate: z.string(),
    powerPlugType: z.string(),
    cardAcceptance: z.string(),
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
  source: z.string(),
  fetchedAt: z.string(),
  expiresAt: z.string(),
  isAvailable: z.boolean().default(true),
  availabilityNote: z.string().default('Group rate estimate confirmed at booking step'),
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
  costDifferenceBDT: z.number().int().default(0),
  previousTotalBDT: z.number().int(),
  newTotalBDT: z.number().int(),
});
export type PlanDiff = z.infer<typeof PlanDiffSchema>;

export const GroupSummarySchema = z.object({
  tourType: TripTypeEnum.default('university_rag_tour'),
  tourTypeLabel: z.string().default('University Rag Tour'),
  groupName: z.string().optional().default(''),
  memberCount: z.number().int().min(2).default(30),
  roomSharing: RoomSharingEnum.default('quad'),
  roomsNeeded: z.number().int().min(1).default(8),
  transportPlanLabel: z.string().default('1 × Reserved AC/Non-AC Tourist Bus'),
  originTerminal: z.string().optional(),
  destinationTerminal: z.string().optional(),
});
export type GroupSummary = z.infer<typeof GroupSummarySchema>;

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
  groupSummary: GroupSummarySchema.optional(),
  currency: z.enum(['BDT', 'USD']).default('BDT'),
  budget: BudgetCategoryBreakdownSchema,
  days: z.array(DayPlanSchema).min(1),
  realOptions: z.array(RealOptionSchema).default([]),
  practicalInfo: PracticalInfoSchema,
  alternativeSuggestions: z.array(z.string()).default([]),
  honestDisclaimer: z.string().default(
    'AI-generated group tour estimate. Final bus charter, train seats, and hotel group rates are confirmed at booking.'
  ),
  versionNumber: z.number().int().default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TripPlan = z.infer<typeof TripPlanSchema>;
