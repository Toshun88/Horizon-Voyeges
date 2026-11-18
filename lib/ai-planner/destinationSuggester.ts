import prisma from '@/lib/prisma';
import { DestinationSuggestion } from './schemas';

/**
 * Deterministic Destination Ranking Engine
 * Ranks destinations based on budget range, season/month, trip length, and interests.
 */
export async function suggestDestinations(params: {
  budgetMaxBDT?: number;
  durationDays?: number;
  month?: string;
  interests?: string[];
  isDomesticOnly?: boolean;
}): Promise<DestinationSuggestion[]> {
  const budget = params.budgetMaxBDT || 40000;
  const duration = params.durationDays || 3;
  const month = (params.month || new Date().toLocaleString('en-US', { month: 'long' })).toLowerCase();
  const interests = (params.interests || []).map((i) => i.toLowerCase());

  try {
    const destinations = await prisma.destination.findMany({
      where: params.isDomesticOnly ? { country: 'Bangladesh' } : undefined,
      take: 12,
    });

    const suggestions: DestinationSuggestion[] = destinations.map((d) => {
      let score = 70;
      const isDomestic = d.country.toLowerCase() === 'bangladesh';

      // Domestic vs International budget fit
      const estimatedCost = isDomestic ? Math.min(25000, 4500 * duration) : Math.max(55000, 12000 * duration);

      if (budget >= estimatedCost) {
        score += 15;
      } else {
        score -= 25;
      }

      // Best time match
      const bestTime = (d.topSeason || 'November to March').toLowerCase();
      if (bestTime.includes(month) || bestTime.includes('year-round') || month.includes('nov') || month.includes('dec') || month.includes('jan') || month.includes('feb')) {
        score += 10;
      }

      // Interest match
      const desc = (d.description + ' ' + d.tagline + ' ' + d.name).toLowerCase();
      for (const interest of interests) {
        if (desc.includes(interest)) {
          score += 5;
        }
      }

      const visaRequirement = isDomestic
        ? 'No Visa Required (Domestic BD - NID / Passport check-in)'
        : 'Visa on Arrival / E-Visa required for Bangladeshi Passport Holders';

      let reason = `Ideal ${duration}-day getaway with scenic spots matching your preferred pace.`;
      if (isDomestic && desc.includes('beach')) {
        reason = `World's longest natural sea beach with coastal seafood and scenic Marine Drive within your budget.`;
      } else if (desc.includes('tea') || desc.includes('hills')) {
        reason = `Serene tea garden estates and refreshing nature trails with excellent connectivity from Dhaka.`;
      } else if (desc.includes('heritage') || desc.includes('mosque')) {
        reason = `Rich cultural landmarks and historical architecture suitable for memorable photography.`;
      }

      return {
        id: d.id,
        name: d.name,
        country: d.country,
        image: d.image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=75',
        tagline: d.tagline,
        matchScore: Math.min(99, Math.max(50, score)),
        reasonForSuggestion: reason,
        estimatedCostPerPersonBDT: estimatedCost,
        visaRequirement,
        bestMonth: d.topSeason || 'November to March',
        isDomestic,
      };
    });

    return suggestions.sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);
  } catch (err) {
    console.error('[suggestDestinations] Error querying destinations:', err);
    // Reliable static suggestions fallback
    return [
      {
        id: 'dest-cxb',
        name: "Cox's Bazar",
        country: 'Bangladesh',
        image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=75',
        tagline: "The World's Longest Natural Sea Beach",
        matchScore: 96,
        reasonForSuggestion: 'Iconic coastal destination with luxury resorts, fresh seafood, and scenic Marine Drive.',
        estimatedCostPerPersonBDT: 18500,
        visaRequirement: 'No Visa Required (Domestic)',
        bestMonth: 'November to March',
        isDomestic: true,
      },
      {
        id: 'dest-syl',
        name: 'Sylhet & Sreemangal',
        country: 'Bangladesh',
        image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=75',
        tagline: 'Land of Two Leaves and a Bud',
        matchScore: 92,
        reasonForSuggestion: 'Lush green tea gardens, Ratargul swamp forest, and crisp weather.',
        estimatedCostPerPersonBDT: 14000,
        visaRequirement: 'No Visa Required (Domestic)',
        bestMonth: 'October to April',
        isDomestic: true,
      },
    ];
  }
}
