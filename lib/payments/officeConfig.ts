export interface OfficePaymentInstructions {
  reference: string;
  deadlineHours: number;
  counterAddress: string;
  counterHours: string;
  hotline: string;
  whatsapp: string;
  bankAccounts: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch: string;
    routingNumber: string;
  }[];
}

export const OFFICE_PAYMENT_CONFIG: OfficePaymentInstructions = {
  reference: '',
  deadlineHours: 24,
  counterAddress: 'Horizon Voyages, Level 4, Plot 12, Gulshan Avenue, Gulshan-1, Dhaka-1212',
  counterHours: 'Saturday to Thursday: 09:00 AM – 08:00 PM, Friday: 02:00 PM – 08:00 PM',
  hotline: '+880 1675-360022',
  whatsapp: '+8801675360022',
  bankAccounts: [
    {
      bankName: 'BRAC Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1501204859600001',
      branch: 'Gulshan 1 Branch',
      routingNumber: '060261735',
    },
    {
      bankName: 'The City Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1102938475001',
      branch: 'Gulshan Branch',
      routingNumber: '225261890',
    },
    {
      bankName: 'Dutch-Bangla Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1161100034981',
      branch: 'Gulshan Branch',
      routingNumber: '090261453',
    },
  ],
};
