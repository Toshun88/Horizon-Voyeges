import { create } from 'zustand';
import { getTodayDateString } from '@/lib/utils';

export type SearchTabType =
  | 'flights'
  | 'hotels'
  | 'bus'
  | 'launch'
  | 'train'
  | 'holidays'
  | 'visa'
  | 'bus-launch';

export interface MultiCityLegState {
  fromAirport: string;
  fromCity: string;
  toAirport: string;
  toCity: string;
  departureDate: string;
}

interface FlightSearchState {
  tripType: 'oneWay' | 'roundTrip' | 'multiCity';
  fromAirport: string;
  fromCity: string;
  toAirport: string;
  toCity: string;
  departureDate: string;
  returnDate?: string;
  multiCityLegs: MultiCityLegState[];
  adults: number;
  children: number;
  infants: number;
  cabinClass: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
}

interface HotelSearchState {
  destination: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  guests: number;
}

interface HolidaySearchState {
  destination: string;
  month: string;
  budgetRange: string;
}

interface VisaSearchState {
  country: string;
  countryCode: string;
  visaType: string;
}

interface BusLaunchSearchState {
  vehicleType: 'bus' | 'launch';
  fromCity: string;
  toCity: string;
  journeyDate: string;
}

interface TrainSearchState {
  fromStation: string;
  toStation: string;
  journeyDate: string;
  seatClass: string;
}

interface GlobalSearchState {
  activeTab: SearchTabType;
  setActiveTab: (tab: SearchTabType) => void;
  flightSearch: FlightSearchState;
  setFlightSearch: (patch: Partial<FlightSearchState>) => void;
  swapFlightAirports: () => void;
  hotelSearch: HotelSearchState;
  setHotelSearch: (patch: Partial<HotelSearchState>) => void;
  holidaySearch: HolidaySearchState;
  setHolidaySearch: (patch: Partial<HolidaySearchState>) => void;
  visaSearch: VisaSearchState;
  setVisaSearch: (patch: Partial<VisaSearchState>) => void;
  busLaunchSearch: BusLaunchSearchState;
  setBusLaunchSearch: (patch: Partial<BusLaunchSearchState>) => void;
  trainSearch: TrainSearchState;
  setTrainSearch: (patch: Partial<TrainSearchState>) => void;
}

export const useSearchStore = create<GlobalSearchState>((set) => ({
  activeTab: 'flights',
  setActiveTab: (tab) => set({ activeTab: tab }),

  flightSearch: {
    tripType: 'oneWay',
    fromAirport: 'DAC',
    fromCity: 'Dhaka',
    toAirport: 'CXB',
    toCity: "Cox's Bazar",
    departureDate: getTodayDateString(0),
    returnDate: getTodayDateString(3),
    multiCityLegs: [
      { fromAirport: 'DAC', fromCity: 'Dhaka', toAirport: 'CXB', toCity: "Cox's Bazar", departureDate: getTodayDateString(0) },
      { fromAirport: 'CXB', fromCity: "Cox's Bazar", toAirport: 'CGP', toCity: 'Chattogram', departureDate: getTodayDateString(4) },
    ],
    adults: 1,
    children: 0,
    infants: 0,
    cabinClass: 'ECONOMY',
  },
  setFlightSearch: (patch) =>
    set((state) => {
      const next = { ...state.flightSearch, ...patch };
      if (next.tripType === 'roundTrip' && (!next.returnDate || next.returnDate < next.departureDate)) {
        next.returnDate = next.departureDate;
      }
      return { flightSearch: next };
    }),
  swapFlightAirports: () =>
    set((state) => ({
      flightSearch: {
        ...state.flightSearch,
        fromAirport: state.flightSearch.toAirport,
        fromCity: state.flightSearch.toCity,
        toAirport: state.flightSearch.fromAirport,
        toCity: state.flightSearch.fromCity,
      },
    })),

  hotelSearch: {
    destination: "Cox's Bazar",
    checkIn: getTodayDateString(0),
    checkOut: getTodayDateString(2),
    rooms: 1,
    guests: 2,
  },
  setHotelSearch: (patch) =>
    set((state) => ({ hotelSearch: { ...state.hotelSearch, ...patch } })),

  holidaySearch: {
    destination: 'Sajek Valley',
    month: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
    budgetRange: 'BDT 5,000 - 15,000',
  },
  setHolidaySearch: (patch) =>
    set((state) => ({ holidaySearch: { ...state.holidaySearch, ...patch } })),

  visaSearch: {
    country: 'Thailand',
    countryCode: 'TH',
    visaType: 'TOURIST',
  },
  setVisaSearch: (patch) =>
    set((state) => ({ visaSearch: { ...state.visaSearch, ...patch } })),

  busLaunchSearch: {
    vehicleType: 'bus',
    fromCity: 'Dhaka',
    toCity: "Cox's Bazar",
    journeyDate: getTodayDateString(0),
  },
  setBusLaunchSearch: (patch) =>
    set((state) => ({ busLaunchSearch: { ...state.busLaunchSearch, ...patch } })),

  trainSearch: {
    fromStation: 'Dhaka (Kamalapur)',
    toStation: 'Chattogram',
    journeyDate: getTodayDateString(0),
    seatClass: 'ALL',
  },
  setTrainSearch: (patch) =>
    set((state) => ({ trainSearch: { ...state.trainSearch, ...patch } })),
}));
