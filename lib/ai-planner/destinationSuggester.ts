import { DestinationSuggestion } from './schemas';

/**
 * Deterministic Group & University Rag Tour Destination Ranking Engine
 * Ranks top group-friendly destinations by per-person affordability, coach access, and batch capacity.
 */
export async function suggestDestinations(params: {
  budgetMaxBDT?: number;
  durationDays?: number;
  month?: string;
  interests?: string[];
  isDomesticOnly?: boolean;
}): Promise<DestinationSuggestion[]> {
  const duration = params.durationDays || 3;
  const perPersonBudget = params.budgetMaxBDT || 5500;

  const groupSpots: DestinationSuggestion[] = [
    {
      id: 'grp-cxb',
      name: "Cox's Bazar",
      country: 'Bangladesh',
      image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=75',
      tagline: '#1 University Rag Tour Choice • 40–150+ Students',
      matchScore: perPersonBudget >= 4500 ? 98 : 88,
      reasonForSuggestion:
        'Easy highway access for 40-seat chartered buses, high-capacity student hotels in Kolatoli, beach cricket/football tournaments, and bonfire acoustic nights.',
      estimatedCostPerPersonBDT: Math.round(4800 + Math.max(0, duration - 3) * 1400),
      visaRequirement: 'No Visa Required (Student ID / NID for hotel check-in)',
      bestMonth: 'October to March',
      isDomestic: true,
    },
    {
      id: 'grp-sajek',
      name: 'Sajek Valley',
      country: 'Bangladesh',
      image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=75',
      tagline: 'Most Iconic Batch Excursion • Cloud Valley & Convoy',
      matchScore: perPersonBudget >= 5000 ? 96 : 85,
      reasonForSuggestion:
        'Unforgettable Chander Gari 4x4 group convoy ride, hilltop wooden resorts with shared rooms, Bamboo Chicken BBQ feast, and acoustic nights under the stars.',
      estimatedCostPerPersonBDT: Math.round(5200 + Math.max(0, duration - 3) * 1500),
      visaRequirement: 'No Visa Required (Original NID / Student ID mandatory at checkpoints)',
      bestMonth: 'September to February',
      isDomestic: true,
    },
    {
      id: 'grp-syl',
      name: 'Sylhet & Sreemangal',
      country: 'Bangladesh',
      image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=75',
      tagline: 'Best for Dept. Study Tours & Train Groups • Eco & Tea Trails',
      matchScore: perPersonBudget >= 3800 ? 94 : 90,
      reasonForSuggestion:
        'Direct group train (Parabat/Kalni) or coach from Dhaka, wooden boat fleet across Ratargul Swamp Forest, Sada Pathor picnics, and Sreemangal tea garden study walks.',
      estimatedCostPerPersonBDT: Math.round(4200 + Math.max(0, duration - 3) * 1200),
      visaRequirement: 'No Visa Required (NID required for BR group train tickets)',
      bestMonth: 'October to April',
      isDomestic: true,
    },
    {
      id: 'grp-bandarban',
      name: 'Bandarban',
      country: 'Bangladesh',
      image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=75',
      tagline: 'Adventure Batch Tour • Nilgiri, Chimbuk & Boga Lake',
      matchScore: perPersonBudget >= 4800 ? 92 : 84,
      reasonForSuggestion:
        'Thrilling hill-tract jeep safaris to Nilgiri clouds, Shoilo Propat waterfall, Meghla Lake group boating, and budget hill cottages.',
      estimatedCostPerPersonBDT: Math.round(4900 + Math.max(0, duration - 3) * 1400),
      visaRequirement: 'No Visa Required (Carry NID copies for hill-tract registration)',
      bestMonth: 'October to March',
      isDomestic: true,
    },
    {
      id: 'grp-sundarbans',
      name: 'Sundarbans',
      country: 'Bangladesh',
      image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=75',
      tagline: 'Chartered Tourist Vessel • 3-Day All-Meals Ship Excursion',
      matchScore: perPersonBudget >= 7000 ? 91 : 78,
      reasonForSuggestion:
        'Entire tourist ship stays anchored with bunk cabins, 3-day onboard chef meals, forest watchtower treks, and acoustic deck nights for 30–60 members.',
      estimatedCostPerPersonBDT: Math.round(7500 + Math.max(0, duration - 3) * 2000),
      visaRequirement: 'No Visa Required (Forest dept. manifest requires Student ID / NID)',
      bestMonth: 'November to February',
      isDomestic: true,
    },
  ];

  return groupSpots.sort((a, b) => b.matchScore - a.matchScore);
}
