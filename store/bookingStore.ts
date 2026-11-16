import { create } from 'zustand';
import { calculateGatewayFee, FeeCalculation, PaymentMethodType } from '@/services/payments/feeCalculator';

export type ProductBookingType =
  | 'FLIGHT'
  | 'HOTEL'
  | 'PACKAGE'
  | 'BUS'
  | 'LAUNCH'
  | 'TRAIN'
  | 'VISA'
  | 'OTHER';

export interface TravelerData {
  title: 'MR' | 'MRS' | 'MS' | 'MSTR' | 'MISS';
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  nationality: string;
  idType?: 'NID' | 'PASSPORT' | 'BIRTH_REGISTRATION';
  idNumber?: string;
  passportNumber?: string;
  passportIssueDate?: string;
  passportExpiry?: string;
  issuingCountry?: string;
  nidNumber?: string;
  phone?: string;
  email?: string;
  seatPreference?: string;
  mealPreference?: string;
  frequentFlyerAirline?: string;
  frequentFlyerNumber?: string;
  saveToProfile?: boolean;
}

export interface BookingState {
  step: 1 | 2 | 3 | 4;
  bookingType: ProductBookingType;
  item: any; // The selected flight, hotel room, package, bus/launch trip, train trip, visa service
  selectedSeats: string[]; // For bus / launch / train / flights
  checkInDate?: string;
  checkOutDate?: string;
  travelers: TravelerData[];
  contact: {
    name: string;
    email: string;
    phone: string;
  };
  promoCode: string;
  discountAmount: number;
  paymentMethod: PaymentMethodType;
  convenienceFee: number;
  insuranceSelected: boolean;
  insuranceAmount: number;
  confirmedBooking: any | null;
  holdExpiresAt?: string;

  setStep: (step: 1 | 2 | 3 | 4) => void;
  setBookingItem: (type: ProductBookingType, item: any) => void;
  setSelectedSeats: (seats: string[]) => void;
  toggleSeat: (seatNum: string) => void;
  setDates: (checkIn?: string, checkOut?: string) => void;
  setTravelers: (travelers: TravelerData[]) => void;
  updateTraveler: (index: number, data: Partial<TravelerData>) => void;
  setContact: (contact: { name: string; email: string; phone: string }) => void;
  applyPromo: (code: string, discount: number) => void;
  removePromo: () => void;
  toggleInsurance: () => void;
  setPaymentMethod: (method: PaymentMethodType) => void;
  setConfirmedBooking: (booking: any) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  step: 1,
  bookingType: 'FLIGHT',
  item: null,
  selectedSeats: [],
  travelers: [
    {
      title: 'MR',
      firstName: '',
      lastName: '',
      dateOfBirth: '1995-01-01',
      gender: 'MALE',
      nationality: 'Bangladeshi',
      passportNumber: '',
      nidNumber: '',
    },
  ],
  contact: {
    name: '',
    email: '',
    phone: '',
  },
  promoCode: '',
  discountAmount: 0,
  paymentMethod: 'BKASH',
  convenienceFee: 150,
  insuranceSelected: false,
  insuranceAmount: 250,
  confirmedBooking: null,
  holdExpiresAt: undefined,

  setStep: (step) => set({ step }),
  setBookingItem: (bookingType, item) =>
    set({
      bookingType,
      item,
      step: 1,
      selectedSeats: item?.seats || [],
      holdExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    }),
  setSelectedSeats: (selectedSeats) => set({ selectedSeats }),
  toggleSeat: (seatNum) =>
    set((state) => {
      const exists = state.selectedSeats.includes(seatNum);
      const updated = exists
        ? state.selectedSeats.filter((s) => s !== seatNum)
        : [...state.selectedSeats, seatNum];
      return { selectedSeats: updated };
    }),
  setDates: (checkInDate, checkOutDate) => set({ checkInDate, checkOutDate }),
  setTravelers: (travelers) => set({ travelers }),
  updateTraveler: (index, data) =>
    set((state) => {
      const updated = [...state.travelers];
      updated[index] = { ...updated[index], ...data };
      return { travelers: updated };
    }),
  setContact: (contact) => set({ contact }),
  applyPromo: (promoCode, discountAmount) => set({ promoCode, discountAmount }),
  removePromo: () => set({ promoCode: '', discountAmount: 0 }),
  toggleInsurance: () => set((state) => ({ insuranceSelected: !state.insuranceSelected })),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setConfirmedBooking: (confirmedBooking) => set({ confirmedBooking, step: 4 }),
  resetBooking: () =>
    set({
      step: 1,
      item: null,
      selectedSeats: [],
      promoCode: '',
      discountAmount: 0,
      paymentMethod: 'BKASH',
      confirmedBooking: null,
      insuranceSelected: false,
      holdExpiresAt: undefined,
    }),
}));
