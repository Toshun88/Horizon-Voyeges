import { BudgetCategoryBreakdown, DayPlan, RealOption, RoomSharing, TravelerParty } from '../schemas';

/**
 * Deterministic Group Tour Budget Calculator
 * Calculates exact integer totals in BDT for University Rag Tours, Batch Excursions,
 * Study Tours, and Group Retreats with Quad/Triple/Twin room-sharing math.
 */
export function calculateTripBudget(params: {
  days: DayPlan[];
  selectedOptions?: RealOption[];
  travelers: TravelerParty;
  roomSharing?: RoomSharing;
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

  // 2. Anchor main transport & group hotel stay to live options
  if (params.selectedOptions && params.selectedOptions.length > 0) {
    const transportOpts = params.selectedOptions.filter((o) =>
      ['BUS', 'TRAIN', 'LAUNCH', 'FLIGHT'].includes(o.productType)
    );
    const hotelOpts = params.selectedOptions.filter((o) => o.productType === 'HOTEL');
    const packageOpts = params.selectedOptions.filter((o) => o.productType === 'PACKAGE');

    if (transportOpts.length > 0) {
      const primaryTransport = transportOpts[0];
      const legMultiplier = params.days.length >= 2 ? 2 : 1;
      // Group discount (~10%) applies automatically for 15+ members on buses
      const groupDiscount =
        primaryTransport.productType === 'BUS' && totalTravelers >= 15 ? 0.9 : 1;
      const mainTransportTotal = Math.round(
        primaryTransport.priceBDT * totalTravelers * legMultiplier * groupDiscount
      );
      transportBDT = Math.max(transportBDT, mainTransportTotal);
    }

    if (hotelOpts.length > 0) {
      const primaryHotel = hotelOpts[0];
      // For quad/triple student group rooms, scale room rate responsibly if extra mattresses needed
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

  // 3. Fallback group hotel / resort cost if no option present
  if (accommodationBDT === 0) {
    const fallbackPerRoomNight = sharing === 'quad' ? 2800 : sharing === 'triple' ? 2500 : 2200;
    accommodationBDT = fallbackPerRoomNight * roomsNeeded * nights;
  }

  // 4. Fallback group catering meals if missing
  if (mealsBDT === 0) {
    mealsBDT = 600 * totalTravelers * params.days.length;
  }

  const subtotalBDT = transportBDT + accommodationBDT + activitiesBDT + mealsBDT;
  // 5% Organizer emergency fund (first-aid, water, coordinator reserve)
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
