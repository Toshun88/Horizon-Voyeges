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
  searchTrainTimetableTool,
  searchPackagesTool,
  getVisaInfoTool,
  getWeatherSummaryTool,
  getExchangeRateTool,
} from '../tools/travelTools';
import { calculateTripBudget } from '../calculators/budgetCalculator';
import { validateAndRepairItinerary, computePlanDiff } from '../calculators/itineraryValidator';

export class MockAIProvider implements AIProvider {
  name = 'mock';

  async generatePlan(input: PlannerFormInput, context?: PlannerContext): Promise<TripPlan> {
    const destination = input.destination || 'Cox\'s Bazar';
    const origin = input.origin || 'Dhaka';
    const durationDays = Math.max(1, Math.min(14, input.durationDays || 3));
    const durationNights = Math.max(0, durationDays - 1);
    const startDate = input.startDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = input.endDate || new Date(new Date(startDate).getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // 1. Tool Grounding: Retrieve real options from our services in parallel
    const [flights, hotels, busTrips, trains, packages, visaInfo, weather, exchangeRate] = await Promise.all([
      searchFlightsTool({ from: 'DAC', to: 'CXB', departureDate: startDate, passengers: input.travelers.adults }),
      searchHotelsTool({ destination, checkIn: startDate, checkOut: endDate, guests: input.travelers.adults }),
      searchBusTool({ from: origin, to: destination, journeyDate: startDate }),
      searchTrainTimetableTool({ from: origin, to: destination, journeyDate: startDate }),
      searchPackagesTool({ destination, maxBudgetBDT: input.budgetMaxBDT }),
      getVisaInfoTool(destination),
      getWeatherSummaryTool(destination, input.flexibleMonth),
      getExchangeRateTool('USD', 'BDT'),
    ]);

    const realOptions: RealOption[] = [];
    if (input.preferredTransport === 'flight' && flights.length > 0) {
      realOptions.push(...flights.slice(0, 2));
    } else if (input.preferredTransport === 'train' && trains.length > 0) {
      realOptions.push(...trains.slice(0, 2));
    } else if (input.preferredTransport === 'bus' && busTrips.length > 0) {
      realOptions.push(...busTrips.slice(0, 2));
    } else {
      // Add a mix of best available
      if (flights[0]) realOptions.push(flights[0]);
      if (trains[0]) realOptions.push(trains[0]);
      if (busTrips[0]) realOptions.push(busTrips[0]);
    }
    if (hotels.length > 0) realOptions.push(...hotels.slice(0, 2));
    if (packages.length > 0) realOptions.push(packages[0]);

    // 2. Build Destination-Specific Itinerary Days
    const rawDays = this.createItineraryDays(destination, durationDays, origin, input);

    // 3. Validate & Repair Itinerary Structure (Deterministic)
    const { repairedDays } = validateAndRepairItinerary(rawDays, startDate, endDate);

    // 4. Calculate Deterministic Budget
    const budget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: realOptions,
      travelers: input.travelers,
      exchangeRateBDTPerUSD: exchangeRate.rate,
    });

    // 5. Structure Verified Practical Info
    const practicalInfo: PracticalInfo = {
      destinationName: destination,
      bestTimeToVisit: weather.bestTime || 'November to March',
      weatherSummary: weather.summary,
      localTransportTips:
        destination.toLowerCase().includes("cox's bazar")
          ? 'Electric TomTom (easy-bike) and CNG auto-rickshaws are the most convenient for Marine Drive and local town commutes. Agree on fares before boarding.'
          : 'Local CNG auto-rickshaws and reserve Jeeps (Chander Gari) are recommended for hilly or rural routes.',
      safetyNotes:
        'Always swim in designated safe zones marked with green flags. Keep offline copies of emergency hotline numbers (999 & Tourist Police 01320-160000).',
      visaAndDocuments: {
        requiresVisa: visaInfo.requiresVisa,
        visaType: visaInfo.visaType,
        documentChecklist: visaInfo.documentChecklist,
        officialPortalUrl: visaInfo.officialPortalUrl,
        officialDisclaimer: visaInfo.officialDisclaimer,
      },
      currencyAndPlug: {
        localCurrency: destination.toLowerCase().includes('bangladesh') || !visaInfo.requiresVisa ? 'Bangladeshi Taka (BDT / ৳)' : 'Local Currency / USD',
        approxExchangeRate: `1 USD ≈ ৳${exchangeRate.rate.toFixed(1)} BDT`,
        powerPlugType: 'Type C, D, and G (220V, 50Hz)',
        cardAcceptance: 'bKash, Nagad, Visa & Mastercard widely accepted in hotels; cash recommended for beach shacks and rural transport.',
      },
      festivalAndPeakWarnings:
        'High tourist footfall during Eid holidays, New Year, and winter weekends. Advance booking of transport and hotels is strictly advised.',
      isVerifiedData: visaInfo.isVerified,
      officialSourceCitation: `${visaInfo.source} & ${weather.source}`,
    };

    const tripId = `trip-${Date.now().toString(36)}`;
    return {
      id: tripId,
      title: `${durationDays}-Day ${destination} ${input.tripType === 'honeymoon' ? 'Romantic Gateway' : 'Holiday Experience'}`,
      destinationSummary: `${destination} (${durationDays} Days / ${durationNights} Nights) - Tailored for ${input.travelers.adults} Adult${input.travelers.adults > 1 ? 's' : ''}`,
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
      alternativeSuggestions: [
        `Consider upgrading to a 5-star beachfront resort in Inani for serene privacy.`,
        `Explore early morning photography along Marine Drive to witness traditional fishing boats.`,
        `Try local fresh grilled red snapper at Laboni beach food market.`,
      ],
      honestDisclaimer:
        'AI-generated suggestion. Prices and availability are confirmed at booking. Official visa and carrier regulations apply.',
      versionNumber: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }> {
    const text = instruction.toLowerCase();
    const updatedDays = JSON.parse(JSON.stringify(currentPlan.days)) as DayPlan[];
    let assistantReply = 'I have updated your itinerary based on your preferences.';

    if (text.includes('cheap') || text.includes('budget') || text.includes('less cost') || text.includes('econom')) {
      // Reduce activity costs and adjust transport
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          if (act.approxCostBDT > 500) {
            act.approxCostBDT = Math.round(act.approxCostBDT * 0.7);
            act.title += ' (Budget Option)';
          }
        });
        day.dayBudgetBDT = Math.round(day.dayBudgetBDT * 0.75);
      });
      assistantReply =
        'I optimized your itinerary for budget-friendliness: switched to local transport alternatives, economical dining spots, and public scenic viewpoints while preserving the best highlights.';
    } else if (text.includes('beach') || text.includes('relax') || text.includes('chill')) {
      // Add beach relaxation afternoon
      if (updatedDays.length > 1) {
        const targetDay = updatedDays[1];
        targetDay.theme = 'Leisure Beach Day & Sunset Relaxation';
        targetDay.activities.push({
          id: `act-beach-${Date.now()}`,
          timeSlot: 'afternoon',
          title: 'Sunset Beach Lounging & Fresh Coconut Water',
          description: 'Unwind on beach recliners under thatched umbrellas, watching waves crash along the shoreline.',
          location: 'Inani / Kolatoli Beach',
          durationMinutes: 120,
          approxCostBDT: 300,
          category: 'relaxation',
        });
      }
      assistantReply = 'Added dedicated beach lounging and relaxation time for Day 2 so you can enjoy the coastal breeze at a serene pace.';
    } else if (text.includes('swap') && (text.includes('2') || text.includes('3'))) {
      if (updatedDays.length >= 3) {
        const tempTheme = updatedDays[1].theme;
        const tempActs = updatedDays[1].activities;
        updatedDays[1].theme = updatedDays[2].theme;
        updatedDays[1].activities = updatedDays[2].activities;
        updatedDays[2].theme = tempTheme;
        updatedDays[2].activities = tempActs;
        assistantReply = 'Successfully swapped the schedules between Day 2 and Day 3.';
      }
    } else if (text.includes('less walking') || text.includes('senior') || text.includes('accessible')) {
      updatedDays.forEach((day) => {
        day.activities.forEach((act) => {
          act.accessibilityNotes = 'Comfortable vehicle pickup directly at entrance; no steep stairs or extensive walking.';
          act.durationMinutes = Math.min(act.durationMinutes, 75);
        });
      });
      assistantReply = 'Adjusted the pace with direct vehicle drop-offs and seated rest periods, ensuring zero strenuous walking.';
    }

    const { repairedDays } = validateAndRepairItinerary(updatedDays, currentPlan.startDate, currentPlan.endDate);

    const newBudget = calculateTripBudget({
      days: repairedDays,
      selectedOptions: currentPlan.realOptions,
      travelers: currentPlan.travelers,
    });

    const diff = computePlanDiff(
      currentPlan.days,
      repairedDays,
      currentPlan.budget.totalBDT,
      newBudget.totalBDT
    );

    const updatedPlan: TripPlan = {
      ...currentPlan,
      budget: newBudget,
      days: repairedDays,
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
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || 'Plan a trip';
    const destination = context.destination || 'Cox\'s Bazar';

    const fullResponse = `Here is your customized travel suggestion for **${destination}**!

### Key Trip Highlights
- **Optimal Season**: November through March offers comfortable temperatures, clear skies, and calm waters.
- **Transport Connectivity**: Frequent flights from Dhaka (DAC) to Cox's Bazar (CXB) in under 60 minutes, luxury AC overnight buses (Green Line / Shohoz), and the scenic Cox's Bazar Express railway.
- **Top Curated Experiences**:
  1. Sunset stroll along **Inani Coral Beach** and the picturesque Marine Drive.
  2. Hilltop panoramic views from **Himchari National Park**.
  3. Authentic coastal seafood dining at Laboni Beach.

*AI-generated suggestion. Live inventory, exact room rates, and carrier availability are confirmed dynamically at the booking step.*`;

    // Stream out chunks with realistic micro-delays
    const words = fullResponse.split(' ');
    let accumulated = '';
    for (let i = 0; i < words.length; i++) {
      const chunk = words[i] + (i === words.length - 1 ? '' : ' ');
      accumulated += chunk;
      onChunk(chunk);
    }

    return accumulated;
  }

  private createItineraryDays(
    destination: string,
    daysCount: number,
    origin: string,
    input: PlannerFormInput
  ): DayPlan[] {
    const norm = destination.toLowerCase();
    const days: DayPlan[] = [];

    if (norm.includes("cox's bazar") || norm.includes('beach')) {
      // Day 1
      days.push({
        dayNumber: 1,
        theme: 'Arrival, Hotel Check-in & Kolatoli Beach Sunset',
        summary: `Arrive in ${destination} from ${origin}. Check in to your resort, relax, and take your first evening walk on the golden sandy beach.`,
        activities: [
          {
            id: 'act-1-1',
            timeSlot: 'morning',
            title: `Journey from ${origin} to ${destination}`,
            description: 'Travel via preferred carrier. Scenic entry into the world\'s longest natural sea beach.',
            location: `${origin} ➔ ${destination}`,
            durationMinutes: 120,
            approxCostBDT: 1500,
            category: 'travel',
          },
          {
            id: 'act-1-2',
            timeSlot: 'afternoon',
            title: 'Resort Check-In & Coastal Lunch',
            description: 'Freshen up at hotel and enjoy authentic coastal Rupchanda fry and local rice curry.',
            location: 'Kolatoli Road',
            durationMinutes: 90,
            approxCostBDT: 700,
            category: 'meal',
          },
          {
            id: 'act-1-3',
            timeSlot: 'evening',
            title: 'Sunset Beach Walk at Kolatoli',
            description: 'Stroll along the gentle surf as the sun sets over the Bay of Bengal.',
            location: 'Kolatoli Beach',
            durationMinutes: 90,
            approxCostBDT: 100,
            category: 'relaxation',
          },
        ],
        travelLegs: [
          {
            id: 'leg-1-1',
            from: origin,
            to: destination,
            mode: input.preferredTransport === 'flight' ? 'flight' : 'bus',
            durationMinutes: input.preferredTransport === 'flight' ? 60 : 480,
            approxCostBDT: input.preferredTransport === 'flight' ? 4500 : 1800,
            operatorSuggestion: 'US-Bangla / Green Line Paribahan',
          },
        ],
        mealsIncluded: ['Seafood Lunch', 'Beachside Tea & Snacks'],
        dayBudgetBDT: 3500,
      });

      // Day 2
      if (daysCount >= 2) {
        days.push({
          dayNumber: 2,
          theme: 'Marine Drive Adventure, Himchari Waterfall & Inani Coral Beach',
          summary: 'Drive along the picturesque Marine Drive tucked between lush green hills and the turquoise sea. Explore Himchari and Inani.',
          activities: [
            {
              id: 'act-2-1',
              timeSlot: 'morning',
              title: 'Himchari Hilltop Panoramic View',
              description: 'Climb the steps to Himchari view point for a breathtaking view of the coastline and hills.',
              location: 'Himchari National Park',
              durationMinutes: 120,
              approxCostBDT: 350,
              category: 'sightseeing',
            },
            {
              id: 'act-2-2',
              timeSlot: 'afternoon',
              title: 'Inani Coral Reef Walk & Beach Lunch',
              description: 'Walk on ancient coral boulders during low tide. Enjoy fresh coconut water and red crab delicacies.',
              location: 'Inani Beach',
              durationMinutes: 150,
              approxCostBDT: 850,
              category: 'relaxation',
            },
            {
              id: 'act-2-3',
              timeSlot: 'evening',
              title: 'Open-Air Jeep Ride on Marine Drive',
              description: 'Feel the ocean breeze on an open-hood Chander Gari cruise back to town.',
              location: 'Marine Drive Highway',
              durationMinutes: 90,
              approxCostBDT: 500,
              category: 'adventure',
            },
          ],
          travelLegs: [],
          mealsIncluded: ['Resort Breakfast', 'Inani Fresh Seafood Lunch'],
          dayBudgetBDT: 4200,
        });
      }

      // Day 3+
      for (let d = 3; d <= daysCount; d++) {
        days.push({
          dayNumber: d,
          theme: d === daysCount ? 'Souvenir Shopping & Return Journey' : `Excursion to Moheshkhali Island & Laboni Beach (Day ${d})`,
          summary: d === daysCount ? 'Visit the Burmese market for local handicrafts, check out from hotel, and depart.' : 'Explore local culture and tranquil beaches.',
          activities: [
            {
              id: `act-${d}-1`,
              timeSlot: 'morning',
              title: 'Burmese Market Handicrafts & Pearl Shopping',
              description: 'Browse local pickles, sea-shell crafts, traditional handwoven fabrics, and pearls.',
              location: 'Burmese Market, Cox\'s Bazar',
              durationMinutes: 120,
              approxCostBDT: 1000,
              category: 'shopping',
            },
            {
              id: `act-${d}-2`,
              timeSlot: 'afternoon',
              title: 'Farewell Coastal Dining',
              description: 'Enjoy a farewell feast featuring local Hilsha and prawn curry.',
              location: 'Laboni Beach Road',
              durationMinutes: 90,
              approxCostBDT: 800,
              category: 'meal',
            },
          ],
          travelLegs: [],
          mealsIncluded: ['Breakfast', 'Traditional Lunch'],
          dayBudgetBDT: 3000,
        });
      }
    } else {
      // Generic high-quality template for any destination (Sylhet, Sreemangal, Bangkok, Dubai, etc.)
      for (let d = 1; d <= daysCount; d++) {
        days.push({
          dayNumber: d,
          theme: d === 1 ? `Arrival & Getting Oriented in ${destination}` : d === daysCount ? `Farewell & Departure from ${destination}` : `Exploring the Wonders of ${destination} (Day ${d})`,
          summary: `Carefully paced exploration of ${destination} with prime attractions and culinary discoveries.`,
          activities: [
            {
              id: `act-${d}-1`,
              timeSlot: 'morning',
              title: `${destination} Landmark Sightseeing`,
              description: `Guided visit to prominent historical and natural attractions in ${destination}.`,
              location: `${destination} Central`,
              durationMinutes: 120,
              approxCostBDT: 1200,
              category: 'sightseeing',
            },
            {
              id: `act-${d}-2`,
              timeSlot: 'afternoon',
              title: 'Cultural Dining & Local Flavors',
              description: `Authentic meal showcasing the rich culinary traditions of ${destination}.`,
              location: `${destination} Old Quarter`,
              durationMinutes: 90,
              approxCostBDT: 800,
              category: 'meal',
            },
            {
              id: `act-${d}-3`,
              timeSlot: 'evening',
              title: 'Evening Sunset & Leisure Exploration',
              description: 'Relaxed walking tour, scenic vista, or bazaar exploration.',
              location: `${destination} Promenade`,
              durationMinutes: 100,
              approxCostBDT: 400,
              category: 'relaxation',
            },
          ],
          travelLegs: [],
          mealsIncluded: ['Breakfast', 'Local Lunch'],
          dayBudgetBDT: 3500,
        });
      }
    }

    return days;
  }
}
