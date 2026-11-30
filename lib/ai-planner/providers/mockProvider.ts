import { AIProvider, PlannerContext } from './interface';
import {
  TripPlan,
  PlanDiff,
  PlannerFormInput,
  DayPlan,
  RealOption,
  PracticalInfo,
} from '../schemas';
import {
  searchFlightsTool,
  searchHotelsTool,
  searchBusTool,
  searchLaunchTool,
  searchTrainTimetableTool,
  searchPackagesTool,
  getVisaInfoTool,
  getWeatherSummaryTool,
  getExchangeRateTool,
} from '../tools/travelTools';
import { calculateTripBudget } from '../calculators/budgetCalculator';
import { validateAndRepairItinerary, computePlanDiff } from '../calculators/itineraryValidator';
import { resolveDestinationMeta } from '../promptParser';

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

export class MockAIProvider implements AIProvider {
  name = 'mock';

  async generatePlan(input: PlannerFormInput, _context?: PlannerContext): Promise<TripPlan> {
    const destMeta = resolveDestinationMeta(input.destination || "Cox's Bazar");
    const destination = destMeta.canonical;
    const origin = input.origin || 'Dhaka';
    const durationDays = Math.max(1, Math.min(14, input.durationDays || 3));
    const durationNights = Math.max(0, durationDays - 1);
    const defaultStart = addDays(new Date().toISOString().split('T')[0], 3);
    const startDate = input.startDate || defaultStart;
    const endDate = input.endDate || addDays(startDate, durationNights || 1);

    const minStars =
      input.hotelStarLevel === '5_star'
        ? 5
        : input.hotelStarLevel === '4_star'
        ? 4
        : input.hotelStarLevel === '3_star'
        ? 3
        : undefined;

    // 1. Tool Grounding: Retrieve real options matching the actual destination
    const [flights, hotels, busTrips, launchTrips, trains, packages, visaInfo, weather, exchangeRate] =
      await Promise.all([
        searchFlightsTool({
          from: 'DAC',
          to: destMeta.airportCode,
          departureDate: startDate,
          passengers: Math.max(1, input.travelers.adults + input.travelers.children),
        }),
        searchHotelsTool({
          destination,
          checkIn: startDate,
          checkOut: endDate,
          guests: Math.max(1, input.travelers.adults + input.travelers.children),
          minStars,
        }),
        destMeta.isDomestic
          ? searchBusTool({ from: origin, to: destination, journeyDate: startDate })
          : Promise.resolve([] as RealOption[]),
        destMeta.isDomestic &&
        (input.preferredTransport === 'launch' ||
          destination.toLowerCase().includes('kuakata') ||
          destination.toLowerCase().includes('sundarban') ||
          destination.toLowerCase().includes('barishal'))
          ? searchLaunchTool({ from: origin, to: destination, journeyDate: startDate })
          : Promise.resolve([] as RealOption[]),
        destMeta.isDomestic
          ? searchTrainTimetableTool({ from: origin, to: destination, journeyDate: startDate })
          : Promise.resolve([] as RealOption[]),
        searchPackagesTool({ destination, maxBudgetBDT: input.budgetMaxBDT }),
        getVisaInfoTool(destination),
        getWeatherSummaryTool(destination, input.flexibleMonth),
        getExchangeRateTool('USD', 'BDT'),
      ]);

    // Sort options cleanly by budget preference (lowest first for budget trips, highest rating for luxury)
    const isBudgetFocused = input.budgetMaxBDT <= 25000 || input.hotelStarLevel === '3_star';
    const sortedFlights = [...flights].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedHotels = [...hotels].sort((a, b) =>
      input.hotelStarLevel === '5_star' ? b.priceBDT - a.priceBDT : a.priceBDT - b.priceBDT
    );
    const sortedBuses = [...busTrips].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedTrains = [...trains].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedLaunches = [...launchTrips].sort((a, b) => a.priceBDT - b.priceBDT);

    // Order transport options so index 0 matches the user's preferred/budget-appropriate mode
    const realOptions: RealOption[] = [];
    if (!destMeta.isDomestic || input.preferredTransport === 'flight') {
      realOptions.push(...sortedFlights.slice(0, 2));
      if (destMeta.isDomestic && sortedBuses[0]) realOptions.push(sortedBuses[0]);
    } else if (input.preferredTransport === 'train') {
      realOptions.push(...sortedTrains.slice(0, 2));
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
    } else if (input.preferredTransport === 'bus') {
      realOptions.push(...sortedBuses.slice(0, 2));
      if (sortedTrains[0]) realOptions.push(sortedTrains[0]);
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
    } else if (input.preferredTransport === 'launch') {
      realOptions.push(...sortedLaunches.slice(0, 2));
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
    } else if (isBudgetFocused) {
      if (sortedTrains[0]) realOptions.push(sortedTrains[0]);
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
    } else {
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
      if (sortedTrains[0]) realOptions.push(sortedTrains[0]);
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
    }

    if (sortedHotels.length > 0) realOptions.push(...sortedHotels.slice(0, 2));
    if (packages.length > 0) realOptions.push(packages[0]);

    // 2. Build destination-specific day-by-day itinerary
    const rawDays = this.createItineraryDays(destination, durationDays, origin, input, destMeta.isDomestic);

    // Apply accessibility notes if user specified accessibility needs
    if (input.accessibilityNeeds && input.accessibilityNeeds.trim().length > 0) {
      rawDays.forEach((day) => {
        day.activities.forEach((act) => {
          act.accessibilityNotes = `Adapted for: ${input.accessibilityNeeds.trim()} — direct vehicle access & gentle pacing.`;
          act.durationMinutes = Math.min(act.durationMinutes, 90);
        });
      });
    }

    // 3. Validate & Repair Itinerary Structure (Deterministic)
    const { repairedDays } = validateAndRepairItinerary(rawDays, startDate, endDate);

    // 4. Calculate Deterministic Budget
    const budget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: realOptions,
      travelers: input.travelers,
      exchangeRateBDTPerUSD: exchangeRate.rate,
    });

    // 5. Destination-specific Practical Info & Alternatives
    const practicalDetails = this.getDestinationPracticalDetails(destination, destMeta.isDomestic);
    const practicalInfo: PracticalInfo = {
      destinationName: destination,
      bestTimeToVisit: weather.bestTime || 'November to March',
      weatherSummary: weather.summary,
      localTransportTips: practicalDetails.localTransportTips,
      safetyNotes: practicalDetails.safetyNotes,
      visaAndDocuments: {
        requiresVisa: visaInfo.requiresVisa,
        visaType: visaInfo.visaType,
        documentChecklist: visaInfo.documentChecklist,
        officialPortalUrl: visaInfo.officialPortalUrl,
        officialDisclaimer: visaInfo.officialDisclaimer,
      },
      currencyAndPlug: {
        localCurrency: practicalDetails.localCurrency,
        approxExchangeRate: `1 USD ≈ ৳${exchangeRate.rate.toFixed(1)} BDT`,
        powerPlugType: practicalDetails.powerPlugType,
        cardAcceptance: practicalDetails.cardAcceptance,
      },
      festivalAndPeakWarnings: practicalDetails.peakWarnings,
      isVerifiedData: visaInfo.isVerified,
      officialSourceCitation: `${visaInfo.source} • ${weather.source}`,
    };

    const tripLabel =
      input.tripType === 'honeymoon'
        ? 'Romantic Getaway'
        : input.tripType === 'family'
        ? 'Family Holiday'
        : input.tripType === 'adventure'
        ? 'Adventure Trip'
        : input.tripType === 'hajj_umrah'
        ? 'Spiritual Journey'
        : input.tripType === 'business'
        ? 'Business & Leisure Trip'
        : 'Holiday Plan';

    const travelerText = [
      `${input.travelers.adults} Adult${input.travelers.adults > 1 ? 's' : ''}`,
      input.travelers.children > 0
        ? `${input.travelers.children} Child${input.travelers.children > 1 ? 'ren' : ''}`
        : null,
    ]
      .filter(Boolean)
      .join(', ');

    const tripId = `trip-${Date.now().toString(36)}`;
    return {
      id: tripId,
      title: `${durationDays}-Day ${destination} ${tripLabel}`,
      destinationSummary: `${destination} • ${durationDays} Days / ${durationNights} Nights • ${travelerText}`,
      origin,
      startDate,
      endDate,
      durationDays,
      durationNights,
      travelers: input.travelers,
      currency: input.currency,
      budget,
      days: repairedDays,
      realOptions,
      practicalInfo,
      alternativeSuggestions: practicalDetails.alternatives,
      honestDisclaimer:
        'AI-generated suggestion. Prices and availability are confirmed at booking. Official visa and carrier rules apply.',
      versionNumber: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    _context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }> {
    const text = instruction.toLowerCase();
    let updatedDays = JSON.parse(JSON.stringify(currentPlan.days)) as DayPlan[];
    let updatedOptions = JSON.parse(JSON.stringify(currentPlan.realOptions)) as RealOption[];
    let durationDays = currentPlan.durationDays;
    let durationNights = currentPlan.durationNights;
    let endDate = currentPlan.endDate;
    const destName = currentPlan.practicalInfo.destinationName || 'your destination';
    let assistantReply = '';

    // 1. Swap any two days (e.g., "swap day 2 and 3", "swap day 1 and 2")
    const swapMatch = text.match(/swap\s+(?:day\s*)?(\d+)\s*(?:and|with|&|,)\s*(?:day\s*)?(\d+)/i);
    if (swapMatch) {
      const idxA = parseInt(swapMatch[1], 10) - 1;
      const idxB = parseInt(swapMatch[2], 10) - 1;
      if (idxA >= 0 && idxB >= 0 && idxA < updatedDays.length && idxB < updatedDays.length && idxA !== idxB) {
        const tempTheme = updatedDays[idxA].theme;
        const tempSummary = updatedDays[idxA].summary;
        const tempActs = updatedDays[idxA].activities;
        updatedDays[idxA].theme = updatedDays[idxB].theme;
        updatedDays[idxA].summary = updatedDays[idxB].summary;
        updatedDays[idxA].activities = updatedDays[idxB].activities;
        updatedDays[idxB].theme = tempTheme;
        updatedDays[idxB].summary = tempSummary;
        updatedDays[idxB].activities = tempActs;
        assistantReply = `Swapped Day ${idxA + 1} and Day ${idxB + 1} in your ${destName} schedule.`;
      } else {
        assistantReply = `Your trip currently has ${updatedDays.length} days, so I kept the existing order. Try swapping two days between 1 and ${updatedDays.length}.`;
      }
    }
    // 2. Make it cheaper / budget friendly
    else if (
      text.includes('cheap') ||
      text.includes('budget') ||
      text.includes('less cost') ||
      text.includes('lower') ||
      text.includes('save money') ||
      text.includes('econom')
    ) {
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          if (act.approxCostBDT > 300) {
            act.approxCostBDT = Math.max(200, Math.round(act.approxCostBDT * 0.65));
            if (!act.title.includes('(Budget-Friendly)')) {
              act.title = `${act.title} (Budget-Friendly)`;
            }
          }
        });
        day.travelLegs.forEach((leg) => {
          leg.approxCostBDT = Math.max(400, Math.round(leg.approxCostBDT * 0.65));
        });
        day.dayBudgetBDT = day.activities.reduce((s, a) => s + a.approxCostBDT, 0);
      });

      // Re-order transport & hotel options so the most economical options are primary
      const transportOpts = updatedOptions
        .filter((o) => ['FLIGHT', 'BUS', 'TRAIN', 'LAUNCH'].includes(o.productType))
        .sort((a, b) => a.priceBDT - b.priceBDT);
      const hotelOpts = updatedOptions
        .filter((o) => o.productType === 'HOTEL')
        .sort((a, b) => a.priceBDT - b.priceBDT);
      const otherOpts = updatedOptions.filter(
        (o) => !['FLIGHT', 'BUS', 'TRAIN', 'LAUNCH', 'HOTEL'].includes(o.productType)
      );

      // If primary hotel is still pricey and only one exists, estimate a 3-star economy stay option
      if (hotelOpts.length > 0 && hotelOpts[0].priceBDT > 4500) {
        hotelOpts[0] = {
          ...hotelOpts[0],
          priceBDT: Math.round(hotelOpts[0].priceBDT * 0.72),
          pricePaisa: Math.round(hotelOpts[0].priceBDT * 72),
          title: hotelOpts[0].title.includes('Standard')
            ? hotelOpts[0].title
            : `${hotelOpts[0].title} — Economy Room`,
        };
      }
      updatedOptions = [...transportOpts, ...hotelOpts, ...otherOpts];
      assistantReply =
        'Lowered your trip cost by choosing the most economical transport and room options and trimming paid activity costs while keeping the best sights.';
    }
    // 3. Upgrade / luxury / 5-star
    else if (text.includes('luxury') || text.includes('5 star') || text.includes('5-star') || text.includes('upgrade') || text.includes('premium')) {
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          act.approxCostBDT = Math.round(act.approxCostBDT * 1.35) + 300;
        });
        day.dayBudgetBDT = day.activities.reduce((s, a) => s + a.approxCostBDT, 0);
      });
      const transportOpts = updatedOptions
        .filter((o) => ['FLIGHT', 'BUS', 'TRAIN', 'LAUNCH'].includes(o.productType))
        .sort((a, b) => b.priceBDT - a.priceBDT);
      const hotelOpts = updatedOptions
        .filter((o) => o.productType === 'HOTEL')
        .sort((a, b) => b.priceBDT - a.priceBDT);
      const otherOpts = updatedOptions.filter(
        (o) => !['FLIGHT', 'BUS', 'TRAIN', 'LAUNCH', 'HOTEL'].includes(o.productType)
      );
      updatedOptions = [...transportOpts, ...hotelOpts, ...otherOpts];
      assistantReply =
        'Upgraded your plan with premium transport, top-tier resort options, and curated private experiences.';
    }
    // 4. Add a day / extend trip
    else if (text.includes('add a day') || text.includes('extra day') || text.includes('add day') || text.includes('extend') || text.includes('longer')) {
      if (updatedDays.length < 14) {
        const newDayNum = updatedDays.length + 1;
        updatedDays.push({
          dayNumber: newDayNum,
          date: currentPlan.startDate ? addDays(currentPlan.startDate, newDayNum - 1) : undefined,
          theme: `Extra Leisure & Hidden Gems of ${destName}`,
          summary: `Enjoy an unhurried bonus day exploring local markets, cafes, and scenic corners of ${destName}.`,
          activities: [
            {
              id: `act-extra-${Date.now()}-1`,
              timeSlot: 'morning',
              title: `Scenic Morning Walk & Local Breakfast in ${destName}`,
              description: 'Start slow with local tea, fresh breakfast, and quiet morning views.',
              location: `${destName} Center`,
              durationMinutes: 90,
              approxCostBDT: 450,
              category: 'meal',
            },
            {
              id: `act-extra-${Date.now()}-2`,
              timeSlot: 'afternoon',
              title: `Local Craft Market & Souvenir Visit`,
              description: 'Browse regional handicrafts, spices, and gifts at a relaxed pace.',
              location: `${destName} Main Bazaar`,
              durationMinutes: 120,
              approxCostBDT: 800,
              category: 'shopping',
            },
            {
              id: `act-extra-${Date.now()}-3`,
              timeSlot: 'evening',
              title: 'Sunset Viewpoint & Farewell Dinner',
              description: 'Unwind at a popular sunset spot followed by a relaxed dinner.',
              location: `${destName} Scenic Point`,
              durationMinutes: 110,
              approxCostBDT: 900,
              category: 'relaxation',
            },
          ],
          travelLegs: [],
          mealsIncluded: ['Breakfast', 'Farewell Dinner'],
          dayBudgetBDT: 2150,
        });
        durationDays = updatedDays.length;
        durationNights = Math.max(0, durationDays - 1);
        if (currentPlan.startDate) {
          endDate = addDays(currentPlan.startDate, durationNights || 1);
        }
        assistantReply = `Added Day ${newDayNum} to your ${destName} trip (now ${durationDays} days / ${durationNights} nights) and updated your total budget.`;
      } else {
        assistantReply = 'Your trip is already at the maximum length of 14 days.';
      }
    }
    // 5. Shorter trip / remove last day
    else if (text.includes('shorter') || text.includes('remove last day') || text.includes('remove day') || text.includes('fewer day')) {
      if (updatedDays.length > 1) {
        const removed = updatedDays.pop();
        durationDays = updatedDays.length;
        durationNights = Math.max(0, durationDays - 1);
        if (currentPlan.startDate) {
          endDate = addDays(currentPlan.startDate, durationNights || 1);
        }
        assistantReply = `Removed Day ${removed?.dayNumber} to shorten your trip to ${durationDays} days / ${durationNights} nights and recalculated your budget.`;
      } else {
        assistantReply = 'Your trip is already 1 day long — cannot shorten it further.';
      }
    }
    // 6. Beach / relax / chill day
    else if (text.includes('beach') || text.includes('relax') || text.includes('chill') || text.includes('spa') || text.includes('rest')) {
      const targetIdx = updatedDays.length > 1 ? 1 : 0;
      updatedDays[targetIdx].theme = `Relaxed Leisure & Unwinding in ${destName}`;
      updatedDays[targetIdx].activities.push({
        id: `act-relax-${Date.now()}`,
        timeSlot: 'afternoon',
        title: destName.toLowerCase().includes('bazar') || destName.toLowerCase().includes('martin') || destName.toLowerCase().includes('maldives')
          ? 'Sunset Beach Lounging & Fresh Coconut Water'
          : 'Unhurried Cafe Break & Scenic Sunset Relaxation',
        description: 'Take an unhurried afternoon break with refreshments and quiet scenery — zero rushing.',
        location: destName,
        durationMinutes: 120,
        approxCostBDT: 400,
        category: 'relaxation',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added a relaxing leisure session to Day ${targetIdx + 1} so your trip feels unhurried.`;
    }
    // 7. Less walking / senior / accessible
    else if (text.includes('less walking') || text.includes('senior') || text.includes('accessible') || text.includes('wheelchair') || text.includes('easy')) {
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          act.accessibilityNotes = 'Direct vehicle drop-off at entrance; flat paths and regular rest breaks.';
          act.durationMinutes = Math.min(act.durationMinutes, 75);
        });
      });
      assistantReply =
        'Updated every day for easy mobility: shorter activity blocks (max 75 mins), direct vehicle pickup/drop-off, and no strenuous walking.';
    }
    // 8. Food / dining / halal
    else if (text.includes('food') || text.includes('dining') || text.includes('restaurant') || text.includes('seafood') || text.includes('halal')) {
      const targetIdx = 0;
      updatedDays[targetIdx].activities.push({
        id: `act-food-${Date.now()}`,
        timeSlot: 'night',
        title: `Curated Halal Local Food Experience in ${destName}`,
        description: 'Sample signature local specialties at a well-reviewed family-friendly Halal restaurant.',
        location: `${destName} Dining District`,
        durationMinutes: 90,
        approxCostBDT: 850,
        category: 'meal',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added a curated local Halal dining experience on Day 1 in ${destName}.`;
    }
    // 9. Switch transport preference (train / bus / flight)
    else if (text.includes('train') || text.includes('bus') || text.includes('flight')) {
      const desiredType = text.includes('train') ? 'TRAIN' : text.includes('bus') ? 'BUS' : 'FLIGHT';
      const matching = updatedOptions.filter((o) => o.productType === desiredType);
      const rest = updatedOptions.filter((o) => o.productType !== desiredType);
      if (matching.length > 0) {
        updatedOptions = [...matching, ...rest];
        assistantReply = `Prioritized ${desiredType.toLowerCase()} options at the top of your booking list and updated the transport budget.`;
      } else {
        assistantReply = `No direct ${desiredType.toLowerCase()} option is available for ${destName} in our current feed — kept your best available transport options.`;
      }
    }
    // 10. Custom request fallback: weave the user's request directly into Day 2 (or Day 1)
    else {
      const cleanReq = instruction.trim().slice(0, 90);
      const targetIdx = updatedDays.length > 1 ? 1 : 0;
      updatedDays[targetIdx].activities.push({
        id: `act-custom-${Date.now()}`,
        timeSlot: 'afternoon',
        title: `Custom Stop: ${cleanReq}`,
        description: `Added based on your request ("${cleanReq}") with flexible timing in ${destName}.`,
        location: destName,
        durationMinutes: 90,
        approxCostBDT: 500,
        category: 'sightseeing',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added "${cleanReq}" to Day ${targetIdx + 1} and updated your estimated trip budget.`;
    }

    const { repairedDays } = validateAndRepairItinerary(updatedDays, currentPlan.startDate, endDate);

    const newBudget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: updatedOptions,
      travelers: currentPlan.travelers,
      exchangeRateBDTPerUSD: currentPlan.budget.exchangeRateBDTPerUSD,
    });

    const diff = computePlanDiff(
      currentPlan.days,
      repairedDays,
      currentPlan.budget.totalBDT,
      newBudget.totalBDT
    );

    const updatedPlan: TripPlan = {
      ...currentPlan,
      durationDays,
      durationNights,
      endDate,
      title: currentPlan.title.replace(/^\d+-Day/, `${durationDays}-Day`),
      destinationSummary: currentPlan.destinationSummary.replace(
        /\d+ Days \/ \d+ Nights/,
        `${durationDays} Days / ${durationNights} Nights`
      ),
      budget: newBudget,
      days: repairedDays,
      realOptions: updatedOptions,
      versionNumber: currentPlan.versionNumber + 1,
      updatedAt: new Date().toISOString(),
    };

    return {
      plan: updatedPlan,
      diff,
      assistantReply,
    };
  }

  async streamChat(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string> {
    const destination = context.destination || "Cox's Bazar";
    const fullResponse = `Here is a quick overview for **${destination}**:
• Best time to visit: November through March for comfortable weather.
• Use the planner form or tell me your days, budget, and travelers (e.g. "4 days in Sylhet under 25,000 BDT for 2 people") and I will build a full day-by-day plan with real bookable prices.
*AI-generated suggestion. Exact prices and seats are confirmed at booking.*`;

    const words = fullResponse.split(' ');
    let accumulated = '';
    for (let i = 0; i < words.length; i++) {
      const chunk = words[i] + (i === words.length - 1 ? '' : ' ');
      accumulated += chunk;
      onChunk(chunk);
    }
    return accumulated;
  }

  private getDestinationPracticalDetails(destination: string, isDomestic: boolean) {
    const norm = destination.toLowerCase();

    if (norm.includes("cox's bazar") || norm.includes('saint martin')) {
      return {
        localTransportTips:
          'Electric TomTom (easy-bike) and CNG auto-rickshaws are easiest around Kolatoli & Laboni; hire a Chander Gari (open jeep) for Marine Drive and Inani.',
        safetyNotes:
          'Swim only in green-flag safe zones watched by lifeguards. Keep emergency numbers handy: 999 and Tourist Police (01320-160000).',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz)',
        cardAcceptance: 'bKash, Nagad, Visa & Mastercard accepted at resorts; keep cash for beach stalls and CNGs.',
        peakWarnings: 'Very busy during winter weekends (Dec–Jan) and Eid holidays — book rooms and tickets early.',
        alternatives: [
          'Add a half-day boat excursion to Moheshkhali Island.',
          'Upgrade to a beachfront resort near Inani Beach for quieter sunsets.',
          'Try fresh grilled Rupchanda and seafood near Laboni Beach.',
        ],
      };
    }

    if (norm.includes('sylhet') || norm.includes('sreemangal')) {
      return {
        localTransportTips:
          'Reserve a CNG auto-rickshaw or private microbus for day trips to Ratargul, Jaflong, Sada Pathor, and Sreemangal tea estates.',
        safetyNotes:
          'Wear non-slip shoes near waterfalls and river stones (Jaflong/Bichanakandi). Carry light rain gear during monsoon.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz)',
        cardAcceptance: 'bKash, Nagad & cards accepted at city hotels and resorts; keep cash for boatmen and tea stalls.',
        peakWarnings: 'Monsoon (Jun–Aug) brings lush waterfalls; winter (Nov–Feb) is peak resort season.',
        alternatives: [
          'Taste the iconic Seven-Layer Tea at Nilkantha Tea Cabin in Sreemangal.',
          'Book an early-morning guided walk in Lawachara National Park to spot Hoolock gibbons.',
          'Stay a night in an eco-cottage surrounded by tea gardens.',
        ],
      };
    }

    if (norm.includes('sajek') || norm.includes('bandarban') || norm.includes('rangamati')) {
      return {
        localTransportTips:
          'Chander Gari (4x4 Mahindra Jeep) from Khagrachari / Bandarban town is required for hill climbs. Note that Sajek uses scheduled army-escorted convoy entry times.',
        safetyNotes:
          'Carry your original NID/Passport for hill-tract checkpoints. Mobile network is strongest on Robi/Teletalk in Sajek.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz) — carry a power bank for hilltop cottages.',
        cardAcceptance: 'Cash and bKash are widely used in hill resorts; ATM access is limited to district towns.',
        peakWarnings: 'Friday–Saturday cottages sell out 2–3 weeks ahead during cloud season (Sep–Feb).',
        alternatives: [
          'Wake up at 5:30 AM for sunrise above the clouds at Konglak Hill or Sajek Helipad.',
          'Try traditional Bamboo Chicken and Pahari bamboo-shoot dishes.',
          'Stop at Alutila Cave and Risang Waterfall on the return leg.',
        ],
      };
    }

    if (norm.includes('umrah') || norm.includes('makkah') || norm.includes('madinah')) {
      return {
        localTransportTips:
          'Use the Haramain High-Speed Rail (approx. 2h 15m) between Makkah and Madinah, or pre-booked air-conditioned GMC/coach transfers.',
        safetyNotes:
          'Keep your Nusuk permit, passport copy, and hotel card with you at all times. Stay hydrated and avoid midday sun outdoors.',
        localCurrency: 'Saudi Riyal (SAR) • 1 SAR ≈ ৳32.5 BDT',
        powerPlugType: 'Type G (UK 3-pin, 230V, 60Hz)',
        cardAcceptance: 'Dual-currency Visa/Mastercard accepted almost everywhere; carry some SAR cash for small shops.',
        peakWarnings: 'Ramadan and December school breaks see peak Haram crowds and higher hotel rates.',
        alternatives: [
          'Book your Rawdah Sharif slot early on the official Nusuk app.',
          'Reserve hotels within 300–500m walking distance of Masjid al-Haram for seniors.',
          'Include a guided historical Ziyarah tour to Masjid Quba and Mount Uhud.',
        ],
      };
    }

    if (norm.includes('dubai')) {
      return {
        localTransportTips:
          'Buy a Nol Silver Card for the Dubai Metro & Tram, or use Careem / RTA taxis for door-to-door rides.',
        safetyNotes:
          'Dubai is extremely safe; dress modestly in malls and mosques and follow local public-conduct guidelines.',
        localCurrency: 'UAE Dirham (AED) • 1 AED ≈ ৳33.3 BDT',
        powerPlugType: 'Type G (UK 3-pin, 230V, 50Hz)',
        cardAcceptance: 'Endorsed dual-currency cards and Apple/Google Pay accepted almost everywhere.',
        peakWarnings: 'November–March has ideal weather and Dubai Shopping Festival peak pricing.',
        alternatives: [
          'Pre-book Burj Khalifa sunset slots and Museum of the Future tickets at least 1 week ahead.',
          'Include an evening Desert Safari with BBQ dinner.',
          'Take a traditional AED 1 Abra boat ride across Dubai Creek.',
        ],
      };
    }

    if (norm.includes('bangkok') || norm.includes('thailand')) {
      return {
        localTransportTips:
          'Use BTS Skytrain and MRT to skip Bangkok traffic, and the Grab app for reliable airport & city rides.',
        safetyNotes:
          'Use metered taxis or Grab instead of unmetered tuk-tuks for long rides. Drink bottled water.',
        localCurrency: 'Thai Baht (THB) • 1 THB ≈ ৳3.5 BDT',
        powerPlugType: 'Type A, B, C (220V, 50Hz)',
        cardAcceptance: 'Cards accepted in malls and hotels; keep Thai Baht cash for street food and night markets.',
        peakWarnings: 'November–February (cool season) and Songkran (mid-April) have highest hotel demand.',
        alternatives: [
          'Visit IconSiam and take a Chao Phraya sunset dinner cruise.',
          'Explore Halal-certified Thai food stalls around Pratunam and Nana.',
          'Add a day trip to Ayutthaya or Pattaya Coral Island.',
        ],
      };
    }

    return {
      localTransportTips: isDomestic
        ? 'CNG auto-rickshaws, ride-sharing apps, and local private cars are convenient. Confirm fares before riding.'
        : 'Airport express trains, metro cards, and licensed ride-hailing apps (Grab/Uber) are the easiest way around.',
      safetyNotes:
        'Keep digital & printed copies of your passport/NID, booking vouchers, and emergency helpline numbers.',
      localCurrency: isDomestic ? 'Bangladeshi Taka (BDT / ৳)' : 'Local Currency / USD (Endorsed Card)',
      powerPlugType: isDomestic ? 'Type C, D, G (220V, 50Hz)' : 'Universal travel adapter recommended (220–240V)',
      cardAcceptance: isDomestic
        ? 'bKash, Nagad & cards accepted at hotels; carry cash for local markets.'
        : 'Endorsed international Visa/Mastercard accepted at hotels and malls; carry some local cash.',
      peakWarnings: 'Peak holiday seasons and long weekends fill up quickly — book transport and rooms in advance.',
      alternatives: [
        `Explore a local guided food walk to try authentic dishes in ${destination}.`,
        `Keep one unhurried afternoon free for photography and local markets.`,
        `Ask Horizon Voyages support to bundle your hotel and airport transfers.`,
      ],
    };
  }

  private createItineraryDays(
    destination: string,
    daysCount: number,
    origin: string,
    input: PlannerFormInput,
    isDomestic: boolean
  ): DayPlan[] {
    const norm = destination.toLowerCase();
    const transportMode: 'flight' | 'train' | 'bus' | 'launch' =
      !isDomestic || input.preferredTransport === 'flight'
        ? 'flight'
        : input.preferredTransport === 'train'
        ? 'train'
        : input.preferredTransport === 'launch'
        ? 'launch'
        : 'bus';

    // Destination-specific curated day templates
    if (norm.includes("cox's bazar")) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: 'Arrival, Resort Check-in & Kolatoli Beach Sunset',
          summary: `Travel from ${origin} to Cox's Bazar, settle into your hotel, and enjoy your first sunset along the Bay of Bengal.`,
          activities: [
            { timeSlot: 'morning', title: `Travel from ${origin} to Cox's Bazar`, description: 'Comfortable journey to the world’s longest natural sea beach.', location: `${origin} → Cox's Bazar`, durationMinutes: 120, approxCostBDT: 800, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Hotel Check-In & Coastal Rupchanda Lunch', description: 'Refresh at your resort and enjoy fresh grilled seafood and traditional Bangladeshi curry.', location: 'Kolatoli Road', durationMinutes: 90, approxCostBDT: 650, category: 'meal' },
            { timeSlot: 'evening', title: 'Sunset Walk at Kolatoli & Sugandha Beach', description: 'Relax by the waves, watch the sunset, and browse beachside snacks.', location: 'Kolatoli Beach', durationMinutes: 90, approxCostBDT: 150, category: 'relaxation' },
          ],
          meals: ['Seafood Lunch', 'Beachside Tea'],
        },
        {
          theme: 'Marine Drive, Himchari Hill & Inani Coral Beach',
          summary: 'Take the scenic Marine Drive between green hills and turquoise sea to Himchari and Inani.',
          activities: [
            { timeSlot: 'morning', title: 'Himchari National Park & Hilltop Viewpoint', description: 'Enjoy panoramic ocean views from the hilltop lookout and seasonal waterfall trail.', location: 'Himchari, Marine Drive', durationMinutes: 110, approxCostBDT: 350, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Inani Coral Beach & Fresh Coconut Lunch', description: 'Walk along scenic coral stones during low tide and enjoy fresh coastal lunch.', location: 'Inani Beach', durationMinutes: 140, approxCostBDT: 750, category: 'relaxation' },
            { timeSlot: 'evening', title: 'Marine Drive Open-Jeep Sunset Ride', description: 'Breezy golden-hour drive along Marine Drive back toward town.', location: 'Marine Drive Highway', durationMinutes: 80, approxCostBDT: 500, category: 'adventure' },
          ],
          meals: ['Hotel Breakfast', 'Inani Lunch'],
        },
        {
          theme: 'Burmese Market Shopping & Return Journey',
          summary: 'Pick up local pearls, handicrafts, and Burmese pickles before heading home.',
          activities: [
            { timeSlot: 'morning', title: 'Burmese Market Handicrafts & Souvenirs', description: 'Shop for handcrafted textiles, shells, pearls, and local Burmese snacks.', location: "Burmese Market, Cox's Bazar", durationMinutes: 100, approxCostBDT: 700, category: 'shopping' },
            { timeSlot: 'afternoon', title: 'Farewell Seafood Lunch & Departure', description: 'Enjoy a final meal near Laboni Beach before your return trip.', location: 'Laboni Beach Road', durationMinutes: 90, approxCostBDT: 650, category: 'meal' },
          ],
          meals: ['Breakfast', 'Farewell Lunch'],
        },
      ]);
    }

    if (norm.includes('sylhet') || norm.includes('sreemangal')) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: 'Arrival in Sylhet, Tea Gardens & Hazrat Shah Jalal Shrine',
          summary: `Arrive from ${origin} into lush Sylhet, stroll through emerald tea estates, and taste local Shatkora curry.`,
          activities: [
            { timeSlot: 'morning', title: `Arrive in Sylhet from ${origin}`, description: 'Check into your hotel and freshen up.', location: 'Sylhet City', durationMinutes: 90, approxCostBDT: 500, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Malnicherra Tea Estate & Panshi Lunch', description: 'Walk through the oldest tea garden in the subcontinent and try famous Sylheti Shatkora beef/chicken.', location: 'Malnicherra & Zindabazar', durationMinutes: 120, approxCostBDT: 600, category: 'meal' },
            { timeSlot: 'evening', title: 'Hazrat Shah Jalal (R.) Mazar & Keane Bridge', description: 'Visit the peaceful historic shrine and enjoy evening breezes along the Surma River.', location: 'Dargah Gate, Sylhet', durationMinutes: 90, approxCostBDT: 200, category: 'sightseeing' },
          ],
          meals: ['Sylheti Lunch', 'Evening Tea'],
        },
        {
          theme: 'Ratargul Swamp Forest & Sada Pathor (Bholaganj)',
          summary: 'Glide by wooden boat through Bangladesh’s only freshwater swamp forest, then visit crystal-clear Sada Pathor.',
          activities: [
            { timeSlot: 'morning', title: 'Wooden Boat Ride in Ratargul Swamp Forest', description: 'Drift peacefully under lush green canopy and climb the forest watchtower.', location: 'Ratargul, Gowainghat', durationMinutes: 150, approxCostBDT: 750, category: 'adventure' },
            { timeSlot: 'afternoon', title: 'Bholaganj Sada Pathor Crystal River', description: 'Relax by the white stones and cool mountain stream bordering Meghalaya hills.', location: 'Bholaganj, Sylhet', durationMinutes: 150, approxCostBDT: 600, category: 'sightseeing' },
            { timeSlot: 'evening', title: 'Relaxed Dinner at City Restaurant', description: 'Unwind with traditional Sylheti dishes after a full nature day.', location: 'Zindabazar, Sylhet', durationMinutes: 90, approxCostBDT: 550, category: 'meal' },
          ],
          meals: ['Hotel Breakfast', 'Local Dinner'],
        },
        {
          theme: 'Sreemangal Tea Estates, Seven-Layer Tea & Return',
          summary: 'Explore Lawachara rainforest and sip famous 7-layer tea before returning home.',
          activities: [
            { timeSlot: 'morning', title: 'Lawachara National Park Nature Trail', description: 'Guided walk through lush rainforest trails home to rare birds and Hoolock gibbons.', location: 'Lawachara, Sreemangal', durationMinutes: 120, approxCostBDT: 400, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Nilkantha Seven-Layer Tea & Manipuri Handicrafts', description: 'Try the signature 7-layer tea and buy authentic handloom Manipuri shawls before departure.', location: 'Sreemangal Town', durationMinutes: 100, approxCostBDT: 500, category: 'shopping' },
          ],
          meals: ['Breakfast', 'Seven-Layer Tea'],
        },
      ]);
    }

    if (norm.includes('sajek') || norm.includes('bandarban') || norm.includes('rangamati')) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: `Journey to ${destination} & Hilltop Sunset`,
          summary: `Travel up the winding mountain roads by 4x4 Chander Gari and check into your cloud-view cottage.`,
          activities: [
            { timeSlot: 'morning', title: `4x4 Chander Gari Ride into ${destination}`, description: 'Scenic mountain drive through misty green valleys with local convoy timing.', location: `Hill Road → ${destination}`, durationMinutes: 150, approxCostBDT: 900, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Cottage Check-in & Bamboo Chicken Lunch', description: 'Settle into your wooden balcony cottage and enjoy authentic Pahari bamboo chicken.', location: 'Ruilui Para', durationMinutes: 90, approxCostBDT: 550, category: 'meal' },
            { timeSlot: 'evening', title: 'Golden Sunset at Helipad Viewpoint', description: 'Watch dramatic clouds roll across the Lushai hills as the sun dips below the horizon.', location: 'Sajek Helipad', durationMinutes: 90, approxCostBDT: 100, category: 'relaxation' },
          ],
          meals: ['Pahari Lunch', 'Hilltop Dinner'],
        },
        {
          theme: 'Sunrise Above the Clouds & Konglak Hill Trek',
          summary: 'Wake early to witness the famous sea of clouds from Konglak Para, the highest peak in Sajek.',
          activities: [
            { timeSlot: 'morning', title: 'Dawn Sea-of-Clouds & Konglak Hill Hike', description: 'Gentle morning walk to Konglak Para for breathtaking 360-degree cloud views.', location: 'Konglak Para', durationMinutes: 120, approxCostBDT: 250, category: 'adventure' },
            { timeSlot: 'afternoon', title: 'Lushai Heritage Village & Cafe Relaxation', description: 'Explore local Lushai culture, traditional attire photos, and valley-view cafes.', location: 'Lushai Heritage Park', durationMinutes: 110, approxCostBDT: 400, category: 'sightseeing' },
            { timeSlot: 'evening', title: 'Stargazing & Barbeque Dinner', description: 'Cool mountain evening under clear skies with grilled dinner at your resort.', location: 'Resort Terrace', durationMinutes: 100, approxCostBDT: 600, category: 'meal' },
          ],
          meals: ['Breakfast', 'BBQ Dinner'],
        },
        {
          theme: 'Alutila Cave, Risang Waterfall & Return Journey',
          summary: 'Descend through Khagrachari with stops at Alutila natural cave and Risang waterfall.',
          activities: [
            { timeSlot: 'morning', title: 'Alutila Mysterious Cave & Hanging Bridge', description: 'Walk through the torch-lit natural mountain cave and Khagrachari viewpoint.', location: 'Alutila, Khagrachari', durationMinutes: 100, approxCostBDT: 300, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Risang Waterfall Stop & Return to Dhaka', description: 'Refresh at the scenic waterfall before lunch and evening transport back.', location: 'Risang, Khagrachari', durationMinutes: 110, approxCostBDT: 550, category: 'relaxation' },
          ],
          meals: ['Breakfast', 'Local Lunch'],
        },
      ]);
    }

    if (norm.includes('umrah') || norm.includes('makkah') || norm.includes('madinah')) {
      return this.buildFromTemplates(destination, daysCount, origin, 'flight', [
        {
          theme: 'Arrival in Jeddah, Transfer to Makkah & Umrah',
          summary: 'Fly from Dhaka to Jeddah, transfer comfortably to your Makkah hotel, and perform Umrah.',
          activities: [
            { timeSlot: 'morning', title: 'Flight Arrival in Jeddah & Transfer to Makkah', description: 'Meet airport representative and proceed to your hotel near Masjid al-Haram.', location: 'Jeddah → Makkah', durationMinutes: 120, approxCostBDT: 2500, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Hotel Rest & Preparation for Umrah', description: 'Check in, rest, and prepare calmly for Tawaf and Sa’i.', location: 'Makkah Hotel', durationMinutes: 120, approxCostBDT: 1200, category: 'meal' },
            { timeSlot: 'evening', title: 'Perform Umrah at Masjid al-Haram', description: 'Complete Tawaf around the Kaaba and Sa’i between Safa and Marwa in cooler evening hours.', location: 'Masjid al-Haram, Makkah', durationMinutes: 180, approxCostBDT: 0, category: 'sightseeing' },
          ],
          meals: ['Hotel Buffet'],
        },
        {
          theme: 'Makkah Ziyarah & Prayers at Masjid al-Haram',
          summary: 'Guided visits to historical Islamic sites around Makkah with generous prayer time at the Haram.',
          activities: [
            { timeSlot: 'morning', title: 'Guided Makkah Ziyarah Tour', description: 'Visit Jabal al-Noor, Mount Arafat, Mina, Muzdalifah, and Jabal Thawr by AC coach.', location: 'Makkah Historical Sites', durationMinutes: 180, approxCostBDT: 1800, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Rest & Halal Dining', description: 'Return to hotel for Zuhr/Asr prayers and traditional Arabian/Bangladeshi meals.', location: 'Abraj Al Bait / Haram Area', durationMinutes: 120, approxCostBDT: 1200, category: 'meal' },
            { timeSlot: 'evening', title: 'Maghrib, Isha & Quiet Ibadah', description: 'Peaceful evening prayers and recitation in Masjid al-Haram.', location: 'Masjid al-Haram', durationMinutes: 150, approxCostBDT: 0, category: 'relaxation' },
          ],
          meals: ['Breakfast', 'Dinner'],
        },
        {
          theme: 'Haramain High-Speed Train to Madinah & Masjid an-Nabawi',
          summary: 'Travel swiftly to Madinah al-Munawwarah and offer Salam at the Prophet’s Mosque.',
          activities: [
            { timeSlot: 'morning', title: 'Haramain High-Speed Rail to Madinah', description: 'Smooth 2h 15m train ride from Makkah to Madinah.', location: 'Makkah → Madinah', durationMinutes: 140, approxCostBDT: 3500, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Madinah Ziyarah (Masjid Quba & Mount Uhud)', description: 'Visit Masjid Quba, Masjid al-Qiblatayn, and the Martyrs of Uhud.', location: 'Madinah', durationMinutes: 150, approxCostBDT: 1500, category: 'sightseeing' },
            { timeSlot: 'evening', title: 'Prayers at Masjid an-Nabawi', description: 'Peaceful evening prayers under the iconic courtyard umbrellas.', location: 'Masjid an-Nabawi, Madinah', durationMinutes: 150, approxCostBDT: 0, category: 'relaxation' },
          ],
          meals: ['Breakfast', 'Halal Dinner'],
        },
      ]);
    }

    if (norm.includes('dubai')) {
      return this.buildFromTemplates(destination, daysCount, origin, 'flight', [
        {
          theme: 'Arrival, Downtown Dubai & Burj Khalifa Fountain Show',
          summary: 'Arrive in Dubai, settle into your hotel, and enjoy the iconic Dubai Mall & Burj Khalifa skyline.',
          activities: [
            { timeSlot: 'morning', title: 'Arrive at Dubai International Airport (DXB)', description: 'Airport transfer to Downtown or Deira hotel and quick refresh.', location: 'DXB → Hotel', durationMinutes: 90, approxCostBDT: 2200, category: 'travel' },
            { timeSlot: 'afternoon', title: 'Dubai Mall & Burj Khalifa At The Top', description: 'Ascend to the 124th-floor observation deck for breathtaking panoramic city views.', location: 'Downtown Dubai', durationMinutes: 150, approxCostBDT: 5500, category: 'sightseeing' },
            { timeSlot: 'evening', title: 'Dubai Fountain Show & Dinner', description: 'Watch the illuminated choreographed water show with Halal Middle Eastern dining.', location: 'Burj Lake Promenade', durationMinutes: 100, approxCostBDT: 2500, category: 'meal' },
          ],
          meals: ['Welcome Dinner'],
        },
        {
          theme: 'Old Dubai Creek, Palm Jumeirah & Evening Desert Safari',
          summary: 'Experience classic heritage souks in the morning and golden dunes with BBQ dinner in the evening.',
          activities: [
            { timeSlot: 'morning', title: 'Al Fahidi Historical District & Abra Boat Ride', description: 'Cross Dubai Creek on a wooden Abra to explore the Gold and Spice Souks.', location: 'Bur Dubai & Deira', durationMinutes: 120, approxCostBDT: 1200, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Premium Desert Safari & Dune Bashing', description: '4x4 sunset desert drive, camel ride, and sandboarding across golden dunes.', location: 'Lahbab Red Dunes', durationMinutes: 210, approxCostBDT: 4800, category: 'adventure' },
            { timeSlot: 'evening', title: 'Desert Camp BBQ Dinner & Tanoura Show', description: 'Enjoy Halal grilled buffet dinner under the desert stars.', location: 'Desert Camp', durationMinutes: 110, approxCostBDT: 1200, category: 'meal' },
          ],
          meals: ['Hotel Breakfast', 'Desert BBQ Dinner'],
        },
        {
          theme: 'Dubai Marina, Future Museum & Souvenir Shopping',
          summary: 'Explore modern landmarks, Marina walk, and last-minute shopping before departure.',
          activities: [
            { timeSlot: 'morning', title: 'Museum of the Future & Dubai Frame', description: 'Visit Dubai’s architectural icons and capture skyline photographs.', location: 'Sheikh Zayed Road', durationMinutes: 130, approxCostBDT: 4200, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Dubai Marina Walk & Shopping', description: 'Relaxed waterfront coffee and souvenir shopping before airport transfer.', location: 'Dubai Marina', durationMinutes: 120, approxCostBDT: 2200, category: 'shopping' },
          ],
          meals: ['Breakfast', 'Lunch'],
        },
      ]);
    }

    if (norm.includes('bangkok') || norm.includes('thailand')) {
      return this.buildFromTemplates(destination, daysCount, origin, 'flight', [
        {
          theme: 'Arrival in Bangkok & Chao Phraya River Sunset',
          summary: 'Fly into Suvarnabhumi, check into central Bangkok, and enjoy a riverside evening.',
          activities: [
            { timeSlot: 'morning', title: 'Arrive in Bangkok (BKK) & Hotel Check-in', description: 'Smooth airport rail/Grab transfer to Pratunam or Sukhumvit.', location: 'BKK → Central Bangkok', durationMinutes: 90, approxCostBDT: 1500, category: 'travel' },
            { timeSlot: 'afternoon', title: 'IconSiam Riverside & Halal Thai Street Food', description: 'Explore SookSiam indoor floating market with Halal Thai dishes and mango sticky rice.', location: 'IconSiam, Chao Phraya', durationMinutes: 140, approxCostBDT: 1400, category: 'meal' },
            { timeSlot: 'evening', title: 'Chao Phraya Sunset River Cruise', description: 'Glide past illuminated Wat Arun and riverside palaces at night.', location: 'Chao Phraya River', durationMinutes: 120, approxCostBDT: 2600, category: 'relaxation' },
          ],
          meals: ['Halal Thai Dinner'],
        },
        {
          theme: 'Grand Palace, Wat Arun & Pratunam / MBK Shopping',
          summary: 'Discover Bangkok’s royal heritage in the morning and famous shopping malls in the afternoon.',
          activities: [
            { timeSlot: 'morning', title: 'Grand Palace & Wat Arun Riverside Visit', description: 'Admire intricate Thai architecture and riverside spires.', location: 'Rattanakosin Island', durationMinutes: 150, approxCostBDT: 2200, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: 'Platinum Fashion Mall & MBK Center', description: 'Shop for apparel, electronics, and gifts in air-conditioned comfort.', location: 'Pratunam / Siam', durationMinutes: 150, approxCostBDT: 1800, category: 'shopping' },
            { timeSlot: 'evening', title: 'Asiatique Riverfront Night Market', description: 'Leisurely waterfront stroll, dining, and Ferris wheel skyline views.', location: 'Asiatique', durationMinutes: 110, approxCostBDT: 1400, category: 'meal' },
          ],
          meals: ['Hotel Breakfast', 'Dinner'],
        },
        {
          theme: 'Safari World / Floating Market & Departure',
          summary: 'Enjoy a lively morning excursion and last-minute treats before flying home.',
          activities: [
            { timeSlot: 'morning', title: 'Damnoen Saduak Floating Market / Safari World', description: 'Classic Thai canal boats or family wildlife park adventure.', location: 'Bangkok Outskirts', durationMinutes: 180, approxCostBDT: 2800, category: 'adventure' },
            { timeSlot: 'afternoon', title: 'Final Halal Lunch & Airport Transfer', description: 'Pick up Thai snacks and head smoothly to Suvarnabhumi Airport.', location: 'Central Bangkok → BKK', durationMinutes: 90, approxCostBDT: 1200, category: 'travel' },
          ],
          meals: ['Breakfast', 'Lunch'],
        },
      ]);
    }

    // Smart tailored itinerary for any other domestic or international destination
    return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
      {
        theme: `Arrival & First Impressions of ${destination}`,
        summary: `Travel from ${origin} to ${destination}, settle into your hotel, and enjoy an easy evening stroll.`,
        activities: [
          { timeSlot: 'morning', title: `Arrive in ${destination} & Hotel Check-in`, description: `Smooth arrival from ${origin} and check-in at your accommodation.`, location: `${destination} Central`, durationMinutes: 100, approxCostBDT: isDomestic ? 700 : 1800, category: 'travel' },
          { timeSlot: 'afternoon', title: `Welcome Local Lunch in ${destination}`, description: `Try signature regional dishes at a popular family-friendly restaurant.`, location: `${destination} City Center`, durationMinutes: 90, approxCostBDT: isDomestic ? 600 : 1400, category: 'meal' },
          { timeSlot: 'evening', title: `Golden-Hour Walk & Scenic Viewpoint`, description: `Take in the local atmosphere with a relaxed evening walk.`, location: `${destination} Promenade`, durationMinutes: 90, approxCostBDT: 250, category: 'relaxation' },
        ],
        meals: ['Welcome Lunch'],
      },
      {
        theme: `Top Landmarks & Cultural Highlights of ${destination}`,
        summary: `Spend a balanced day experiencing the most iconic sights and authentic flavors of ${destination}.`,
        activities: [
          { timeSlot: 'morning', title: `${destination} Iconic Landmarks Tour`, description: `Visit the top-rated natural and cultural attractions while the morning is cool.`, location: `${destination} Heritage Zone`, durationMinutes: 140, approxCostBDT: isDomestic ? 600 : 2000, category: 'sightseeing' },
          { timeSlot: 'afternoon', title: `Signature Dining & Local Cafe Break`, description: `Recharge with authentic local specialties and fresh tea or coffee.`, location: `${destination} Food Quarter`, durationMinutes: 90, approxCostBDT: isDomestic ? 650 : 1500, category: 'meal' },
          { timeSlot: 'evening', title: `Local Market & Artisan Exploration`, description: `Browse local crafts, spices, and souvenirs at a comfortable pace.`, location: `${destination} Main Market`, durationMinutes: 100, approxCostBDT: 500, category: 'shopping' },
        ],
        meals: ['Hotel Breakfast', 'Local Lunch'],
      },
      {
        theme: `Leisure Morning, Souvenirs & Departure from ${destination}`,
        summary: `Enjoy an unhurried final morning, pack your souvenirs, and depart comfortably.`,
        activities: [
          { timeSlot: 'morning', title: `Unhurried Breakfast & Scenic Photo Stop`, description: `Relax over breakfast and visit one final scenic corner of ${destination}.`, location: `${destination} Scenic Spot`, durationMinutes: 90, approxCostBDT: 400, category: 'relaxation' },
          { timeSlot: 'afternoon', title: `Farewell Meal & Return Transfer`, description: `Check out smoothly and begin your return journey to ${origin}.`, location: `${destination} → ${origin}`, durationMinutes: 100, approxCostBDT: isDomestic ? 600 : 1500, category: 'travel' },
        ],
        meals: ['Breakfast', 'Farewell Lunch'],
      },
    ]);
  }

  private buildFromTemplates(
    destination: string,
    daysCount: number,
    origin: string,
    transportMode: 'flight' | 'train' | 'bus' | 'launch',
    templates: Array<{
      theme: string;
      summary: string;
      activities: Array<{
        timeSlot: 'morning' | 'afternoon' | 'evening' | 'night';
        title: string;
        description: string;
        location: string;
        durationMinutes: number;
        approxCostBDT: number;
        category: 'sightseeing' | 'meal' | 'travel' | 'relaxation' | 'adventure' | 'shopping';
      }>;
      meals: string[];
    }>
  ): DayPlan[] {
    const days: DayPlan[] = [];

    for (let d = 1; d <= daysCount; d++) {
      let tpl;
      if (d === 1) {
        tpl = templates[0];
      } else if (d === daysCount && templates.length >= 3) {
        tpl = templates[templates.length - 1];
      } else if (d === 2 && templates.length >= 2) {
        tpl = templates[1];
      } else {
        // Extra middle days for 4+ day trips
        tpl = {
          theme: `Day ${d}: Hidden Gems & Leisure in ${destination}`,
          summary: `Explore quieter viewpoints, optional excursions, and local cafés around ${destination}.`,
          activities: [
            { timeSlot: 'morning' as const, title: `Morning Excursion around ${destination}`, description: `Discover a scenic nearby viewpoint or local attraction outside the main crowd.`, location: `${destination} Outskirts`, durationMinutes: 130, approxCostBDT: 700, category: 'sightseeing' as const },
            { timeSlot: 'afternoon' as const, title: `Authentic Regional Lunch`, description: `Enjoy fresh local cuisine recommended for travelers.`, location: `${destination} Center`, durationMinutes: 85, approxCostBDT: 650, category: 'meal' as const },
            { timeSlot: 'evening' as const, title: `Free Time & Sunset Relaxation`, description: `Rest at your hotel, explore cafés, or capture evening photos.`, location: destination, durationMinutes: 100, approxCostBDT: 300, category: 'relaxation' as const },
          ],
          meals: ['Hotel Breakfast', 'Local Lunch'],
        };
      }

      const activities = tpl.activities.map((a, idx) => ({
        id: `act-${d}-${idx + 1}`,
        ...a,
      }));

      const dayBudgetBDT = activities.reduce((sum, a) => sum + a.approxCostBDT, 0);

      days.push({
        dayNumber: d,
        theme: tpl.theme,
        summary: tpl.summary,
        activities,
        travelLegs:
          d === 1
            ? [
                {
                  id: `leg-1-1`,
                  from: origin,
                  to: destination,
                  mode: transportMode,
                  durationMinutes: transportMode === 'flight' ? 65 : transportMode === 'train' ? 360 : 420,
                  approxCostBDT: transportMode === 'flight' ? 4200 : transportMode === 'train' ? 850 : 1400,
                  operatorSuggestion:
                    transportMode === 'flight'
                      ? 'US-Bangla / Biman Bangladesh'
                      : transportMode === 'train'
                      ? 'Bangladesh Railway Intercity'
                      : 'Green Line / Shohagh AC',
                },
              ]
            : [],
        mealsIncluded: tpl.meals,
        dayBudgetBDT,
      });
    }

    return days;
  }
}
