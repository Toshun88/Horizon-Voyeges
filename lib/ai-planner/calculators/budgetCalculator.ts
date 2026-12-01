import {
  BudgetCategoryBreakdown,
  DayPlan,
  HotelStarLevel,
  RealOption,
  RoomSharing,
  TransportPreference,
  TravelerParty,
} from '../schemas';
import { buildGroupTourExpenseBreakdown } from '@/lib/transport/cityTerminals';

/**
 * Deterministic Group Tour Budget Calculator
 * Calculates exact integer totals in BDT for University Rag Tours, Batch Excursions,
 * Study Tours, and Group Retreats with Quad/Triple/Twin room-sharing math and
 * route-dependent transport, accommodation, meals, and activity expense breakdowns.
 */
export function calculateTripBudget(params: {
  days: DayPlan[];
  selectedOptions?: RealOption[];
  travelers: TravelerParty;
  roomSharing?: RoomSharing;
  origin?: string;
  destination?: string;
  preferredTransport?: TransportPreference;
  hotelStarLevel?: HotelStarLevel;
  interests?: string[];
  targetBudgetMinBDT?: number;
  targetBudgetMaxBDT?: number;
  exchangeRateBDTPerUSD?: number;
}): BudgetCategoryBreakdown {
  const totalTravelers = Math.max(2, params.travelers.adults + params.travelers.children);
  const usdRate = params.exchangeRateBDTPerUSD || 122.5;

  const sharing: RoomSharing = params.roomSharing || (totalTravelers >= 8 ? 'quad' : 'twin');
  const bedsPerRoom = sharing === 'quad' ? 4 : sharing === 'triple' ? 3 : 2;
  const roomsNeeded = Math.max(1, Math.ceil(totalTravelers / bedsPerRoom));
  const nights = Math.max(1, params.days.length - 1);

  let activitiesBDT = 0;
  let transportBDT = 0;
  let accommodationBDT = 0;
  let mealsBDT = 0;

  // 1. Sum day-by-day activities & meals scaled by group headcount
  for (const day of params.days) {
    for (const activity of day.activities) {
      if (activity.category === 'meal') {
        mealsBDT += activity.approxCostBDT * totalTravelers;
      } else if (activity.category === 'travel') {
        transportBDT += activity.approxCostBDT * totalTravelers;
      } else {
        activitiesBDT += activity.approxCostBDT * totalTravelers;
      }
    }

    for (const leg of day.travelLegs) {
      transportBDT += leg.approxCostBDT * totalTravelers;
    }
  }

  // 2. Compute route-aware baseline from city profile & distance
  const originCity =
    params.origin ||
    params.selectedOptions?.find((o) => o.origin)?.origin ||
    'Dhaka';
  const destinationCity =
    params.destination ||
    params.selectedOptions?.find((o) => o.destination)?.destination ||
    "Cox's Bazar";

  // Anchor main transport & hotel stays to live options when available
  if (params.selectedOptions && params.selectedOptions.length > 0) {
    const transportOpts = params.selectedOptions.filter((o) =>
      ['BUS', 'TRAIN', 'LAUNCH', 'FLIGHT'].includes(o.productType)
    );
    const hotelOpts = params.selectedOptions.filter((o) => o.productType === 'HOTEL');
    const packageOpts = params.selectedOptions.filter((o) => o.productType === 'PACKAGE');

    if (transportOpts.length > 0) {
      const primaryTransport = transportOpts[0];
      const legMultiplier = params.days.length >= 2 ? 2 : 1;
      const groupDiscount =
        primaryTransport.productType === 'BUS' && totalTravelers >= 15 ? 0.9 : 1;
      const mainTransportTotal = Math.round(
        primaryTransport.priceBDT * totalTravelers * legMultiplier * groupDiscount
      );
      transportBDT = Math.max(transportBDT, mainTransportTotal);
    }

    if (hotelOpts.length > 0) {
      const primaryHotel = hotelOpts[0];
      const sharingSurcharge = sharing === 'quad' ? 1.15 : sharing === 'triple' ? 1.08 : 1;
      accommodationBDT = Math.round(primaryHotel.priceBDT * sharingSurcharge) * roomsNeeded * nights;
    }

    if (transportOpts.length === 0 && hotelOpts.length === 0 && packageOpts.length > 0) {
      const totalPackage = packageOpts[0].priceBDT * totalTravelers;
      transportBDT = Math.round(totalPackage * 0.4);
      accommodationBDT = Math.round(totalPackage * 0.4);
      if (activitiesBDT === 0) {
        activitiesBDT = Math.round(totalPackage * 0.2);
      }
    }
  }

  // 3. Build unified route & headcount expense breakdown (applies route charter + island/hill transfers)
  const routeBreakdown = buildGroupTourExpenseBreakdown({
    origin: originCity,
    destination: destinationCity,
    durationDays: params.days.length,
    memberCount: totalTravelers,
    roomSharing: sharing,
    preferredTransport: params.preferredTransport,
    hotelStarLevel: params.hotelStarLevel,
    interests: params.interests,
    transportBDTOverride: transportBDT > 0 ? Math.max(transportBDT, 0) : undefined,
    accommodationBDTOverride: accommodationBDT > 0 ? accommodationBDT : undefined,
    mealsBDTOverride: mealsBDT > 0 ? mealsBDT : undefined,
    activitiesBDTOverride: activitiesBDT > 0 ? activitiesBDT : undefined,
  });

  // Always ensure transport respects the route distance floor (so Rajshahi -> Saint Martin > Dhaka -> Cox's Bazar)
  const baselineRouteOnly = buildGroupTourExpenseBreakdown({
    origin: originCity,
    destination: destinationCity,
    durationDays: params.days.length,
    memberCount: totalTravelers,
    roomSharing: sharing,
    preferredTransport: params.preferredTransport,
    hotelStarLevel: params.hotelStarLevel,
    interests: params.interests,
  });

  const finalTransport = Math.max(routeBreakdown.transportBDT, baselineRouteOnly.transportBDT);
  const finalAccommodation = Math.max(routeBreakdown.accommodationBDT, baselineRouteOnly.accommodationBDT);
  const finalMeals = Math.max(routeBreakdown.mealsBDT, baselineRouteOnly.mealsBDT);
  const finalActivities = Math.max(routeBreakdown.activitiesBDT, baselineRouteOnly.activitiesBDT);

  const syncedBreakdown = buildGroupTourExpenseBreakdown({
    origin: originCity,
    destination: destinationCity,
    durationDays: params.days.length,
    memberCount: totalTravelers,
    roomSharing: sharing,
    preferredTransport: params.preferredTransport,
    hotelStarLevel: params.hotelStarLevel,
    interests: params.interests,
    transportBDTOverride: finalTransport,
    accommodationBDTOverride: finalAccommodation,
    mealsBDTOverride: finalMeals,
    activitiesBDTOverride: finalActivities,
  });

  const totalUSD = Number((syncedBreakdown.totalBDT / usdRate).toFixed(2));
  const perPersonUSD = Number((syncedBreakdown.perPersonBDT / usdRate).toFixed(2));

  return {
    transportBDT: syncedBreakdown.transportBDT,
    accommodationBDT: syncedBreakdown.accommodationBDT,
    activitiesBDT: syncedBreakdown.activitiesBDT,
    mealsBDT: syncedBreakdown.mealsBDT,
    contingencyAndFeesBDT: syncedBreakdown.contingencyAndFeesBDT,
    totalBDT: syncedBreakdown.totalBDT,
    perPersonBDT: syncedBreakdown.perPersonBDT,
    totalUSD,
    perPersonUSD,
    exchangeRateBDTPerUSD: usdRate,
    routeDistanceKm: syncedBreakdown.distanceOneWayKm,
    expenseItems: syncedBreakdown.expenseItems,
  };
}
