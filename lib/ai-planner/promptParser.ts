import { PlannerFormInput, RoomSharing } from './schemas';

interface DestinationAlias {
  canonical: string;
  airportCode: string;
  isDomestic: boolean;
  keywords: string[];
}

export const KNOWN_DESTINATIONS: DestinationAlias[] = [
  { canonical: "Cox's Bazar", airportCode: 'CXB', isDomestic: true, keywords: ["cox's bazar", 'coxs bazar', 'cox bazar', 'coxsbazar', 'inani', 'kolatoli', 'himchari', 'কক্সবাজার'] },
  { canonical: 'Sajek Valley', airportCode: 'CGP', isDomestic: true, keywords: ['sajek', 'khagrachari', 'ruilui', 'konglak', 'সাজেক'] },
  { canonical: 'Sylhet & Sreemangal', airportCode: 'ZYL', isDomestic: true, keywords: ['sylhet', 'sreemangal', 'srimangal', 'ratargul', 'jaflong', 'sada pathor', 'সিলেট', 'শ্রীমঙ্গল'] },
  { canonical: 'Bandarban', airportCode: 'CGP', isDomestic: true, keywords: ['bandarban', 'nilgiri', 'nilachal', 'boga lake', 'বান্দরবান'] },
  { canonical: "Saint Martin's Island", airportCode: 'CXB', isDomestic: true, keywords: ['saint martin', 'st martin', 'st. martin', 'narikel jinjira', 'সেন্টমার্টিন', 'সেন্ট মার্টিন'] },
  { canonical: 'Sundarbans', airportCode: 'JSR', isDomestic: true, keywords: ['sundarban', 'sundarbans', 'khulna', 'mongla', 'সুন্দরবন'] },
  { canonical: 'Rangamati', airportCode: 'CGP', isDomestic: true, keywords: ['rangamati', 'kaptai', 'রাঙামাটি'] },
  { canonical: 'Kuakata', airportCode: 'BZL', isDomestic: true, keywords: ['kuakata', 'barishal', 'barisal', 'কুয়াকাটা'] },
  { canonical: 'Chattogram', airportCode: 'CGP', isDomestic: true, keywords: ['chattogram', 'chittagong', 'patenga', 'sitakunda', 'চট্টগ্রাম'] },
  { canonical: 'Kathmandu & Pokhara', airportCode: 'KTM', isDomestic: false, keywords: ['nepal', 'kathmandu', 'pokhara', 'নেপাল'] },
  { canonical: 'Kolkata & Darjeeling', airportCode: 'CCU', isDomestic: false, keywords: ['kolkata', 'calcutta', 'darjeeling', 'shillong', 'india', 'দার্জিলিং', 'কলকাতা'] },
  { canonical: 'Bangkok & Phuket', airportCode: 'BKK', isDomestic: false, keywords: ['bangkok', 'thailand', 'phuket', 'pattaya', 'থাইল্যান্ড', 'ব্যাংকক'] },
  { canonical: 'Kuala Lumpur', airportCode: 'KUL', isDomestic: false, keywords: ['kuala lumpur', 'malaysia', 'মালয়েশিয়া'] },
  { canonical: 'Dubai', airportCode: 'DXB', isDomestic: false, keywords: ['dubai', 'uae', 'দুবাই'] },
];

const KNOWN_ORIGINS = [
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Sylhet',
  'Khulna',
  'Cumilla',
  'Gazipur',
  'Mymensingh',
  'Rangpur',
  'Barishal',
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
    airportCode: 'CXB',
    isDomestic: true,
  };
}

/**
 * Extracts structured Group Tour / University Rag Tour parameters from plain text
 * (e.g. "40 students University Rag Tour to Sajek Valley for 3 days under 5,500 per person from Dhaka")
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
    const match = text.match(
      /(?:to|in|visit|at)\s+([A-Za-z][A-Za-z\s'-]{2,32}?)(?:\s+(?:under|for|with|in|from|on|by|budget|\d)|[,.!?]|$)/i
    );
    if (match && match[1]) {
      destination = match[1].trim();
    } else if (text.length <= 35 && !/\d+\s*(?:day|student|people|member|bus)/i.test(text)) {
      destination = text;
    } else {
      destination = "Cox's Bazar";
    }
  }

  // 2. Origin extraction (helpful for DU/BUET/CU/RU/SUST/KUET campuses)
  let origin = 'Dhaka';
  const originMatch = lower.match(/from\s+([a-z\s]{3,20}?)(?:\s+(?:to|for|with|on|by|under|\d)|[,.!?]|$)/i);
  if (originMatch && originMatch[1]) {
    const candidate = originMatch[1].trim();
    const matchedOrigin = KNOWN_ORIGINS.find((o) => candidate.includes(o.toLowerCase()));
    if (matchedOrigin) origin = matchedOrigin;
  }

  // 3. Duration extraction
  let durationDays = 3;
  const dayMatch = lower.match(/(\d{1,2})\s*[-]?\s*(?:days?|nights?|d\b|দিন)/i);
  if (dayMatch) {
    durationDays = Math.max(1, Math.min(14, parseInt(dayMatch[1], 10)));
  } else if (lower.includes('weekend')) {
    durationDays = 2;
  } else if (lower.includes('week')) {
    durationDays = 7;
  }

  // 4. Group member headcount extraction (students, friends, batch, buses)
  let adults = 30;
  const busMatch = lower.match(/(\d+)\s*(?:bus|buses|coach|coaches)/i);
  const peopleMatch = lower.match(
    /(\d{1,3})\s*(?:students?|friends?|members?|people|persons?|pax|batchmates?|employees?|participants?|জন|শিক্ষার্থী|বন্ধু)/i
  );
  if (peopleMatch) {
    adults = Math.max(2, Math.min(300, parseInt(peopleMatch[1], 10)));
  } else if (busMatch) {
    adults = Math.max(15, Math.min(300, parseInt(busMatch[1], 10) * 40));
  }

  // 5. Group Tour Type
  let tripType: PlannerFormInput['tripType'] = 'university_rag_tour';
  if (lower.includes('study') || lower.includes('field') || lower.includes('dept') || lower.includes('department') || lower.includes('শিক্ষা')) {
    tripType = 'study_tour';
  } else if (lower.includes('reunion') || lower.includes('alumni') || lower.includes('পুনর্মিলনী')) {
    tripType = 'batch_reunion';
  } else if (lower.includes('corporate') || lower.includes('office') || lower.includes('team') || lower.includes('retreat')) {
    tripType = 'corporate_retreat';
  } else if (lower.includes('friend') || lower.includes('club') || lower.includes('বন্ধু')) {
    tripType = 'friends_group';
  }

  // 6. Per-person budget extraction
  const destMeta = resolveDestinationMeta(destination);
  let budgetMaxBDT = destMeta.isDomestic ? 5500 : 35000;
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)/i);
  const kMatch = lower.match(/(?:under|budget|fee|chanda|max|below|৳|bdt|tk)?\s*(\d{1,3})\s*k\b/i);
  const numMatch =
    lower.match(/(?:under|budget|fee|chanda|max|below|৳|bdt|tk)\s*[:.]?\s*([\d,]{3,7})/i) ||
    lower.match(/([\d,]{3,7})\s*(?:bdt|tk|taka|৳|\/person|per\s*(?:person|head|student))/i);

  if (lakhMatch) {
    const total = Math.round(parseFloat(lakhMatch[1]) * 100000);
    budgetMaxBDT = Math.max(2000, Math.round(total / adults));
  } else if (kMatch) {
    const val = parseInt(kMatch[1], 10) * 1000;
    budgetMaxBDT = val > 25000 && adults >= 10 ? Math.round(val / adults) : val;
  } else if (numMatch) {
    const parsed = parseInt(numMatch[1].replace(/,/g, ''), 10);
    if (parsed >= 1500 && parsed <= 5000000) {
      budgetMaxBDT =
        parsed > 30000 && !lower.includes('per') && adults >= 10
          ? Math.round(parsed / adults)
          : parsed;
    }
  }

  // 7. Transport preference (Bus is primary for Rag Tours unless international or train/launch/flight requested)
  let preferredTransport: PlannerFormInput['preferredTransport'] = 'bus';
  if (!destMeta.isDomestic || lower.includes('flight') || lower.includes('fly') || lower.includes('air')) {
    preferredTransport = 'flight';
  } else if (lower.includes('train') || lower.includes('rail')) {
    preferredTransport = 'train';
  } else if (lower.includes('launch') || lower.includes('ship') || lower.includes('cruise')) {
    preferredTransport = 'launch';
  }

  // 8. Room sharing
  let roomSharing: RoomSharing = 'quad';
  if (lower.includes('twin') || lower.includes('2 per room') || tripType === 'corporate_retreat') {
    roomSharing = 'twin';
  } else if (lower.includes('triple') || lower.includes('3 per room')) {
    roomSharing = 'triple';
  }

  // 9. Group Interests
  const interests: string[] = [];
  if (lower.includes('bonfire') || lower.includes('bbq') || lower.includes('camp')) interests.push('bonfire');
  if (lower.includes('cricket') || lower.includes('football') || lower.includes('sport') || lower.includes('game')) interests.push('sports');
  if (lower.includes('gala') || lower.includes('cultural') || lower.includes('music') || lower.includes('dj')) interests.push('cultural');
  if (lower.includes('photo') || lower.includes('jersey') || lower.includes('drone')) interests.push('photography');
  if (interests.length === 0) interests.push('bonfire', 'sports', 'sightseeing');

  return {
    destination,
    origin,
    groupName: '',
    durationDays,
    travelers: { adults, children: 0, infants: 0 },
    budgetMinBDT: Math.round(budgetMaxBDT * 0.6),
    budgetMaxBDT,
    budgetMode: 'per_person',
    tripType,
    roomSharing,
    pace: 'moderate',
    interests,
    preferredTransport,
    hotelStarLevel: tripType === 'corporate_retreat' ? '4_star' : 'budget',
    dietaryNeeds: 'Halal Group Catering',
    accessibilityNeeds: '',
    currency: 'BDT',
    language,
  };
}
