import { BudgetCategoryBreakdown, DayPlan, RealOption, TravelerParty } from '../schemas';

/**
 * Deterministic Budget Calculator
 * Performs exact integer math (in paisa and BDT) to compute travel category breakdowns,
 * per-person figures, and dual-currency (BDT / USD) conversions.
 */
export function calculateTripBudget(params: {
  days: DayPlan[];
  selectedOptions?: RealOption[];
  travelers: TravelerParty;
  targetBudgetMinBDT?: number;
  targetBudgetMaxBDT?: number;
  exchangeRateBDTPerUSD?: number;
}): BudgetCategoryBreakdown {
  const totalTravelers = Math.max(1, params.travelers.adults + params.travelers.children);
  const usdRate = params.exchangeRateBDTPerUSD || 122.5;

  let activitiesBDT = 0;
  let transportBDT = 0;
  let accommodationBDT = 0;
  let mealsBDT = 0;

  // 1. Calculate costs from structured days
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

  // 2. Anchor transport & accommodation to the primary verified real inventory option
  // (avoid letting a bundled PACKAGE option wipe out day-by-day activity edits or refinements)
  if (params.selectedOptions && params.selectedOptions.length > 0) {
    const transportOpts = params.selectedOptions.filter((o) =>
      ['FLIGHT', 'BUS', 'TRAIN', 'LAUNCH'].includes(o.productType)
    );
    const hotelOpts = params.selectedOptions.filter((o) => o.productType === 'HOTEL');
    const packageOpts = params.selectedOptions.filter((o) => o.productType === 'PACKAGE');

    if (transportOpts.length > 0) {
      // Use the primary (first) recommended transport option per person (round-trip factor if >1 day)
      const primaryTransport = transportOpts[0];
      const legMultiplier = params.days.length >= 2 ? 2 : 1;
      transportBDT = Math.max(transportBDT, primaryTransport.priceBDT * totalTravelers * legMultiplier);
    }

    if (hotelOpts.length > 0) {
      const primaryHotel = hotelOpts[0];
      const roomsNeeded = Math.ceil(totalTravelers / 2);
      const nights = Math.max(1, params.days.length - 1);
      accommodationBDT = primaryHotel.priceBDT * roomsNeeded * nights;
    }

    // Only derive from package when no separate transport/hotel options exist
    if (transportOpts.length === 0 && hotelOpts.length === 0 && packageOpts.length > 0) {
      const totalPackage = packageOpts[0].priceBDT * totalTravelers;
      transportBDT = Math.round(totalPackage * 0.4);
      accommodationBDT = Math.round(totalPackage * 0.4);
      if (activitiesBDT === 0) {
        activitiesBDT = Math.round(totalPackage * 0.2);
      }
    }
  }

  // 3. Fallback accommodation if none selected
  if (accommodationBDT === 0) {
    const nights = Math.max(1, params.days.length - 1);
    const rooms = Math.ceil(totalTravelers / 2);
    // Reasonable default for Bangladesh boutique / 3-4 star (BDT 3,500/night/room)
    accommodationBDT = 3500 * rooms * nights;
  }

  // 4. Fallback meals if not populated
  if (mealsBDT === 0) {
    // Approx BDT 800 per person per day for quality dining
    mealsBDT = 800 * totalTravelers * params.days.length;
  }

  const subtotalBDT = transportBDT + accommodationBDT + activitiesBDT + mealsBDT;
  // 5% contingency buffer and official service fees
  const contingencyAndFeesBDT = Math.round(subtotalBDT * 0.05);
  const totalBDT = subtotalBDT + contingencyAndFeesBDT;
  const perPersonBDT = Math.round(totalBDT / totalTravelers);

  const totalUSD = Number((totalBDT / usdRate).toFixed(2));
  const perPersonUSD = Number((perPersonBDT / usdRate).toFixed(2));

  return {
    transportBDT,
    accommodationBDT,
    activitiesBDT,
    mealsBDT,
    contingencyAndFeesBDT,
    totalBDT,
    perPersonBDT,
    totalUSD,
    perPersonUSD,
    exchangeRateBDTPerUSD: usdRate,
  };
}
