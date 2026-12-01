/**
 * Shared Bangladesh City Terminal, Railway Station, and Route Distance Directory.
 * Single source of truth for bus stands, railway junctions, domestic airports,
 * and route-aware group tour cost calculations.
 */

export interface CityTransportProfile {
  key: string;
  canonicalCity: string;
  busTerminals: string;
  droppingTerminals: string;
  trainStation: string;
  airportCode?: string;
  lat: number;
  lon: number;
  isIslandOrHill?: boolean;
  lastMileTransferLabel?: string;
  lastMilePerPersonBDT?: number;
}

const CITY_PROFILES: CityTransportProfile[] = [
  {
    key: 'dhaka',
    canonicalCity: 'Dhaka',
    busTerminals: 'Gabtoli / Sayedabad / Arambagh',
    droppingTerminals: 'Mohakhali / Sayedabad / Gabtoli',
    trainStation: 'Dhaka (Kamalapur)',
    airportCode: 'DAC',
    lat: 23.8103,
    lon: 90.4125,
  },
  {
    key: 'rajshahi',
    canonicalCity: 'Rajshahi',
    busTerminals: 'Shiroil / Talaimari / Nawdapara Terminal',
    droppingTerminals: 'Shiroil Bus Stand / Nawdapara',
    trainStation: 'Rajshahi Railway Station',
    airportCode: 'RJH',
    lat: 24.3745,
    lon: 88.6042,
  },
  {
    key: 'chattogram',
    canonicalCity: 'Chattogram',
    busTerminals: 'Dampara / GEC Circle / AK Khan Gate',
    droppingTerminals: 'Dampara / Muradpur / Bahaddarhat',
    trainStation: 'Chattogram Railway Station',
    airportCode: 'CGP',
    lat: 22.3569,
    lon: 91.7832,
  },
  {
    key: 'sylhet',
    canonicalCity: 'Sylhet',
    busTerminals: 'Kadamtali Central Terminal / Humayun Rashid Chattar',
    droppingTerminals: 'Kadamtali Bus Terminal',
    trainStation: 'Sylhet Railway Station',
    airportCode: 'ZYL',
    lat: 24.8949,
    lon: 91.8687,
  },
  {
    key: 'sreemangal',
    canonicalCity: 'Sreemangal',
    busTerminals: 'Sreemangal Choumuhana / Habiganj Road Counter',
    droppingTerminals: 'Sreemangal Station Road',
    trainStation: 'Sreemangal Railway Station',
    airportCode: 'ZYL',
    lat: 24.3065,
    lon: 91.7296,
  },
  {
    key: 'khulna',
    canonicalCity: 'Khulna',
    busTerminals: 'Sonadanga Central Terminal / Royal More',
    droppingTerminals: 'Sonadanga Bus Terminal / Shib Bari',
    trainStation: 'Khulna Railway Station',
    airportCode: 'JSR',
    lat: 22.8456,
    lon: 89.5403,
  },
  {
    key: 'cumilla',
    canonicalCity: 'Cumilla',
    busTerminals: 'Paduar Bazar Bishwa Road / Shashongachha',
    droppingTerminals: 'Paduar Bazar / Jangalia Bus Stand',
    trainStation: 'Cumilla Railway Station',
    lat: 23.4607,
    lon: 91.1809,
  },
  {
    key: 'gazipur',
    canonicalCity: 'Gazipur',
    busTerminals: 'Chandona Chowrasta / Tongi Station Road',
    droppingTerminals: 'Chandona Chowrasta / Joydebpur',
    trainStation: 'Gazipur (Joydebpur Junction)',
    airportCode: 'DAC',
    lat: 24.0023,
    lon: 90.4264,
  },
  {
    key: 'mymensingh',
    canonicalCity: 'Mymensingh',
    busTerminals: 'Maskanda Central Bus Stand / Charpara Bypass',
    droppingTerminals: 'Maskanda Bus Terminal / Patgudam',
    trainStation: 'Mymensingh Junction',
    lat: 24.7471,
    lon: 90.4203,
  },
  {
    key: 'rangpur',
    canonicalCity: 'Rangpur',
    busTerminals: 'Kamarpara Terminal / Modern More',
    droppingTerminals: 'Kamarpara Bus Stand / Satmatha',
    trainStation: 'Rangpur Railway Station',
    airportCode: 'SPD',
    lat: 25.7439,
    lon: 89.2752,
  },
  {
    key: 'bogura',
    canonicalCity: 'Bogura',
    busTerminals: 'Charmatha Central Terminal / Satmatha',
    droppingTerminals: 'Charmatha / Banani Bus Stand',
    trainStation: 'Bogura Railway Station',
    lat: 24.8465,
    lon: 89.3773,
  },
  {
    key: 'barishal',
    canonicalCity: 'Barishal',
    busTerminals: 'Nathullabad Central Terminal / Rupatali',
    droppingTerminals: 'Nathullabad Bus Stand',
    trainStation: 'Faridpur / Bhanga Rail Link',
    airportCode: 'BZL',
    lat: 22.701,
    lon: 90.3535,
  },
  {
    key: 'coxsbazar',
    canonicalCity: "Cox's Bazar",
    busTerminals: 'Kolatoli Dolphin More / Central Terminal (Jhawtola)',
    droppingTerminals: 'Central Bus Terminal / Kolatoli Beach Counter',
    trainStation: "Cox's Bazar Iconic Railway Station",
    airportCode: 'CXB',
    lat: 21.4272,
    lon: 92.0058,
  },
  {
    key: 'saintmartin',
    canonicalCity: "Saint Martin's Island",
    busTerminals: 'Teknaf Damdamiya Jetty / Cox’s Bazar Transfer Gate',
    droppingTerminals: 'Teknaf / Inani Jetty → Saint Martin Ferry Ghat',
    trainStation: "Cox's Bazar Iconic + Teknaf Tourist Ship Transfer",
    airportCode: 'CXB',
    lat: 20.6275,
    lon: 92.3233,
    isIslandOrHill: true,
    lastMileTransferLabel: 'Teknaf / Cox’s Bazar Tourist Cruise Ship (Round-Trip)',
    lastMilePerPersonBDT: 1450,
  },
  {
    key: 'sajek',
    canonicalCity: 'Sajek Valley',
    busTerminals: 'Khagrachhari Town Counter / Dighinala Terminal',
    droppingTerminals: 'Khagrachhari Stand → Sajek Chander Gari Jeep Transfer',
    trainStation: 'Chattogram Station + Khagrachhari Coach Transfer',
    airportCode: 'CGP',
    lat: 23.3817,
    lon: 92.2939,
    isIslandOrHill: true,
    lastMileTransferLabel: '4x4 Chander Gari Hill Convoy (Khagrachhari ↔ Sajek)',
    lastMilePerPersonBDT: 1150,
  },
  {
    key: 'bandarban',
    canonicalCity: 'Bandarban',
    busTerminals: 'Bandarban Central Bus Stand / Keranihat',
    droppingTerminals: 'Bandarban Bus Station (Thanchi / Meghla Point)',
    trainStation: 'Chattogram Station + Bandarban Highway Coach',
    airportCode: 'CGP',
    lat: 22.1953,
    lon: 92.2184,
    isIslandOrHill: true,
    lastMileTransferLabel: 'Chander Gari Jeep Hire (Nilgiri / Boga Lake / Chimbuk)',
    lastMilePerPersonBDT: 850,
  },
  {
    key: 'rangamati',
    canonicalCity: 'Rangamati',
    busTerminals: 'Rangamati Reserve Bazar / Kathaltoli Stand',
    droppingTerminals: 'Reserve Bazar / Tabalchhari Terminal',
    trainStation: 'Chattogram Station + Kaptai Highway Coach',
    airportCode: 'CGP',
    lat: 22.7324,
    lon: 92.2985,
    isIslandOrHill: true,
    lastMileTransferLabel: 'Kaptai Lake Group Reserve Boat (Shuvolong)',
    lastMilePerPersonBDT: 450,
  },
  {
    key: 'sundarbans',
    canonicalCity: 'Sundarbans',
    busTerminals: 'Khulna (Sonadanga) / Mongla Port Terminal',
    droppingTerminals: 'Khulna BIWTA Launch Ghat / Mongla Jetty',
    trainStation: 'Khulna Railway Station + Mongla Cruiser Embarkation',
    airportCode: 'JSR',
    lat: 22.463,
    lon: 89.599,
    isIslandOrHill: true,
    lastMileTransferLabel: 'Forest Reserve Tourist Vessel & Forest Entry Pass',
    lastMilePerPersonBDT: 1850,
  },
  {
    key: 'kuakata',
    canonicalCity: 'Kuakata',
    busTerminals: 'Kuakata Zero Point / Khepupara Terminal',
    droppingTerminals: 'Kuakata Beach Zero Point Counter',
    trainStation: 'Bhanga Junction + Padma Highway Coach',
    airportCode: 'BZL',
    lat: 21.8167,
    lon: 90.1197,
    lastMileTransferLabel: 'Sundarbans Fatra / Gangamati Beach Bike & Boat',
    lastMilePerPersonBDT: 400,
  },
  {
    key: 'benapole',
    canonicalCity: 'Benapole',
    busTerminals: 'Benapole Land Port Terminal / Jashore Monihar',
    droppingTerminals: 'Benapole Checkpost Terminal',
    trainStation: 'Benapole Railway Station',
    airportCode: 'JSR',
    lat: 23.0405,
    lon: 88.895,
  },
];

const ALIASES: Array<{ match: string[]; key: string }> = [
  { match: ['dhaka', 'dac', 'kamalapur', 'gabtoli', 'sayedabad'], key: 'dhaka' },
  { match: ['rajshahi', 'rjh', 'shiroil'], key: 'rajshahi' },
  { match: ['chattogram', 'chittagong', 'cgp', 'dampara'], key: 'chattogram' },
  { match: ['sreemangal', 'srimangal'], key: 'sreemangal' },
  { match: ['sylhet', 'zyl', 'kadamtali'], key: 'sylhet' },
  { match: ['sundarban', 'mongla'], key: 'sundarbans' },
  { match: ['khulna', 'sonadanga'], key: 'khulna' },
  { match: ['cumilla', 'comilla', 'paduar'], key: 'cumilla' },
  { match: ['gazipur', 'joydebpur', 'tongi'], key: 'gazipur' },
  { match: ['mymensingh', 'maskanda'], key: 'mymensingh' },
  { match: ['rangpur', 'kamarpara'], key: 'rangpur' },
  { match: ['bogura', 'bogra', 'charmatha'], key: 'bogura' },
  { match: ['barishal', 'barisal', 'bzl', 'nathullabad'], key: 'barishal' },
  { match: ['saint martin', 'st martin', 'st. martin', 'teknaf'], key: 'saintmartin' },
  { match: ['cox', 'cxb', 'kolatoli'], key: 'coxsbazar' },
  { match: ['sajek', 'khagrachhari', 'khagrachari', 'dighinala'], key: 'sajek' },
  { match: ['bandarban'], key: 'bandarban' },
  { match: ['rangamati', 'kaptai'], key: 'rangamati' },
  { match: ['kuakata'], key: 'kuakata' },
  { match: ['benapole', 'jashore', 'jessore'], key: 'benapole' },
];

export function resolveCityTransportProfile(cityName: string): CityTransportProfile {
  const lower = (cityName || '').toLowerCase().trim();
  for (const rule of ALIASES) {
    if (rule.match.some((token) => lower.includes(token))) {
      return CITY_PROFILES.find((p) => p.key === rule.key) || CITY_PROFILES[0];
    }
  }
  return {
    key: lower || 'custom',
    canonicalCity: cityName || 'Dhaka',
    busTerminals: `${cityName || 'City'} Central Bus Terminal`,
    droppingTerminals: `${cityName || 'City'} Central Counter`,
    trainStation: `${cityName || 'City'} Railway Station`,
    lat: 23.8103,
    lon: 90.4125,
  };
}

export function getBusTerminalLabel(cityName: string, kind: 'boarding' | 'dropping' = 'boarding'): string {
  const profile = resolveCityTransportProfile(cityName);
  const stands = kind === 'boarding' ? profile.busTerminals : profile.droppingTerminals;
  return `${profile.canonicalCity} (${stands})`;
}

export function getTrainStationLabel(cityName: string): string {
  return resolveCityTransportProfile(cityName).trainStation;
}

/**
 * Estimates real highway road distance (km, one-way) between two cities using
 * great-circle coordinates multiplied by Bangladesh highway winding factor (1.32).
 */
export function estimateRouteDistanceKm(fromCity: string, toCity: string): number {
  const fromProfile = resolveCityTransportProfile(fromCity);
  const toProfile = resolveCityTransportProfile(toCity);
  if (fromProfile.key === toProfile.key) return 60;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(toProfile.lat - fromProfile.lat);
  const dLon = toRad(toProfile.lon - fromProfile.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromProfile.lat)) * Math.cos(toRad(toProfile.lat)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  // Road factor + river/bridge detours inside Bangladesh
  return Math.max(95, Math.round(straightKm * 1.32));
}

/**
 * Computes realistic single-seat one-way AC coach fare in BDT from origin to destination.
 */
export function estimateBusSeatFareBDT(fromCity: string, toCity: string, tierMultiplier = 1): number {
  const distKm = estimateRouteDistanceKm(fromCity, toCity);
  // Roughly ৳3.2–৳3.6 per km for inter-district AC tourist coach, minimum ৳550
  const baseFare = Math.max(550, Math.round((320 + distKm * 3.35) / 50) * 50);
  return Math.round((baseFare * tierMultiplier) / 50) * 50;
}

export interface GroupTourExpenseLineItem {
  id: string;
  category: 'transport' | 'accommodation' | 'meals' | 'activities' | 'reserve';
  title: string;
  description: string;
  amountBDT: number;
  perPersonBDT: number;
}

export interface GroupTourExpenseParams {
  origin: string;
  destination: string;
  durationDays: number;
  memberCount: number;
  roomSharing: 'quad' | 'triple' | 'twin';
  preferredTransport?: 'bus' | 'train' | 'launch' | 'flight' | 'any';
  hotelStarLevel?: 'budget' | '3_star' | '4_star' | '5_star' | 'any';
  interests?: string[];
  transportBDTOverride?: number;
  accommodationBDTOverride?: number;
  mealsBDTOverride?: number;
  activitiesBDTOverride?: number;
}

export function buildGroupTourExpenseBreakdown(params: GroupTourExpenseParams): {
  distanceOneWayKm: number;
  roundTripKm: number;
  busesNeeded: number;
  roomsNeeded: number;
  nights: number;
  originTerminal: string;
  destinationTerminal: string;
  transportBDT: number;
  accommodationBDT: number;
  mealsBDT: number;
  activitiesBDT: number;
  contingencyAndFeesBDT: number;
  totalBDT: number;
  perPersonBDT: number;
  expenseItems: GroupTourExpenseLineItem[];
} {
  const originProfile = resolveCityTransportProfile(params.origin);
  const destProfile = resolveCityTransportProfile(params.destination);
  const memberCount = Math.max(2, params.memberCount || 30);
  const durationDays = Math.max(1, params.durationDays || 3);
  const nights = Math.max(1, durationDays - 1);

  const bedsPerRoom = params.roomSharing === 'quad' ? 4 : params.roomSharing === 'triple' ? 3 : 2;
  const roomsNeeded = Math.max(1, Math.ceil(memberCount / bedsPerRoom));
  const busesNeeded = Math.max(1, Math.ceil(memberCount / 40));

  const distanceOneWayKm = estimateRouteDistanceKm(originProfile.canonicalCity, destProfile.canonicalCity);
  const roundTripKm = distanceOneWayKm * 2;

  const originTerminal = getBusTerminalLabel(originProfile.canonicalCity, 'boarding');
  const destinationTerminal = getBusTerminalLabel(destProfile.canonicalCity, 'dropping');

  // 1. Route- & group-scaled transport rent
  const oneWaySeatFare = estimateBusSeatFareBDT(originProfile.canonicalCity, destProfile.canonicalCity);
  const transportMode = params.preferredTransport || 'bus';
  const modeFactor =
    transportMode === 'flight' ? 3.2 : transportMode === 'train' ? 0.72 : transportMode === 'launch' ? 0.85 : 1.0;

  // Charter bus rent scales by busesNeeded & roundTripKm (efficient full-coach rate for groups)
  const coachCharterRoundTripPerBus = Math.round((16500 + roundTripKm * 62) * modeFactor);
  const coachTransportTotal =
    transportMode === 'flight' || transportMode === 'train'
      ? Math.round(oneWaySeatFare * 2 * modeFactor * memberCount)
      : Math.max(coachCharterRoundTripPerBus * busesNeeded, Math.round(oneWaySeatFare * 1.85 * memberCount));

  const lastMileTotal = (destProfile.lastMilePerPersonBDT || 0) * memberCount;
  const calculatedTransportBDT = coachTransportTotal + lastMileTotal;
  const transportBDT =
    params.transportBDTOverride && params.transportBDTOverride > 0
      ? Math.round(params.transportBDTOverride)
      : calculatedTransportBDT;

  // 2. Accommodation scaled by roomSharing, roomsNeeded, nights, star tier, and destination factor
  const starRateMap: Record<string, number> = {
    budget: 2400,
    any: 2600,
    '3_star': 3800,
    '4_star': 6200,
    '5_star': 9500,
  };
  const baseRoomRate = starRateMap[params.hotelStarLevel || 'budget'] || 2500;
  const sharingMultiplier = params.roomSharing === 'quad' ? 1.15 : params.roomSharing === 'triple' ? 1.08 : 1.0;
  const destCostFactor =
    destProfile.key === 'saintmartin' || destProfile.key === 'sajek'
      ? 1.15
      : destProfile.key === 'coxsbazar' || destProfile.key === 'sundarbans'
      ? 1.08
      : 1.0;
  const calculatedAccommodationBDT = Math.round(baseRoomRate * sharingMultiplier * destCostFactor) * roomsNeeded * nights;
  const accommodationBDT =
    params.accommodationBDTOverride && params.accommodationBDTOverride > 0
      ? Math.round(params.accommodationBDTOverride)
      : calculatedAccommodationBDT;

  // 3. Food & Group Catering scaled by memberCount & durationDays
  const dailyMealPerPerson =
    destProfile.key === 'saintmartin' || destProfile.key === 'sundarbans'
      ? 750
      : destProfile.key === 'sajek' || destProfile.key === 'bandarban'
      ? 680
      : 600;
  const calculatedMealsBDT = dailyMealPerPerson * memberCount * durationDays;
  const mealsBDT =
    params.mealsBDTOverride && params.mealsBDTOverride > 0
      ? Math.round(params.mealsBDTOverride)
      : calculatedMealsBDT;

  // 4. Activities, Bonfire/BBQ, T-shirt/Banner, Sound & Sightseeing
  const interestsCount = Math.max(2, (params.interests || []).length);
  const perPersonActivityCost = 350 + interestsCount * 150 + (durationDays - 1) * 200;
  const calculatedActivitiesBDT = perPersonActivityCost * memberCount;
  const activitiesBDT =
    params.activitiesBDTOverride && params.activitiesBDTOverride > 0
      ? Math.round(params.activitiesBDTOverride)
      : calculatedActivitiesBDT;

  const subtotal = transportBDT + accommodationBDT + mealsBDT + activitiesBDT;
  const contingencyAndFeesBDT = Math.round(subtotal * 0.05);
  const totalBDT = subtotal + contingencyAndFeesBDT;
  const perPersonBDT = Math.round(totalBDT / memberCount);

  const modeLabel =
    transportMode === 'flight'
      ? `Group Airfare (${memberCount} Seats)`
      : transportMode === 'train'
      ? `Intercity Rail Allocation (${originProfile.trainStation})`
      : transportMode === 'launch'
      ? `Chartered River Vessel (${memberCount} Members)`
      : `${busesNeeded} × Reserved AC/Tourist Coach${busesNeeded > 1 ? 'es' : ''}`;

  const lastMileDesc = destProfile.lastMileTransferLabel
    ? ` + ${destProfile.lastMileTransferLabel}`
    : '';

  const expenseItems: GroupTourExpenseLineItem[] = [
    {
      id: 'exp-transport',
      category: 'transport',
      title: `${transportMode === 'flight' ? 'Flight' : transportMode === 'train' ? 'Train & Transfer' : 'Bus Rent'}: ${originProfile.canonicalCity} → ${destProfile.canonicalCity}`,
      description: `${modeLabel} (Up-Down ~${roundTripKm.toLocaleString()} km • Boarding: ${originTerminal})${lastMileDesc}`,
      amountBDT: transportBDT,
      perPersonBDT: Math.round(transportBDT / memberCount),
    },
    {
      id: 'exp-accommodation',
      category: 'accommodation',
      title: `Group Accommodation (${roomsNeeded} Rooms × ${nights} Night${nights > 1 ? 's' : ''})`,
      description: `${destProfile.canonicalCity} Resort / Hotel • ${
        params.roomSharing === 'quad'
          ? 'Quad Share (4/room)'
          : params.roomSharing === 'triple'
          ? 'Triple Share (3/room)'
          : 'Twin Share (2/room)'
      } for ${memberCount} members`,
      amountBDT: accommodationBDT,
      perPersonBDT: Math.round(accommodationBDT / memberCount),
    },
    {
      id: 'exp-meals',
      category: 'meals',
      title: `Group Meals & Catering (${durationDays} Days)`,
      description: `Breakfast, Lunch, Dinner & Evening Tea/BBQ for ${memberCount} persons (৳${dailyMealPerPerson}/day/person)`,
      amountBDT: mealsBDT,
      perPersonBDT: Math.round(mealsBDT / memberCount),
    },
    {
      id: 'exp-activities',
      category: 'activities',
      title: 'Activities, Sightseeing & Coordinator Logistics',
      description: `Bonfire/BBQ, sound setup, local sightseeing transfers, entry tickets & group coordination`,
      amountBDT: activitiesBDT,
      perPersonBDT: Math.round(activitiesBDT / memberCount),
    },
    {
      id: 'exp-reserve',
      category: 'reserve',
      title: 'Organizer Reserve & Highway Contingencies (5%)',
      description: 'First-aid kit, bottled water crate, toll buffer & emergency organizer fund (0% Online Cash Fee)',
      amountBDT: contingencyAndFeesBDT,
      perPersonBDT: Math.round(contingencyAndFeesBDT / memberCount),
    },
  ];

  return {
    distanceOneWayKm,
    roundTripKm,
    busesNeeded,
    roomsNeeded,
    nights,
    originTerminal,
    destinationTerminal,
    transportBDT,
    accommodationBDT,
    mealsBDT,
    activitiesBDT,
    contingencyAndFeesBDT,
    totalBDT,
    perPersonBDT,
    expenseItems,
  };
}
