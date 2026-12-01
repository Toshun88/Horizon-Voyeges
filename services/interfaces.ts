export interface MultiCityLegInput {
  from: string;
  to: string;
  fromCity?: string;
  toCity?: string;
  departureDate: string;
}

export interface FlightLegSummary {
  legNumber: number;
  fromAirportCode: string;
  fromCity: string;
  toAirportCode: string;
  toCity: string;
  departureDate: string;
  depTime: string;
  arrTime: string;
  durationMinutes: number;
  flightNumber: string;
  airline: string;
  aircraft: string;
}

export interface FlightSearchParams {
  from: string;
  to: string;
  departureDate: string;
  returnDate?: string;
  tripType: 'oneWay' | 'roundTrip' | 'multiCity';
  legs?: MultiCityLegInput[];
  adults: number;
  children: number;
  infants: number;
  cabinClass: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
}

export interface FlightResult {
  id: string;
  flightNumber: string;
  airlineCode: string;
  airlineName: string;
  airlineLogo?: string;
  tripType?: 'oneWay' | 'roundTrip' | 'multiCity';
  departureDate?: string;
  returnDate?: string;
  legsSummary?: FlightLegSummary[];
  fromAirportCode: string;
  fromCity: string;
  toAirportCode: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  baggageKg: number;
  refundable: boolean;
  basePrice: number;
  taxPrice: number;
  totalPrice: number;
  cabinClass: string;
  seatsAvailable: number;
  aircraft: string;
  source?: 'demo' | 'manual' | 'supplier' | 'open-dataset';
  sourceId?: string;
  dataFreshness?: string;
  lastUpdatedAt?: string;
  itinerary: {
    segmentNumber: number;
    airline: string;
    flightNumber: string;
    origin: string;
    destination: string;
    depTime: string;
    arrTime: string;
    duration: string;
    aircraft: string;
  }[];
  fareRules: {
    cancellationFee: number;
    dateChangeFee: number;
    handBaggage: string;
    checkInBaggage: string;
  };
}

export interface FlightProvider {
  searchFlights(params: FlightSearchParams): Promise<FlightResult[]>;
  getFare(flightId: string): Promise<FlightResult | null>;
  createBooking(flightId: string, passengers: any[], contact: any): Promise<{ bookingReference: string; success: boolean }>;
}

export interface HotelSearchParams {
  destination: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  guests: number;
}

export interface HotelResult {
  id: string;
  name: string;
  slug: string;
  starRating: number;
  guestRating: number;
  reviewCount: number;
  location: string;
  city: string;
  area: string;
  address: string;
  description: string;
  mainImage: string;
  images: string[];
  amenities: string[];
  startingPrice: number;
  originalPrice: number;
  featured: boolean;
  source?: 'demo' | 'manual' | 'supplier' | 'open-dataset';
  sourceId?: string;
  dataFreshness?: string;
  lastUpdatedAt?: string;
}

export interface HotelRoomResult {
  id: string;
  hotelId: string;
  name: string;
  bedType: string;
  maxOccupancy: number;
  sizeSqFt: number;
  description: string;
  amenities: string[];
  pricePerNight: number;
  originalPrice: number;
  availableCount: number;
  images: string[];
  breakfastIncluded: boolean;
  freeCancellation: boolean;
}

export interface HotelProvider {
  searchHotels(params: HotelSearchParams): Promise<HotelResult[]>;
  getHotelBySlug(slug: string): Promise<(HotelResult & { rooms: HotelRoomResult[] }) | null>;
  createBooking(roomId: string, dates: { checkIn: string; checkOut: string }, guest: any): Promise<{ bookingReference: string; success: boolean }>;
}

export interface BusLaunchSearchParams {
  vehicleType: 'bus' | 'launch';
  fromCity: string;
  toCity: string;
  journeyDate: string;
}

export interface BusLaunchTrip {
  id: string;
  operator: string;
  coachType: string; // 'AC Hino 1J', 'Scania Multi-Axle', 'Double Deck Luxury Launch', etc.
  vehicleType: 'bus' | 'launch';
  departureTime: string;
  arrivalTime: string;
  boardingPoint: string;
  droppingPoint: string;
  fareBDT: number;
  availableSeatsCount: number;
  source?: 'demo' | 'manual' | 'supplier' | 'open-dataset';
  sourceId?: string;
  dataFreshness?: string;
  seatRows: {
    rowNumber: number;
    seats: {
      seatNumber: string;
      status: 'AVAILABLE' | 'SELECTED' | 'BOOKED';
      gender?: 'ANY' | 'MALE' | 'FEMALE';
      fare: number;
    }[];
  }[];
}

export interface BusProvider {
  searchBuses(params: BusLaunchSearchParams): Promise<BusLaunchTrip[]>;
}

export interface LaunchProvider {
  searchLaunches(params: BusLaunchSearchParams): Promise<BusLaunchTrip[]>;
}

export interface PaymentInitiateRequest {
  bookingReference: string;
  amount: number;
  currency: 'BDT' | 'USD';
  method: 'BKASH' | 'NAGAD' | 'ROCKET' | 'CARD' | 'INTERNET_BANKING' | 'OFFICE';
  customerPhone?: string;
  customerEmail: string;
  cardDetails?: {
    cardNumber: string;
    cardHolder: string;
    expiryDate: string;
    cvv: string;
  };
}

export interface PaymentInitiateResponse {
  success: boolean;
  transactionId: string;
  redirectUrl?: string;
  sessionKey?: string;
  message: string;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
}

export interface PaymentProvider {
  initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse>;
  verifyPayment(transactionId: string): Promise<{ success: boolean; status: string }>;
  refundPayment(transactionId: string, amount: number): Promise<{ success: boolean; refundId: string }>;
}

export interface NotificationPayload {
  recipientEmail: string;
  recipientPhone: string;
  bookingReference: string;
  title: string;
  summary: string;
  amount: number;
}

export interface NotificationProvider {
  sendBookingEmail(payload: NotificationPayload): Promise<{ success: boolean; messageId: string }>;
  sendBookingSms(payload: NotificationPayload): Promise<{ success: boolean; smsId: string }>;
  getWhatsAppShareUrl(payload: NotificationPayload): string;
}

export interface TrainSearchParams {
  fromStationCode: string;
  toStationCode: string;
  journeyDate: string;
  seatClass?: string;
}

export interface TrainSearchResult {
  trainNumber: string;
  trainName: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  runningDays: string[];
  classes: {
    className: string;
    classCode: string;
    fareBDT: number;
    vatBDT: number;
    availableSeats: number;
  }[];
  source?: 'official' | 'authorized_feed' | 'verified_owner' | 'demo';
  lastVerifiedAt?: string;
}

export interface TrainProvider {
  searchTrains(params: TrainSearchParams): Promise<TrainSearchResult[]>;
  getAvailability(trainNumber: string, date: string, fromCode: string, toCode: string, seatClass: string): Promise<{ available: number; fareBDT: number }>;
  holdSeat(params: { trainNumber: string; journeyDate: string; coachName: string; seatNumber: string; passengerNid: string }): Promise<{ holdToken: string; expiresAt: string }>;
  confirmBooking(holdToken: string, pnr?: string): Promise<{ success: boolean; ticketNumber: string }>;
}

export interface StorageProvider {
  uploadFile(key: string, buffer: Buffer, mimeType: string): Promise<{ url: string; storagePath: string }>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  deleteFile(key: string): Promise<boolean>;
}

