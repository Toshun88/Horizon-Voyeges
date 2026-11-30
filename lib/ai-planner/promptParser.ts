import { PlannerFormInput } from './schemas';

interface DestinationAlias {
  canonical: string;
  airportCode: string;
  isDomestic: boolean;
  keywords: string[];
}

export const KNOWN_DESTINATIONS: DestinationAlias[] = [
  { canonical: "Cox's Bazar", airportCode: 'CXB', isDomestic: true, keywords: ["cox's bazar", 'coxs bazar', 'cox bazar', 'coxsbazar', 'inani', 'kolatoli', 'himchari', 'কক্সবাজার'] },
  { canonical: 'Sylhet & Sreemangal', airportCode: 'ZYL', isDomestic: true, keywords: ['sylhet', 'sreemangal', 'srimangal', 'ratargul', 'jaflong', 'সিলেট', 'শ্রীমঙ্গল'] },
  { canonical: 'Sajek Valley', airportCode: 'CGP', isDomestic: true, keywords: ['sajek', 'khagrachari', 'সাজেক'] },
  { canonical: "Saint Martin's Island", airportCode: 'CXB', isDomestic: true, keywords: ['saint martin', 'st martin', 'st. martin', 'narikel jinjira', 'সেন্টমার্টিন', 'সেন্ট মার্টিন'] },
  { canonical: 'Sundarbans', airportCode: 'JSR', isDomestic: true, keywords: ['sundarban', 'sundarbans', 'khulna', 'mongla', 'সুন্দরবন'] },
  { canonical: 'Bandarban', airportCode: 'CGP', isDomestic: true, keywords: ['bandarban', 'nilgiri', 'nilachal', 'boga lake', 'বান্দরবান'] },
  { canonical: 'Rangamati', airportCode: 'CGP', isDomestic: true, keywords: ['rangamati', 'kaptai', 'রাঙামাটি'] },
  { canonical: 'Chattogram', airportCode: 'CGP', isDomestic: true, keywords: ['chattogram', 'chittagong', 'patenga', 'চট্টগ্রাম'] },
  { canonical: 'Kuakata', airportCode: 'BZL', isDomestic: true, keywords: ['kuakata', 'barishal', 'barisal', 'কুয়াকাটা'] },
  { canonical: 'Makkah & Madinah (Umrah)', airportCode: 'JED', isDomestic: false, keywords: ['umrah', 'hajj', 'makkah', 'mecca', 'madinah', 'medina', 'jeddah', 'saudi', 'ওমরাহ', 'হজ'] },
  { canonical: 'Dubai', airportCode: 'DXB', isDomestic: false, keywords: ['dubai', 'uae', 'abu dhabi', 'দুবাই'] },
  { canonical: 'Bangkok & Phuket', airportCode: 'BKK', isDomestic: false, keywords: ['bangkok', 'thailand', 'phuket', 'pattaya', 'krabi', 'থাইল্যান্ড', 'ব্যাংকক'] },
  { canonical: 'Singapore', airportCode: 'SIN', isDomestic: false, keywords: ['singapore', 'সিঙ্গাপুর'] },
  { canonical: 'Kuala Lumpur', airportCode: 'KUL', isDomestic: false, keywords: ['kuala lumpur', 'malaysia', 'langkawi', 'penang', 'মালয়েশিয়া'] },
  { canonical: 'Maldives', airportCode: 'MLE', isDomestic: false, keywords: ['maldives', 'male', 'মালদ্বীপ'] },
  { canonical: 'Kathmandu & Pokhara', airportCode: 'KTM', isDomestic: false, keywords: ['nepal', 'kathmandu', 'pokhara', 'নেপাল'] },
  { canonical: 'Kolkata', airportCode: 'CCU', isDomestic: false, keywords: ['kolkata', 'calcutta', 'darjeeling', 'india', 'কলকাতা'] },
  { canonical: 'London', airportCode: 'LHR', isDomestic: false, keywords: ['london', 'uk', 'united kingdom', 'লন্ডন'] },
];

export function resolveDestinationMeta(rawDestination: string): {
  canonical: string;
  airportCode: string;
  isDomestic: boolean;
} {
  const lower = (rawDestination || '').toLowerCase().trim();
  for (const dest of KNOWN_DESTINATIONS) {
    if (dest.keywords.some((kw) => lower.includes(kw))) {
      return {
        canonical: dest.canonical,
        airportCode: dest.airportCode,
        isDomestic: dest.isDomestic,
      };
    }
  }
  const clean = (rawDestination || "Cox's Bazar").trim().slice(0, 60);
  return {
    canonical: clean || "Cox's Bazar",
    airportCode: 'DXB',
    isDomestic: false,
  };
}

/**
 * Extracts structured trip parameters from natural-language chat messages
 * (e.g. "Create a 4-day romantic trip to Sajek Valley under 25,000 BDT for 2 people")
 */
export function parseNaturalPromptToFormInput(
  rawText: string,
  language: 'en' | 'bn' = 'en'
): PlannerFormInput {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // 1. Destination extraction
  let destination = '';
  for (const dest of KNOWN_DESTINATIONS) {
    if (dest.keywords.some((kw) => lower.includes(kw))) {
      destination = dest.canonical;
      break;
    }
  }

  if (!destination) {
    // Try extracting after "to <place>" or "in <place>" or "for <place>"
    const match = text.match(/(?:to|in|visit|for)\s+([A-Za-z][A-Za-z\s'-]{2,32}?)(?:\s+(?:under|for|with|in|from|on|by|budget|\d)|[,.!?]|$)/i);
    if (match && match[1]) {
      destination = match[1].trim();
    } else if (text.length <= 35 && !/\d+\s*day/i.test(text)) {
      destination = text;
    } else {
      destination = "Cox's Bazar";
    }
  }

  // 2. Duration extraction
  let durationDays = 3;
  const dayMatch =
    lower.match(/(\d{1,2})\s*[-]?\s*(?:days?|nights?|d\b|দিন)/i);
  if (dayMatch) {
    durationDays = Math.max(1, Math.min(14, parseInt(dayMatch[1], 10)));
  } else if (lower.includes('weekend')) {
    durationDays = 2;
  } else if (lower.includes('week')) {
    durationDays = 7;
  } else if (lower.includes('umrah') || lower.includes('hajj')) {
    durationDays = 10;
  }

  // 3. Budget extraction (supports "20,000", "20000", "20k", "1.5 lakh")
  const destMeta = resolveDestinationMeta(destination);
  let budgetMaxBDT = destMeta.isDomestic ? 30000 : 95000;
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)/i);
  const kMatch = lower.match(/(?:under|budget|max|within|below|৳|bdt|tk)?\s*(\d{2,3})\s*k\b/i);
  const numMatch = lower.match(/(?:under|budget|max|within|below|৳|bdt|tk)\s*[:.]?\s*([\d,]{4,7})/i)
    || lower.match(/([\d,]{4,7})\s*(?:bdt|tk|taka|৳)/i);

  if (lakhMatch) {
    budgetMaxBDT = Math.round(parseFloat(lakhMatch[1]) * 100000);
  } else if (kMatch) {
    budgetMaxBDT = parseInt(kMatch[1], 10) * 1000;
  } else if (numMatch) {
    const parsed = parseInt(numMatch[1].replace(/,/g, ''), 10);
    if (parsed >= 3000 && parsed <= 2000000) {
      budgetMaxBDT = parsed;
    }
  }

  // 4. Travelers extraction
  let adults = 2;
  let children = 0;
  const peopleMatch = lower.match(/(\d+)\s*(?:people|persons?|travelers?|adults?|friends?|guests?|জন)/i);
  if (peopleMatch) {
    adults = Math.max(1, Math.min(10, parseInt(peopleMatch[1], 10)));
  } else if (lower.includes('solo') || lower.includes('alone') || lower.includes('just me')) {
    adults = 1;
  } else if (lower.includes('couple') || lower.includes('honeymoon') || lower.includes('romantic')) {
    adults = 2;
  } else if (lower.includes('family')) {
    adults = 2;
    children = 2;
  }

  const childMatch = lower.match(/(\d+)\s*(?:child|children|kids?)/i);
  if (childMatch) {
    children = Math.max(0, Math.min(6, parseInt(childMatch[1], 10)));
  }

  // 5. Trip type
  let tripType: PlannerFormInput['tripType'] = 'leisure';
  if (lower.includes('umrah') || lower.includes('hajj') || lower.includes('makkah') || lower.includes('ওমরাহ')) {
    tripType = 'hajj_umrah';
  } else if (lower.includes('honeymoon') || lower.includes('romantic') || lower.includes('couple')) {
    tripType = 'honeymoon';
  } else if (lower.includes('family') || lower.includes('kids') || lower.includes('parents') || lower.includes('পারিবারিক')) {
    tripType = 'family';
  } else if (lower.includes('adventure') || lower.includes('trek') || lower.includes('hiking')) {
    tripType = 'adventure';
  } else if (lower.includes('business') || lower.includes('work')) {
    tripType = 'business';
  } else if (lower.includes('solo')) {
    tripType = 'solo';
  }

  // 6. Preferred transport
  let preferredTransport: PlannerFormInput['preferredTransport'] = 'any';
  if (!destMeta.isDomestic || lower.includes('flight') || lower.includes('fly') || lower.includes('air')) {
    preferredTransport = 'flight';
  } else if (lower.includes('train') || lower.includes('rail')) {
    preferredTransport = 'train';
  } else if (lower.includes('bus')) {
    preferredTransport = 'bus';
  } else if (lower.includes('launch') || lower.includes('ship') || lower.includes('cruise')) {
    preferredTransport = 'launch';
  }

  // 7. Pace
  let pace: PlannerFormInput['pace'] = 'moderate';
  if (lower.includes('relax') || lower.includes('slow') || lower.includes('chill') || lower.includes('leisure')) {
    pace = 'relaxed';
  } else if (lower.includes('fast') || lower.includes('packed') || lower.includes('all')) {
    pace = 'fast_paced';
  }

  // 8. Interests
  const interests: string[] = [];
  if (lower.includes('beach') || lower.includes('sea') || lower.includes('island')) interests.push('beach');
  if (lower.includes('tea') || lower.includes('hill') || lower.includes('nature') || lower.includes('cloud')) interests.push('nature');
  if (lower.includes('food') || lower.includes('seafood') || lower.includes('dining')) interests.push('seafood');
  if (lower.includes('history') || lower.includes('heritage') || lower.includes('culture')) interests.push('heritage');
  if (lower.includes('adventure') || lower.includes('trek')) interests.push('adventure');
  if (interests.length === 0) interests.push('sightseeing', 'culture');

  // 9. Hotel star level
  let hotelStarLevel: PlannerFormInput['hotelStarLevel'] = 'any';
  if (lower.includes('5-star') || lower.includes('5 star') || lower.includes('luxury')) {
    hotelStarLevel = '5_star';
  } else if (lower.includes('4-star') || lower.includes('4 star')) {
    hotelStarLevel = '4_star';
  } else if (lower.includes('budget') || lower.includes('cheap') || lower.includes('3-star')) {
    hotelStarLevel = '3_star';
  }

  return {
    destination,
    origin: 'Dhaka',
    durationDays,
    travelers: { adults, children, infants: 0 },
    budgetMinBDT: Math.round(budgetMaxBDT * 0.4),
    budgetMaxBDT,
    tripType,
    pace,
    interests,
    preferredTransport,
    hotelStarLevel,
    dietaryNeeds: 'Halal food',
    accessibilityNeeds: lower.includes('senior') || lower.includes('wheelchair') ? 'Senior / easy access' : '',
    currency: 'BDT',
    language,
  };
}
