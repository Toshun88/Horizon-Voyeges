import { z } from 'zod';

export const flightSearchSchema = z.object({
  tripType: z.enum(['oneWay', 'roundTrip', 'multiCity']).default('oneWay'),
  fromAirport: z.string().min(3, 'Select departure airport'),
  toAirport: z.string().min(3, 'Select arrival airport'),
  departureDate: z.string().min(1, 'Select departure date'),
  returnDate: z.string().optional(),
  adults: z.number().int().min(1).max(9).default(1),
  children: z.number().int().min(0).max(8).default(0),
  infants: z.number().int().min(0).max(4).default(0),
  cabinClass: z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']).default('ECONOMY'),
}).refine(
  (data) => {
    if (data.tripType === 'roundTrip' && !data.returnDate) {
      return false;
    }
    return true;
  },
  {
    message: 'Return date is required for round trips',
    path: ['returnDate'],
  }
).refine(
  (data) => data.fromAirport !== data.toAirport,
  {
    message: 'Departure and arrival airports cannot be the same',
    path: ['toAirport'],
  }
);

export const hotelSearchSchema = z.object({
  destination: z.string().min(2, 'Enter city, area or hotel name'),
  checkIn: z.string().min(1, 'Select check-in date'),
  checkOut: z.string().min(1, 'Select check-out date'),
  rooms: z.number().int().min(1).max(8).default(1),
  guests: z.number().int().min(1).max(16).default(2),
});

export const holidaySearchSchema = z.object({
  destination: z.string().optional(),
  month: z.string().optional(),
  budgetRange: z.string().optional(),
});

export const visaSearchSchema = z.object({
  country: z.string().min(2, 'Select country'),
  visaType: z.string().default('TOURIST'),
});

export const busLaunchSearchSchema = z.object({
  vehicleType: z.enum(['bus', 'launch']).default('bus'),
  fromCity: z.string().min(2, 'Select origin city'),
  toCity: z.string().min(2, 'Select destination city'),
  journeyDate: z.string().min(1, 'Select journey date'),
});

export const travelerSchema = z.object({
  title: z.enum(['MR', 'MRS', 'MS', 'MSTR', 'MISS']),
  firstName: z.string().min(2, 'First name as on passport/NID is required'),
  lastName: z.string().min(2, 'Last name is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  nationality: z.string().min(2).default('Bangladeshi'),
  passportNumber: z.string().optional(),
  passportExpiry: z.string().optional(),
  nidNumber: z.string().optional(),
  frequentFlyerNumber: z.string().optional(),
});

export const contactEnquirySchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  type: z.enum(['GENERAL', 'VISA', 'PACKAGE', 'CORPORATE']).default('GENERAL'),
});

export const corporateAccountSchema = z.object({
  companyName: z.string().min(2, 'Company name is required'),
  contactPerson: z.string().min(2, 'Contact person name is required'),
  workEmail: z.string().email('Valid work email is required'),
  phoneNumber: z.string().min(10, 'Phone number is required'),
  estimatedMonthlySpend: z.string().min(1, 'Please select monthly travel budget'),
  numberOfEmployees: z.string().min(1, 'Please select employee count'),
  notes: z.string().optional(),
});

export const promoCodeSchema = z.object({
  code: z.string().min(3, 'Enter a valid promo code'),
});
