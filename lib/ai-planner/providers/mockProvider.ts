import { AIProvider, PlannerContext } from './interface';
import {
  TripPlan,
  PlanDiff,
  PlannerFormInput,
  DayPlan,
  RealOption,
  PracticalInfo,
  GroupSummary,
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
import {
  getBusTerminalLabel,
  resolveCityTransportProfile,
} from '@/lib/transport/cityTerminals';

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

function getTourTypeLabel(type: PlannerFormInput['tripType']): string {
  switch (type) {
    case 'university_rag_tour':
      return 'University Rag Tour';
    case 'study_tour':
      return 'Dept. Study Tour';
    case 'batch_reunion':
      return 'Batch Reunion Tour';
    case 'corporate_retreat':
      return 'Corporate Team Retreat';
    case 'friends_group':
    default:
      return 'Friends Group Tour';
  }
}

export class MockAIProvider implements AIProvider {
  name = 'mock';

  async generatePlan(input: PlannerFormInput, _context?: PlannerContext): Promise<TripPlan> {
    const destMeta = resolveDestinationMeta(input.destination || "Cox's Bazar");
    const destination = destMeta.canonical;
    const origin = input.origin || 'Dhaka';
    const durationDays = Math.max(1, Math.min(14, input.durationDays || 3));
    const durationNights = Math.max(0, durationDays - 1);
    const defaultStart = addDays(new Date().toISOString().split('T')[0], 5);
    const startDate = input.startDate || defaultStart;
    const endDate = input.endDate || addDays(startDate, durationNights || 1);

    const memberCount = Math.max(2, (input.travelers?.adults || 30) + (input.travelers?.children || 0));
    const roomSharing = input.roomSharing || (memberCount >= 8 ? 'quad' : 'twin');
    const bedsPerRoom = roomSharing === 'quad' ? 4 : roomSharing === 'triple' ? 3 : 2;
    const roomsNeeded = Math.max(1, Math.ceil(memberCount / bedsPerRoom));

    const minStars =
      input.hotelStarLevel === '5_star'
        ? 5
        : input.hotelStarLevel === '4_star'
        ? 4
        : input.hotelStarLevel === '3_star'
        ? 3
        : undefined;

    const originProfile = resolveCityTransportProfile(origin);
    // 1. Retrieve grounded transport, stay & destination metadata
    const [flights, hotels, busTrips, launchTrips, trains, packages, visaInfo, weather, exchangeRate] =
      await Promise.all([
        searchFlightsTool({
          from: originProfile.airportCode || 'DAC',
          to: destMeta.airportCode,
          departureDate: startDate,
          passengers: Math.min(9, memberCount),
        }),
        searchHotelsTool({
          destination,
          checkIn: startDate,
          checkOut: endDate,
          guests: memberCount,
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
        searchPackagesTool({ destination }),
        getVisaInfoTool(destination),
        getWeatherSummaryTool(destination, input.flexibleMonth),
        getExchangeRateTool('USD', 'BDT'),
      ]);

    // Prioritize group-economical choices unless 4/5-star corporate retreat is selected
    const preferPremium = input.hotelStarLevel === '5_star' || input.tripType === 'corporate_retreat';
    const sortedBuses = [...busTrips].sort((a, b) => (preferPremium ? b.priceBDT - a.priceBDT : a.priceBDT - b.priceBDT));
    const sortedTrains = [...trains].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedLaunches = [...launchTrips].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedFlights = [...flights].sort((a, b) => a.priceBDT - b.priceBDT);
    const sortedHotels = [...hotels].sort((a, b) => (preferPremium ? b.priceBDT - a.priceBDT : a.priceBDT - b.priceBDT));

    // Order options so index 0 matches the group's primary transport mode
    const realOptions: RealOption[] = [];
    if (!destMeta.isDomestic || input.preferredTransport === 'flight') {
      realOptions.push(...sortedFlights.slice(0, 2));
      if (destMeta.isDomestic && sortedBuses[0]) realOptions.push(sortedBuses[0]);
    } else if (input.preferredTransport === 'train') {
      realOptions.push(...sortedTrains.slice(0, 2));
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
    } else if (input.preferredTransport === 'launch') {
      realOptions.push(...sortedLaunches.slice(0, 2));
      if (sortedBuses[0]) realOptions.push(sortedBuses[0]);
    } else {
      // Bus is the primary workhorse for University Rag Tours & Batch Trips
      realOptions.push(...sortedBuses.slice(0, 2));
      if (sortedTrains[0]) realOptions.push(sortedTrains[0]);
      if (sortedFlights[0]) realOptions.push(sortedFlights[0]);
    }

    if (sortedHotels.length > 0) realOptions.push(...sortedHotels.slice(0, 2));
    if (packages.length > 0) realOptions.push(packages[0]);

    // 2. Build Group-Specific Itinerary
    const tourLabel = getTourTypeLabel(input.tripType);
    const rawDays = this.createGroupItineraryDays(
      destination,
      durationDays,
      origin,
      input,
      destMeta.isDomestic,
      memberCount,
      tourLabel
    );

    const { repairedDays } = validateAndRepairItinerary(rawDays, startDate, endDate);

    // 3. Calculate Group Budget (Route- & Quad / Triple / Twin Sharing aware)
    const budget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: realOptions,
      travelers: { adults: memberCount, children: 0, infants: 0 },
      roomSharing,
      origin,
      destination,
      preferredTransport: input.preferredTransport,
      hotelStarLevel: input.hotelStarLevel,
      interests: input.interests,
      exchangeRateBDTPerUSD: exchangeRate.rate,
    });

    // 4. Organizer Practical Info & Group Safety Checklist
    const practicalDetails = this.getGroupPracticalDetails(destination, destMeta.isDomestic, memberCount, roomSharing, roomsNeeded);
    const practicalInfo: PracticalInfo = {
      destinationName: destination,
      bestTimeToVisit: weather.bestTime || 'October to March',
      weatherSummary: weather.summary,
      localTransportTips: practicalDetails.localTransportTips,
      safetyNotes: practicalDetails.safetyNotes,
      visaAndDocuments: {
        requiresVisa: visaInfo.requiresVisa,
        visaType: destMeta.isDomestic
          ? 'Group Organizer Document Pack (Student ID / NID)'
          : visaInfo.visaType,
        documentChecklist: destMeta.isDomestic
          ? [
              'Original NID & University / Institution Student ID card for every participant',
              'Printed Group Rooming List & Emergency Contact Sheet (CR / Organizer copies)',
              'Reserved Bus Charter / Train / Hotel Booking Confirmation Voucher',
              'Group First-Aid Kit & Coordinator Roll-Call Attendance Sheet',
            ]
          : visaInfo.documentChecklist,
        officialPortalUrl: visaInfo.officialPortalUrl,
        officialDisclaimer: destMeta.isDomestic
          ? 'Student ID & valid NID are required for hotel check-in, train tickets, and hill-tract checkpoints.'
          : visaInfo.officialDisclaimer,
      },
      currencyAndPlug: {
        localCurrency: practicalDetails.localCurrency,
        approxExchangeRate: `1 USD ≈ ৳${exchangeRate.rate.toFixed(1)} BDT`,
        powerPlugType: practicalDetails.powerPlugType,
        cardAcceptance: practicalDetails.cardAcceptance,
      },
      festivalAndPeakWarnings: practicalDetails.peakWarnings,
      isVerifiedData: visaInfo.isVerified,
      officialSourceCitation: `Group Tour Planner • ${visaInfo.source} • ${weather.source}`,
    };

    const busesNeeded = Math.max(1, Math.ceil(memberCount / 40));
    const transportPlanLabel =
      !destMeta.isDomestic || input.preferredTransport === 'flight'
        ? `Group Air Booking (${memberCount} Seats)`
        : input.preferredTransport === 'train'
        ? `Intercity Train Group Allocation (${memberCount} Seats)`
        : input.preferredTransport === 'launch'
        ? `Chartered Vessel / Group Cabins (${memberCount} Members)`
        : `${busesNeeded} × Reserved ${memberCount <= 28 ? '30-Seat Coaster / Minibus' : '40-Seat Tourist Coach'} (${memberCount} Members)`;

    const groupSummary: GroupSummary = {
      tourType: input.tripType,
      tourTypeLabel: tourLabel,
      groupName: input.groupName?.trim() || '',
      memberCount,
      roomSharing,
      roomsNeeded,
      transportPlanLabel,
      originTerminal: getBusTerminalLabel(origin, 'boarding'),
      destinationTerminal: getBusTerminalLabel(destination, 'dropping'),
    };

    const cleanGroupName = input.groupName?.trim();
    const title = cleanGroupName
      ? `${durationDays}-Day ${cleanGroupName} — ${destination}`
      : `${durationDays}-Day ${destination} ${tourLabel} (${memberCount} Members)`;

    const sharingText =
      roomSharing === 'quad' ? 'Quad Share (4/room)' : roomSharing === 'triple' ? 'Triple Share (3/room)' : 'Twin Share (2/room)';

    const tripId = `trip-${Date.now().toString(36)}`;
    return {
      id: tripId,
      title,
      destinationSummary: `${destination} • ${durationDays} Days / ${durationNights} Nights • ${memberCount} Members • ${roomsNeeded} Rooms (${sharingText})`,
      origin,
      startDate,
      endDate,
      durationDays,
      durationNights,
      travelers: { adults: memberCount, children: 0, infants: 0 },
      groupSummary,
      currency: input.currency,
      budget,
      days: repairedDays,
      realOptions,
      practicalInfo,
      alternativeSuggestions: practicalDetails.alternatives,
      honestDisclaimer:
        'AI-generated group tour estimate. Final bus charter, train seats, and hotel group rates are confirmed at booking.',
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
    const memberCount = Math.max(2, currentPlan.travelers.adults + currentPlan.travelers.children);
    let roomSharing = currentPlan.groupSummary?.roomSharing || 'quad';
    let assistantReply = '';

    // 1. Swap any two days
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
        assistantReply = `Swapped Day ${idxA + 1} and Day ${idxB + 1} in your ${destName} group schedule.`;
      } else {
        assistantReply = `Your group tour has ${updatedDays.length} days, so pick two days between 1 and ${updatedDays.length} to swap.`;
      }
    }
    // 2. Lower per-person fee / student budget mode
    else if (
      text.includes('cheap') ||
      text.includes('budget') ||
      text.includes('less cost') ||
      text.includes('lower') ||
      text.includes('save') ||
      text.includes('chanda') ||
      text.includes('per-person') ||
      text.includes('econom')
    ) {
      roomSharing = 'quad';
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          if (act.approxCostBDT > 150) {
            act.approxCostBDT = Math.max(100, Math.round(act.approxCostBDT * 0.72));
            if (!act.title.includes('(Student Saver)')) {
              act.title = `${act.title} (Student Saver)`;
            }
          }
        });
        day.travelLegs.forEach((leg) => {
          leg.approxCostBDT = Math.max(300, Math.round(leg.approxCostBDT * 0.75));
        });
        day.dayBudgetBDT = day.activities.reduce((s, a) => s + a.approxCostBDT, 0);
      });

      const transportOpts = updatedOptions
        .filter((o) => ['BUS', 'TRAIN', 'LAUNCH', 'FLIGHT'].includes(o.productType))
        .sort((a, b) => a.priceBDT - b.priceBDT);
      const hotelOpts = updatedOptions
        .filter((o) => o.productType === 'HOTEL')
        .sort((a, b) => a.priceBDT - b.priceBDT);
      const otherOpts = updatedOptions.filter(
        (o) => !['BUS', 'TRAIN', 'LAUNCH', 'FLIGHT', 'HOTEL'].includes(o.productType)
      );

      if (hotelOpts.length > 0 && hotelOpts[0].priceBDT > 3500) {
        hotelOpts[0] = {
          ...hotelOpts[0],
          priceBDT: Math.round(hotelOpts[0].priceBDT * 0.72),
          pricePaisa: Math.round(hotelOpts[0].priceBDT * 72),
          title: hotelOpts[0].title.includes('Group Stay')
            ? hotelOpts[0].title
            : `${hotelOpts[0].title} — Economy Group Wing`,
        };
      }
      updatedOptions = [...transportOpts, ...hotelOpts, ...otherOpts];
      assistantReply =
        'Optimized for student/group savings: switched rooms to Quad Share (4/room), selected economical coach/train options, and reduced per-member activity costs.';
    }
    // 3. Add Bonfire, BBQ & Rag Cultural Gala Night
    else if (
      text.includes('bonfire') ||
      text.includes('bbq') ||
      text.includes('gala') ||
      text.includes('cultural') ||
      text.includes('music') ||
      text.includes('acoustic') ||
      text.includes('concert') ||
      text.includes('dj')
    ) {
      const targetIdx = updatedDays.length > 1 ? 1 : 0;
      updatedDays[targetIdx].activities.push({
        id: `act-gala-${Date.now()}`,
        timeSlot: 'night',
        title: `Rag Tour Bonfire, BBQ Dinner & Acoustic Cultural Night`,
        description: `Private group bonfire gathering for all ${memberCount} members with live guitar jamming, batch awards, and BBQ dinner.`,
        location: `${destName} Resort Ground / Beachfront`,
        durationMinutes: 150,
        approxCostBDT: 550,
        category: 'cultural',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added a Bonfire, BBQ & Acoustic Cultural Night for ${memberCount} members on Day ${targetIdx + 1} night!`;
    }
    // 4. Add Group Sports & Batch Jersey Photo Shoot
    else if (
      text.includes('sport') ||
      text.includes('cricket') ||
      text.includes('football') ||
      text.includes('game') ||
      text.includes('jersey') ||
      text.includes('photo')
    ) {
      const targetIdx = updatedDays.length > 1 ? 1 : 0;
      updatedDays[targetIdx].activities.push({
        id: `act-sports-${Date.now()}`,
        timeSlot: 'afternoon',
        title: `Batch Jersey Group Photo Shoot & Friendly Cricket/Football Match`,
        description: `Coordinated batch T-shirt photography session followed by a 6-over team cricket or beach football tournament.`,
        location: `${destName} Open Ground`,
        durationMinutes: 120,
        approxCostBDT: 150,
        category: 'adventure',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added Batch Jersey Group Photo Shoot & Sports Match to Day ${targetIdx + 1}.`;
    }
    // 5. Add 1 more day
    else if (text.includes('add a day') || text.includes('extra day') || text.includes('add day') || text.includes('extend')) {
      if (updatedDays.length < 14) {
        const newDayNum = updatedDays.length + 1;
        updatedDays.push({
          dayNumber: newDayNum,
          date: currentPlan.startDate ? addDays(currentPlan.startDate, newDayNum - 1) : undefined,
          theme: `Extra Batch Exploration & Group Games in ${destName}`,
          summary: `Enjoy an extra group day with unhurried sightseeing, batch memories, and local lunch.`,
          activities: [
            {
              id: `act-extra-${Date.now()}-1`,
              timeSlot: 'morning',
              title: `Group Breakfast & Sunrise Photo Walk`,
              description: 'Gather the whole squad for morning tea, breakfast, and candid batch portraits.',
              location: `${destName} Scenic Point`,
              durationMinutes: 90,
              approxCostBDT: 250,
              category: 'meal',
            },
            {
              id: `act-extra-${Date.now()}-2`,
              timeSlot: 'afternoon',
              title: `Group Excursion & Souvenir Bazaar`,
              description: 'Visit one extra local attraction by reserved transport and shop for regional snacks.',
              location: `${destName} Center`,
              durationMinutes: 130,
              approxCostBDT: 400,
              category: 'sightseeing',
            },
          ],
          travelLegs: [],
          mealsIncluded: ['Group Breakfast', 'Group Lunch'],
          dayBudgetBDT: 650,
        });
        durationDays = updatedDays.length;
        durationNights = Math.max(0, durationDays - 1);
        if (currentPlan.startDate) {
          endDate = addDays(currentPlan.startDate, durationNights || 1);
        }
        assistantReply = `Extended the group tour to ${durationDays} days / ${durationNights} nights and recalculated per-person fees.`;
      } else {
        assistantReply = 'Group tour duration is at the maximum 14 days.';
      }
    }
    // 6. Remove last day
    else if (text.includes('shorter') || text.includes('remove last day') || text.includes('remove day')) {
      if (updatedDays.length > 1) {
        const removed = updatedDays.pop();
        durationDays = updatedDays.length;
        durationNights = Math.max(0, durationDays - 1);
        if (currentPlan.startDate) {
          endDate = addDays(currentPlan.startDate, durationNights || 1);
        }
        assistantReply = `Removed Day ${removed?.dayNumber} so your group tour is now ${durationDays} days / ${durationNights} nights.`;
      } else {
        assistantReply = 'Cannot shorten below 1 day.';
      }
    }
    // 7. Switch transport mode (train / bus / flight)
    else if (text.includes('train') || text.includes('bus') || text.includes('flight') || text.includes('launch')) {
      const desiredType = text.includes('train')
        ? 'TRAIN'
        : text.includes('flight')
        ? 'FLIGHT'
        : text.includes('launch')
        ? 'LAUNCH'
        : 'BUS';
      const matching = updatedOptions.filter((o) => o.productType === desiredType);
      const rest = updatedOptions.filter((o) => o.productType !== desiredType);
      if (matching.length > 0) {
        updatedOptions = [...matching, ...rest];
        assistantReply = `Prioritized ${desiredType.toLowerCase()} options for your group and recalculated the per-person fee.`;
      } else {
        assistantReply = `No direct ${desiredType.toLowerCase()} option is available for ${destName} in this route — kept the best group transport options.`;
      }
    }
    // 8. Custom Group Activity
    else {
      const cleanReq = instruction.trim().slice(0, 90);
      const targetIdx = updatedDays.length > 1 ? 1 : 0;
      updatedDays[targetIdx].activities.push({
        id: `act-custom-${Date.now()}`,
        timeSlot: 'afternoon',
        title: `Group Activity: ${cleanReq}`,
        description: `Organized group session ("${cleanReq}") scheduled for all ${memberCount} members in ${destName}.`,
        location: destName,
        durationMinutes: 90,
        approxCostBDT: 300,
        category: 'sightseeing',
      });
      updatedDays[targetIdx].dayBudgetBDT = updatedDays[targetIdx].activities.reduce((s, a) => s + a.approxCostBDT, 0);
      assistantReply = `Added "${cleanReq}" to Day ${targetIdx + 1} for your group and updated the per-person budget.`;
    }

    const { repairedDays } = validateAndRepairItinerary(updatedDays, currentPlan.startDate, endDate);
    const bedsPerRoom = roomSharing === 'quad' ? 4 : roomSharing === 'triple' ? 3 : 2;
    const roomsNeeded = Math.max(1, Math.ceil(memberCount / bedsPerRoom));

    const newBudget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: updatedOptions,
      travelers: currentPlan.travelers,
      roomSharing,
      origin: currentPlan.origin,
      destination: destName,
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
      destinationSummary: `${destName} • ${durationDays} Days / ${durationNights} Nights • ${memberCount} Members • ${roomsNeeded} Rooms (${
        roomSharing === 'quad' ? 'Quad Share' : roomSharing === 'triple' ? 'Triple Share' : 'Twin Share'
      })`,
      groupSummary: currentPlan.groupSummary
        ? { ...currentPlan.groupSummary, roomSharing, roomsNeeded }
        : undefined,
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
    _messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string> {
    const destination = context.destination || "Cox's Bazar";
    const fullResponse = `I'm your Horizon Voyages **Group & University Rag Tour Assistant**! Tell me your destination, batch/group size, days, and per-person budget — for example: *"40 students University Rag Tour to ${destination} for 3 days under 5,500 per person from Dhaka"*.`;

    const words = fullResponse.split(' ');
    let accumulated = '';
    for (let i = 0; i < words.length; i++) {
      const chunk = words[i] + (i === words.length - 1 ? '' : ' ');
      accumulated += chunk;
      onChunk(chunk);
    }
    return accumulated;
  }

  private getGroupPracticalDetails(
    destination: string,
    isDomestic: boolean,
    memberCount: number,
    roomSharing: string,
    roomsNeeded: number
  ) {
    const norm = destination.toLowerCase();
    const busesNeeded = Math.max(1, Math.ceil(memberCount / 40));

    if (norm.includes("cox's bazar")) {
      return {
        localTransportTips: `Book ${busesNeeded} reserved 40-seat coach(es) directly to Kolatoli, and reserve 3–4 open Chander Garis (jeeps) or Hop-on buses together for the Marine Drive & Inani group convoy.`,
        safetyNotes:
          'Appoint 2 batch safety coordinators for beach swimming (stay inside green-flag zones, never swim after dusk). Carry first-aid kit, ORS, and emergency contacts (999 / Tourist Police 01320-160000).',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz)',
        cardAcceptance: `Pre-assign ${roomsNeeded} rooms (${roomSharing} sharing) in advance with hotel manager; pay deposits via bKash/bank transfer.`,
        peakWarnings: 'Nov–Feb weekends fill fast for 30+ student groups — lock coaches and Kolatoli hotel floors 2–3 weeks prior.',
        alternatives: [
          'Organize an evening prize-giving & farewell crest distribution during the Day 2 BBQ Night.',
          'Reserve matching batch Rag Tour T-shirts/jerseys for Day 2 Inani Beach group drone/DSLR photoshoot.',
          'Assign separate sub-committees: Transport Lead, Mess/Food Lead, Treasury Lead, and First-Aid Lead.',
        ],
      };
    }

    if (norm.includes('sajek')) {
      const jeepsNeeded = Math.max(1, Math.ceil(memberCount / 12));
      return {
        localTransportTips: `Reserve ${busesNeeded} tourist bus(es) to Khagrachari town, then pre-book ${jeepsNeeded} Chander Garis (4x4 jeeps, 12 members/jeep) to reach the 10:30 AM or 3:00 PM army-escorted convoy.`,
        safetyNotes:
          'MANDATORY: Every student/member must carry their original NID card (or Passport/Birth Cert + Student ID) for hill-tract army checkpoints. Robi & Teletalk have the best signal at Ruilui Para.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (Carry group power strips & power banks — hilltop resorts run on generator/solar at set hours)',
        cardAcceptance: 'Limited ATMs after Khagrachari; collect batch fees beforehand in cash + bKash.',
        peakWarnings: `Thursday–Friday nights sell out rapidly for ${roomsNeeded}-room group blocks — confirm cottages at least 2 weeks ahead.`,
        alternatives: [
          'Coordinate a 5:30 AM group hike to Konglak Hill for sunrise above the clouds.',
          'Order traditional Bamboo Chicken & Bamboo Biryani together with your resort chef at night.',
          'Pause the bus convoy on the return leg at Alutila Mystery Cave & Risang Waterfall.',
        ],
      };
    }

    if (norm.includes('sylhet') || norm.includes('sreemangal')) {
      const boatsNeeded = Math.max(1, Math.ceil(memberCount / 7));
      return {
        localTransportTips: `Travel overnight by reserved coach or book group seats on Parabat / Kalni Express train; reserve local Leguna/Laguna vans or microbuses and ~${boatsNeeded} wooden boats together at Ratargul Swamp Forest.`,
        safetyNotes:
          'Wear non-slip sneakers at Sada Pathor & Jaflong river stones. Keep life jackets mandatory during Ratargul boat rides and follow group whistle/roll-call times.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz)',
        cardAcceptance: 'bKash/Nagad & city ATMs available in Zindabazar & Sreemangal; carry small cash for boatmen and tea stalls.',
        peakWarnings: 'Book Panshi / Pach Bhai restaurant tables 2 hours before arrival when dining as a 25+ group.',
        alternatives: [
          'Hold a group Q&A / faculty talk & tea session near Malnicherra or Sreemangal Tea Museum for Study Tours.',
          'Arrange a group tasting stop at Nilkantha Seven-Layer Tea Cabin.',
          'Play friendly batch cricket/volleyball along the open banks near Sada Pathor.',
        ],
      };
    }

    if (norm.includes('bandarban')) {
      const jeepsNeeded = Math.max(1, Math.ceil(memberCount / 12));
      return {
        localTransportTips: `Reserve coach(es) to Bandarban bus terminal, then hire ${jeepsNeeded} local Chander Garis (12 seats each) as a unified group convoy for Nilgiri, Chimbuk, and Nilachal.`,
        safetyNotes:
          'Carry original NID + Student ID for every group member at police/army checkpoints. Wear grip shoes around Shoilo Propat slippery rocks.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (220V, 50Hz)',
        cardAcceptance: 'Cash and bKash are best for hill-tract markets and Meghla boating tickets.',
        peakWarnings: 'Winter fog at Nilgiri is best between 6:30 AM and 8:30 AM — schedule coach arrival early.',
        alternatives: [
          'Book a hill cottage group BBQ night overlooking Bandarban valley.',
          'Stop together at Meghla Tourist Complex for suspension-bridge photos and lakeside kayaking.',
          'Include Golden Temple (Buddha Dhatu Jadi) before noon closing hours.',
        ],
      };
    }

    if (norm.includes('sundarban')) {
      return {
        localTransportTips: `Charter a dedicated river tourist vessel from Khulna Jailkhana Ghat or Mongla for ${memberCount} guests — sleeping cabins, dining hall, and small forest dinghy boats are all bundled.`,
        safetyNotes:
          'Submit the complete Student ID / NID manifest 48 hours before departure for Forest Department permits & armed guard assignment. Never leave group lines on forest trails.',
        localCurrency: 'Bangladeshi Taka (BDT / ৳)',
        powerPlugType: 'Type C, D, G (Onboard ship generator hours)',
        cardAcceptance: 'All 3 days of meals & permits are pre-settled with the vessel operator.',
        peakWarnings: 'Cruising season runs strictly Nov–Mar — reserve the full ship charter 1 month prior.',
        alternatives: [
          'Host a Rag Tour Acoustic Music & Farewell Night on the upper open deck under the stars.',
          'Hold morning wildlife & mangrove ecology briefing at Kotka Watchtower.',
          'Stop by Sixty Dome Mosque (Shat Gombuj) in Bagerhat on the return coach drive.',
        ],
      };
    }

    return {
      localTransportTips: `Coordinate ${busesNeeded} group vehicle(s) or reserved group transport with fixed assembly & roll-call checkpoints for all ${memberCount} members.`,
      safetyNotes:
        'Keep a printed participant manifest with emergency phone numbers, hotel room allocations, and a stocked group first-aid kit.',
      localCurrency: isDomestic ? 'Bangladeshi Taka (BDT / ৳)' : 'Local Currency / USD (Endorsed Card)',
      powerPlugType: isDomestic ? 'Type C, D, G (220V, 50Hz)' : 'Universal travel adapter recommended',
      cardAcceptance: isDomestic
        ? 'Assign a single group treasurer with bKash/cash float to settle group meals & entry tickets quickly.'
        : 'Carry dual-currency Visa/Mastercard + local currency float.',
      peakWarnings: `Lock ${roomsNeeded}-room group blocks (${roomSharing} sharing) at least 2–3 weeks before departure.`,
      alternatives: [
        `Schedule an evening cultural / bonfire session with batch award ceremony.`,
        `Set a fixed dress code (Batch T-shirt / Jersey) on Day 2 for unified group photos.`,
        `Appoint clear coordinator roles: Transport, Catering, Finance, and Medical.`,
      ],
    };
  }

  private createGroupItineraryDays(
    destination: string,
    daysCount: number,
    origin: string,
    input: PlannerFormInput,
    isDomestic: boolean,
    memberCount: number,
    tourLabel: string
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

    if (norm.includes("cox's bazar")) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: `Campus Assembly, Arrival & Beach Football/Cricket Tournament`,
          summary: `${memberCount}-member ${tourLabel} rolls out from ${origin}, checks into Kolatoli group rooms, and hits the waves together.`,
          activities: [
            { timeSlot: 'morning', title: `Group Arrival from ${origin} & Resort Room Check-in`, description: `Coordinator distributes ${Math.ceil(memberCount / 4)} room keys (shared wings) with welcome snacks & fresh-up break.`, location: 'Kolatoli Hotel Zone', durationMinutes: 100, approxCostBDT: 300, category: 'travel' },
            { timeSlot: 'afternoon', title: `Batch Biryani / Seafood Group Lunch`, description: `Pre-ordered set group meal with fresh Rupchanda/chicken platter for all ${memberCount} members.`, location: 'Kolatoli Dining Hall', durationMinutes: 90, approxCostBDT: 350, category: 'meal' },
            { timeSlot: 'evening', title: `Sunset Walk, Batch Football & Cricket on Kolatoli Beach`, description: `Friendly inter-batch beach football/cricket match followed by golden-hour group photos.`, location: 'Kolatoli & Sugandha Beach', durationMinutes: 130, approxCostBDT: 100, category: 'adventure' },
          ],
          meals: ['Group Lunch', 'Evening Tea & Snacks'],
        },
        {
          theme: `Marine Drive Convoy, Batch Jersey Shoot & Bonfire Gala Night`,
          summary: `Scenic Marine Drive Chander Gari convoy to Himchari & Inani, ending with Rag Tour Bonfire, BBQ & Live Acoustic Night!`,
          activities: [
            { timeSlot: 'morning', title: `Marine Drive Jeep Convoy & Himchari Viewpoint`, description: `Reserved open-jeep convoy along Marine Drive with panoramic hilltop group photography.`, location: 'Himchari, Marine Drive', durationMinutes: 130, approxCostBDT: 350, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: `Inani Coral Beach & Batch Jersey Group Photo Shoot`, description: `Mandatory batch T-shirt/jersey photoshoot on coral boulders plus fresh coconut water & coastal lunch.`, location: 'Inani Beach', durationMinutes: 150, approxCostBDT: 400, category: 'meal' },
            { timeSlot: 'night', title: `Rag Tour Bonfire, BBQ Dinner & Acoustic Cultural Night`, description: `Music jam, batch senior/junior farewell tributes, fun awards, and charcoal BBQ feast.`, location: 'Hotel Courtyard / Private Beach Zone', durationMinutes: 160, approxCostBDT: 600, category: 'cultural' },
          ],
          meals: ['Hotel Group Breakfast', 'Inani Lunch', 'BBQ Gala Dinner'],
        },
        {
          theme: `Burmese Market Souvenirs & Return Coach Journey`,
          summary: `Final group breakfast, souvenir shopping for friends & family, and coordinated bus ride back to ${origin}.`,
          activities: [
            { timeSlot: 'morning', title: `Burmese Market Group Shopping & Room Check-out`, description: `Pick up coastal handicrafts, pickles, and pearls before final luggage roll-call.`, location: "Burmese Market, Cox's Bazar", durationMinutes: 110, approxCostBDT: 250, category: 'shopping' },
            { timeSlot: 'afternoon', title: `Farewell Lunch & Departure Convoy to ${origin}`, description: `Last group meal together before boarding reserved coach(es) home with music on board.`, location: `Cox's Bazar → ${origin}`, durationMinutes: 100, approxCostBDT: 350, category: 'travel' },
          ],
          meals: ['Group Breakfast', 'Farewell Lunch'],
        },
      ]);
    }

    if (norm.includes('sajek')) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: `Khagrachari Arrival, Chander Gari Convoy & Helipad Jam`,
          summary: `Board reserved 4x4 Chander Gari convoy into the clouds of Ruilui Para and gather at Sajek Helipad for sunset.`,
          activities: [
            { timeSlot: 'morning', title: `Khagrachari Breakfast & Group Chander Gari Briefing`, description: `Verify original NIDs for army convoy entry and load backpacks onto reserved 4x4 jeeps.`, location: 'Khagrachari Town → Baghaichhari', durationMinutes: 160, approxCostBDT: 450, category: 'travel' },
            { timeSlot: 'afternoon', title: `Hilltop Cottage Check-in & Traditional Hill Lunch`, description: `Settle into group cottages along Ruilui ridge and enjoy hot rice, bharta, and hill chicken.`, location: 'Ruilui Para, Sajek', durationMinutes: 100, approxCostBDT: 350, category: 'meal' },
            { timeSlot: 'evening', title: `Sajek Helipad Sunset & Midnight Acoustic Session`, description: `Watch clouds roll over Mizoram border peaks followed by guitar singing & campfire games.`, location: 'Sajek Helipad', durationMinutes: 140, approxCostBDT: 250, category: 'cultural' },
          ],
          meals: ['Khagrachari Breakfast', 'Ruilui Lunch', 'BBQ Campfire Dinner'],
        },
        {
          theme: `Konglak Sunrise, Bamboo Chicken Feast & Alutila Stop`,
          summary: `Early-morning group trek to Konglak Peak above the clouds, Bamboo Chicken BBQ, and afternoon cave exploration.`,
          activities: [
            { timeSlot: 'morning', title: `5:30 AM Konglak Hill Sunrise Group Trek`, description: `Climb to Sajek’s highest peak together to stand above a golden sea of winter clouds.`, location: 'Konglak Para', durationMinutes: 140, approxCostBDT: 150, category: 'adventure' },
            { timeSlot: 'afternoon', title: `Alutila Mystery Cave & Risang Waterfall Convoy Stop`, description: `Descend with afternoon convoy and explore Alutila Cave with bamboo torches as a batch.`, location: 'Alutila, Khagrachari', durationMinutes: 150, approxCostBDT: 300, category: 'sightseeing' },
            { timeSlot: 'evening', title: `Khagrachari Dinner & Overnight Coach Return to ${origin}`, description: `Group dinner before boarding reserved tourist bus back to campus.`, location: `Khagrachari → ${origin}`, durationMinutes: 100, approxCostBDT: 400, category: 'meal' },
          ],
          meals: ['Cottage Breakfast', 'Group Dinner'],
        },
      ]);
    }

    if (norm.includes('sylhet') || norm.includes('sreemangal')) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: `Arrival, Malnicherra Tea Estate & Panshi Group Feast`,
          summary: `Arrive in green Sylhet as a ${memberCount}-member group, tour historic tea estates, and dine together at Zindabazar.`,
          activities: [
            { timeSlot: 'morning', title: `Group Arrival & Hotel Wing Check-in`, description: `Assemble from ${origin}, distribute group room keys, and freshen up.`, location: 'Sylhet City', durationMinutes: 90, approxCostBDT: 250, category: 'travel' },
            { timeSlot: 'afternoon', title: `Malnicherra Tea Garden Walk & Batch Photos`, description: `Guided stroll through South Asia's oldest tea estate with batch banner photography.`, location: 'Malnicherra Tea Estate', durationMinutes: 120, approxCostBDT: 150, category: 'sightseeing' },
            { timeSlot: 'evening', title: `Panshi / Pach Bhai Group Feast & Keane Bridge`, description: `Famous Sylheti Shatkora platter dinner followed by Surma riverside hangout.`, location: 'Zindabazar & Surma Bank', durationMinutes: 120, approxCostBDT: 400, category: 'meal' },
          ],
          meals: ['Sylheti Group Dinner'],
        },
        {
          theme: `Ratargul Boat Fleet & Sada Pathor Picnic/Sports`,
          summary: `Paddle together in wooden boats through Ratargul Swamp Forest and play group games beside crystal-clear Sada Pathor.`,
          activities: [
            { timeSlot: 'morning', title: `Ratargul Freshwater Swamp Forest Boat Convoy`, description: `Hire a fleet of wooden boats (6–7 members/boat) to glide beneath submerged green trees.`, location: 'Ratargul, Gowainghat', durationMinutes: 160, approxCostBDT: 450, category: 'adventure' },
            { timeSlot: 'afternoon', title: `Sada Pathor (Bholaganj) Crystal River & Volleyball`, description: `Relax in cool Himalayan river streams, play group games, and share packed picnic lunch.`, location: 'Sada Pathor, Bholaganj', durationMinutes: 160, approxCostBDT: 400, category: 'sightseeing' },
            { timeSlot: 'night', title: `Batch Cultural Night, Indoor Games & Dinner`, description: `Evening team awards, antakshari/charades, and group dinner at the hotel.`, location: 'Sylhet Hotel Hall', durationMinutes: 120, approxCostBDT: 400, category: 'cultural' },
          ],
          meals: ['Group Breakfast', 'Picnic Lunch', 'Cultural Night Dinner'],
        },
        {
          theme: `Sreemangal Seven-Layer Tea & Departure to ${origin}`,
          summary: `Explore Sreemangal tea valley and Lawachara Forest study trail before returning home.`,
          activities: [
            { timeSlot: 'morning', title: `Lawachara National Park Study Walk`, description: `Nature study walk through rainforest trails followed by Nilkantha Seven-Layer Tea tasting.`, location: 'Sreemangal', durationMinutes: 140, approxCostBDT: 300, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: `Group Farewell Lunch & Return to ${origin}`, description: `Final group lunch in Sreemangal before boarding coach/train home.`, location: `Sreemangal → ${origin}`, durationMinutes: 90, approxCostBDT: 350, category: 'travel' },
          ],
          meals: ['Group Breakfast', 'Farewell Lunch'],
        },
      ]);
    }

    if (norm.includes('bandarban')) {
      return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
        {
          theme: `Nilachal Cloud Views, Meghla Lake & Hilltop BBQ`,
          summary: `Arrive in Bandarban, visit Nilachal sunset ridge, enjoy Meghla Lake group boating, and host a bonfire BBQ.`,
          activities: [
            { timeSlot: 'morning', title: `Arrival in Bandarban & Cottage Check-in`, description: `Morning check-in with breakfast and Jeep convoy briefing for all ${memberCount} members.`, location: 'Bandarban Town', durationMinutes: 90, approxCostBDT: 300, category: 'travel' },
            { timeSlot: 'afternoon', title: `Meghla Tourist Complex Suspension Bridge & Boating`, description: `Friendly group kayaking, suspension bridge photos, and hilltop picnic lunch.`, location: 'Meghla, Bandarban', durationMinutes: 140, approxCostBDT: 350, category: 'sightseeing' },
            { timeSlot: 'evening', title: `Nilachal Sunset Viewpoint & Bonfire BBQ Night`, description: `Panoramic sunset over Bandarban peaks followed by evening batch BBQ and acoustic music.`, location: 'Nilachal Peak', durationMinutes: 150, approxCostBDT: 550, category: 'cultural' },
          ],
          meals: ['Group Breakfast', 'BBQ Gala Dinner'],
        },
        {
          theme: `Nilgiri & Chimbuk Jeep Safari + Shoilo Propat`,
          summary: `Reserved 4x4 convoy climb to Nilgiri clouds, Chimbuk Hill, and Shoilo Propat stream before departing.`,
          activities: [
            { timeSlot: 'morning', title: `Nilgiri & Chimbuk Peak Jeep Convoy`, description: `Ride open Chander Garis up scenic winding mountain roads into morning clouds.`, location: 'Nilgiri Tourism Center', durationMinutes: 180, approxCostBDT: 500, category: 'adventure' },
            { timeSlot: 'afternoon', title: `Shoilo Propat & Golden Temple Study Visit`, description: `Stop by mountain spring cascades and panoramic Golden Temple viewpoint, then depart for ${origin}.`, location: `Bandarban → ${origin}`, durationMinutes: 140, approxCostBDT: 350, category: 'meal' },
          ],
          meals: ['Hill Lunch', 'Farewell Dinner'],
        },
      ]);
    }

    if (norm.includes('sundarban')) {
      return this.buildFromTemplates(destination, daysCount, origin, 'launch', [
        {
          theme: `Ship Embarkation, River Cruise & Harbaria Forest Trail`,
          summary: `Board your chartered tourist vessel at Khulna/Mongla for a ${memberCount}-member cruise deep into the mangrove delta.`,
          activities: [
            { timeSlot: 'morning', title: `Charter Vessel Check-in & Cabin Allocation`, description: `Board ship, settle into shared cabins, and meet expedition crew & Forest Dept. guards.`, location: 'Khulna / Mongla Ghat', durationMinutes: 120, approxCostBDT: 500, category: 'travel' },
            { timeSlot: 'afternoon', title: `Harbaria Eco-Tourism Center & Canopy Walk`, description: `First guided wooden boardwalk walk spotting deer, monkeys, and mangrove roots.`, location: 'Harbaria, Sundarbans', durationMinutes: 150, approxCostBDT: 300, category: 'sightseeing' },
            { timeSlot: 'evening', title: `Upper-Deck Tea, Quiz & Starry River Anchor`, description: `Relax on the open ship deck with tea, group trivia, and onboard buffet dinner.`, location: 'Onboard Ship Deck', durationMinutes: 120, approxCostBDT: 400, category: 'cultural' },
          ],
          meals: ['Onboard Breakfast', 'Ship Buffet Lunch', 'River Dinner'],
        },
        {
          theme: `Kotka Wildlife Watchtower, Jamtola Sea Beach & Deck Gala`,
          summary: `Early-morning silent creek boat ride, Jamtola virgin sea beach, and memorable Rag Tour deck cultural night.`,
          activities: [
            { timeSlot: 'morning', title: `Silent Canal Rowing Boat & Kotka Watchtower`, description: `Spot spotted deer and exotic kingfishers along narrow mangrove creeks at dawn.`, location: 'Kotka Sanctuary', durationMinutes: 160, approxCostBDT: 250, category: 'adventure' },
            { timeSlot: 'afternoon', title: `Jamtola Beach Group Walk & Batch Photos`, description: `Trek through serene coastal forest to Jamtola’s untouched Bay of Bengal shore.`, location: 'Jamtola Beach', durationMinutes: 150, approxCostBDT: 200, category: 'sightseeing' },
            { timeSlot: 'night', title: `Rag Tour Ship-Deck BBQ & Acoustic Farewell Night`, description: `Charcoal BBQ on the river vessel deck with music, storytelling, and batch awards.`, location: 'Cruiser Top Deck', durationMinutes: 150, approxCostBDT: 550, category: 'cultural' },
          ],
          meals: ['Onboard All Meals', 'Deck BBQ Night'],
        },
        {
          theme: `Karamjal Crocodile Center & Return to Campus`,
          summary: `Visit Karamjal wildlife station before disembarking at Khulna/Mongla for the bus ride back to ${origin}.`,
          activities: [
            { timeSlot: 'morning', title: `Karamjal Breeding Center & Watchtower`, description: `See saltwater crocodiles, turtles, and mangrove nursery before final ship lunch.`, location: 'Karamjal, Mongla', durationMinutes: 120, approxCostBDT: 250, category: 'sightseeing' },
            { timeSlot: 'afternoon', title: `Disembarkation & Return Coach to ${origin}`, description: `Collect luggage, share final tea on the ghat, and board reserved coach home.`, location: `Khulna → ${origin}`, durationMinutes: 100, approxCostBDT: 350, category: 'travel' },
          ],
          meals: ['Ship Breakfast', 'Farewell Lunch'],
        },
      ]);
    }

    // Tailored Group / Rag Tour fallback for any other destination (Saint Martin, Rangamati, Kuakata, Kathmandu, Darjeeling, etc.)
    return this.buildFromTemplates(destination, daysCount, origin, transportMode, [
      {
        theme: `Campus Departure, Arrival & Group Kickoff in ${destination}`,
        summary: `${memberCount}-member ${tourLabel} travels together from ${origin} to ${destination}, checks in, and enjoys an evening icebreaker.`,
        activities: [
          { timeSlot: 'morning', title: `Group Arrival & Shared Wing Check-in`, description: `Smooth assembly from ${origin} and room allocation at your group hotel/resort.`, location: `${destination} Center`, durationMinutes: 100, approxCostBDT: isDomestic ? 300 : 1200, category: 'travel' },
          { timeSlot: 'afternoon', title: `Welcome Group Platter Lunch`, description: `Pre-arranged group dining so all ${memberCount} members eat comfortably together.`, location: `${destination} Dining Hall`, durationMinutes: 90, approxCostBDT: isDomestic ? 350 : 900, category: 'meal' },
          { timeSlot: 'evening', title: `Sunset Walk & Group Icebreaker Games`, description: `Warm up the batch mood with group portraits and light sunset exploration.`, location: `${destination} Scenic Promenade`, durationMinutes: 110, approxCostBDT: 150, category: 'relaxation' },
        ],
        meals: ['Welcome Group Lunch'],
      },
      {
        theme: `Top Sightseeing, Batch Sports & Cultural Gala Night`,
        summary: `Explore iconic highlights of ${destination} by day, shoot batch jersey photos, and celebrate together at night!`,
        activities: [
          { timeSlot: 'morning', title: `${destination} Guided Group Landmarks Tour`, description: `Visit top scenic spots together while capturing batch videos and photos.`, location: `${destination} Key Landmarks`, durationMinutes: 160, approxCostBDT: isDomestic ? 350 : 1200, category: 'sightseeing' },
          { timeSlot: 'afternoon', title: `Batch Jersey Photo Shoot & Team Games`, description: `Coordinated batch T-shirt group shoot and fun team challenges.`, location: `${destination} Open Spot`, durationMinutes: 120, approxCostBDT: 200, category: 'adventure' },
          { timeSlot: 'night', title: `Bonfire, BBQ & Cultural / Award Night`, description: `Celebrate your group journey with live acoustic songs, speeches, and gala dinner.`, location: `Hotel Ground / Hall`, durationMinutes: 150, approxCostBDT: isDomestic ? 550 : 1400, category: 'cultural' },
        ],
        meals: ['Hotel Group Breakfast', 'Group Lunch', 'Gala Dinner'],
      },
      {
        theme: `Local Bazaar Souvenirs & Return Journey to ${origin}`,
        summary: `Enjoy a final group breakfast, shop for local keepsakes, and return together safely to ${origin}.`,
        activities: [
          { timeSlot: 'morning', title: `Group Breakfast & Souvenir Shopping`, description: `Grab local sweets, tea, and gifts for family before check-out roll call.`, location: `${destination} Market`, durationMinutes: 110, approxCostBDT: 300, category: 'shopping' },
          { timeSlot: 'afternoon', title: `Farewell Meal & Return Convoy to ${origin}`, description: `Board group transport back to ${origin} with memories for life.`, location: `${destination} → ${origin}`, durationMinutes: 100, approxCostBDT: isDomestic ? 350 : 1100, category: 'travel' },
        ],
        meals: ['Group Breakfast', 'Farewell Lunch'],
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
        category: 'sightseeing' | 'meal' | 'travel' | 'relaxation' | 'adventure' | 'shopping' | 'cultural';
      }>;
      meals: string[];
    }>
  ): DayPlan[] {
    const days: DayPlan[] = [];

    for (let d = 1; d <= daysCount; d++) {
      let tpl;
      if (d === 1) {
        tpl = templates[0];
      } else if (d === daysCount && templates.length >= 2) {
        tpl = templates[templates.length - 1];
      } else if (d === 2 && templates.length >= 2) {
        tpl = templates[1];
      } else {
        tpl = {
          theme: `Day ${d}: Extra Group Excursion & Memories in ${destination}`,
          summary: `Enjoy an extra batch day with group games, scenic spots, and casual café hangouts.`,
          activities: [
            { timeSlot: 'morning' as const, title: `Group Morning Excursion around ${destination}`, description: `Explore another nearby attraction or viewpoint together as a batch.`, location: `${destination} Outskirts`, durationMinutes: 140, approxCostBDT: 350, category: 'sightseeing' as const },
            { timeSlot: 'afternoon' as const, title: `Group Meal & Café Hangout`, description: `Share lunch and candid stories with your friends and batchmates.`, location: `${destination} Center`, durationMinutes: 90, approxCostBDT: 350, category: 'meal' as const },
            { timeSlot: 'evening' as const, title: `Music Jam & Sunset Relaxation`, description: `Easy group wind-down time before dinner.`, location: destination, durationMinutes: 100, approxCostBDT: 200, category: 'cultural' as const },
          ],
          meals: ['Group Breakfast', 'Group Lunch'],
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
                  approxCostBDT: transportMode === 'flight' ? 4200 : transportMode === 'train' ? 720 : 1250,
                  operatorSuggestion:
                    transportMode === 'flight'
                      ? 'US-Bangla / Biman Bangladesh (Group Desk)'
                      : transportMode === 'train'
                      ? 'Bangladesh Railway Intercity Group'
                      : 'Reserved Tourist Coach / Shohagh / Green Line',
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
