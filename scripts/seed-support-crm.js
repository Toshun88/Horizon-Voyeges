const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedSupportCrm() {
  console.log('--- SEEDING SUPPORT & CRM DATA ---');

  // 1. Business Hours
  const businessHoursSchedule = JSON.stringify({
    saturday: { open: '09:00', close: '21:00' },
    sunday: { open: '09:00', close: '21:00' },
    monday: { open: '09:00', close: '21:00' },
    tuesday: { open: '09:00', close: '21:00' },
    wednesday: { open: '09:00', close: '21:00' },
    thursday: { open: '09:00', close: '21:00' },
    friday: { open: '14:00', close: '21:00' },
  });

  const dhakaHours = await prisma.businessHours.upsert({
    where: { name: 'Dhaka Standard Support Hours' },
    update: { scheduleJson: businessHoursSchedule },
    create: {
      name: 'Dhaka Standard Support Hours',
      timezone: 'Asia/Dhaka',
      scheduleJson: businessHoursSchedule,
      isDefault: true,
    },
  });
  console.log('✓ Business Hours created/updated:', dhakaHours.name);

  // 2. Support Teams
  const teams = [
    { name: 'General Support & Bookings', description: 'Frontline ticketing, timetable enquiries, and web support' },
    { name: 'Escalations & Refunds', description: 'BRTA/BR stepped refunds, disputed payments, and cancellations' },
    { name: 'VIP & Corporate Concierge', description: 'High-value corporate clients, B2B agents, and luxury tours' },
    { name: 'Sales & Custom Holidays', description: 'Tour packages, group quotes, Hajj/Umrah, and corporate events' },
  ];

  const teamRecords = {};
  for (const t of teams) {
    const rec = await prisma.supportTeam.upsert({
      where: { name: t.name },
      update: { description: t.description },
      create: t,
    });
    teamRecords[t.name] = rec;
  }
  console.log(`✓ ${teams.length} Support Teams created/updated`);

  // 3. SLA Policies
  const slaPolicies = [
    {
      name: 'Standard Support SLA',
      isDefault: true,
      category: null,
      priority: null,
      firstResponseTimeMins: 60,
      resolutionTimeMins: 480, // 8 hours
      businessHoursId: dhakaHours.id,
    },
    {
      name: 'Urgent Refund & Cancellation SLA',
      isDefault: false,
      category: 'CANCELLATION_REFUND',
      priority: 'URGENT',
      firstResponseTimeMins: 15,
      resolutionTimeMins: 120, // 2 hours
      businessHoursId: dhakaHours.id,
    },
    {
      name: 'VIP Concierge SLA',
      isDefault: false,
      category: 'CORPORATE_ENQUIRY',
      priority: 'HIGH',
      firstResponseTimeMins: 15,
      resolutionTimeMins: 180, // 3 hours
      businessHoursId: dhakaHours.id,
    },
  ];

  const slaRecords = {};
  for (const s of slaPolicies) {
    const rec = await prisma.slaPolicy.upsert({
      where: { name: s.name },
      update: {
        firstResponseTimeMins: s.firstResponseTimeMins,
        resolutionTimeMins: s.resolutionTimeMins,
        businessHoursId: s.businessHoursId,
      },
      create: s,
    });
    slaRecords[s.name] = rec;
  }
  console.log(`✓ ${slaPolicies.length} SLA Policies created/updated`);

  // 4. Support Tags
  const tags = [
    { name: 'VIP', color: '#E11D48', description: 'High LTV or executive traveler' },
    { name: 'Frequent Coxs Bazar', color: '#0D9488', description: 'Travels 3+ times annually to Coxs Bazar' },
    { name: 'Corporate Account', color: '#2563EB', description: 'Linked to registered corporate enterprise' },
    { name: 'Refund Requested', color: '#D97706', description: 'Active refund ticket awaiting calculation' },
    { name: 'High Touch', color: '#7C3AED', description: 'Senior citizen or requiring concierge assistance' },
    { name: 'Service Complaint', color: '#DC2626', description: 'Dispute or service grievance logged' },
  ];

  for (const tag of tags) {
    await prisma.supportTag.upsert({
      where: { name: tag.name },
      update: { color: tag.color, description: tag.description },
      create: tag,
    });
  }
  console.log(`✓ ${tags.length} Support Tags seeded`);

  // 5. Message Templates (Bilingual Canned Replies)
  const templates = [
    {
      name: 'canned_greeting',
      category: 'SUPPORT_CANNED',
      channel: 'ALL',
      subjectEn: 'Horizon Voyages Support: How can we assist you today?',
      subjectBn: 'হরাইজন ভয়েজেস সাপোর্ট: আপনাকে কীভাবে সাহায্য করতে পারি?',
      bodyEn: 'Hello {{customer_name}}, thank you for reaching out to Horizon Voyages. How can our travel concierge team assist you with your booking (Ref: {{booking_ref}})?',
      bodyBn: 'আসসালামু আলাইকুম {{customer_name}}, হরাইজন ভয়েজেস-এ যোগাযোগের জন্য ধন্যবাদ। আপনার বুকিং (রেফ: {{booking_ref}}) সংক্রান্ত বিষয়ে কীভাবে সাহায্য করতে পারি?',
      variablesList: JSON.stringify(['customer_name', 'booking_ref']),
    },
    {
      name: 'canned_ticket_resolved',
      category: 'SUPPORT_CANNED',
      channel: 'ALL',
      subjectEn: 'Ticket {{ticket_number}} has been resolved',
      subjectBn: 'আপনার সাপোর্ট টিকিট {{ticket_number}} সমাধান হয়েছে',
      bodyEn: 'Dear {{customer_name}}, your support request regarding {{subject}} has been resolved by our team. Resolution summary: {{resolution_notes}}. Please let us know if you need anything further.',
      bodyBn: 'প্রিয় {{customer_name}}, {{subject}} সংক্রান্ত আপনার সাপোর্ট টিকিটটি সমাধান করা হয়েছে। সমাধানের সারসংক্ষেপ: {{resolution_notes}}। আপনার আর কোনো জিজ্ঞাসা থাকলে অনুগ্রহ করে জানান।',
      variablesList: JSON.stringify(['customer_name', 'ticket_number', 'subject', 'resolution_notes']),
    },
    {
      name: 'canned_refund_stepped',
      category: 'SUPPORT_CANNED',
      channel: 'ALL',
      subjectEn: 'Refund Processed for Booking {{booking_ref}}',
      subjectBn: 'বুকিং {{booking_ref}}-এর রিফান্ড সম্পন্ন হয়েছে',
      bodyEn: 'Dear {{customer_name}}, your cancellation for {{service_title}} has been processed. Total refund amount of ৳{{refund_amount}} has been credited. Cancellation deduction of ৳{{deduction_amount}} was calculated per regulatory guidelines.',
      bodyBn: 'প্রিয় {{customer_name}}, {{service_title}}-এর জন্য আপনার বাতিলকরণ সম্পন্ন হয়েছে। মোট রিফান্ড ৳{{refund_amount}} আপনার অ্যাকাউন্টে পাঠানো হয়েছে। সরকারি নিয়ম অনুযায়ী ৳{{deduction_amount}} কর্তন করা হয়েছে।',
      variablesList: JSON.stringify(['customer_name', 'service_title', 'refund_amount', 'deduction_amount']),
    },
    {
      name: 'disruption_bulk_alert',
      category: 'DISRUPTION_ALERT',
      channel: 'ALL',
      subjectEn: 'Schedule Alert: Disruption on {{route_title}}',
      subjectBn: 'শিডিউল সতর্কতা: {{route_title}}-এ শিডিউল পরিবর্তন',
      bodyEn: 'Important update for {{customer_name}} (PNR: {{pnr}}): Due to {{disruption_reason}}, departure for {{service_title}} on {{travel_date}} is affected. Our support desk has opened Ticket {{ticket_number}} for you. You may reschedule or request a 100% full waiver refund.',
      bodyBn: 'জরুরি নোটিশ {{customer_name}} (পিএনআর: {{pnr}}): {{disruption_reason}}-এর কারণে {{travel_date}} তারিখে {{service_title}}-এর যাত্রা বিলম্বিত/স্থগিত হয়েছে। আপনার জন্য টিকিট {{ticket_number}} খোলা হয়েছে। আপনি বিনামূল্যে তারিখ পরিবর্তন বা ১০০% পূর্ণ রিফান্ড নিতে পারবেন।',
      variablesList: JSON.stringify(['customer_name', 'pnr', 'disruption_reason', 'service_title', 'travel_date', 'ticket_number']),
    },
    {
      name: 'post_trip_survey',
      category: 'REVIEW_REQUEST',
      channel: 'ALL',
      subjectEn: 'How was your journey with Horizon Voyages?',
      subjectBn: 'হরাইজন ভয়েজেসের সাথে আপনার ভ্রমণ কেমন ছিল?',
      bodyEn: 'Hello {{customer_name}}, we hope you enjoyed your trip on {{service_title}}! Could you spare 30 seconds to rate your experience? Visit: https://horizonvoyages.com/help/requests/feedback?booking={{booking_ref}}',
      bodyBn: 'আসসালামু আলাইকুম {{customer_name}}, আশা করি {{service_title}}-এ আপনার যাত্রা আনন্দদায়ক ছিল! আপনার অভিজ্ঞতা কেমন ছিল তা জানাতে ৩০ সেকেন্ড সময় দিন: https://horizonvoyages.com/help/requests/feedback?booking={{booking_ref}}',
      variablesList: JSON.stringify(['customer_name', 'service_title', 'booking_ref']),
    },
  ];

  for (const tmpl of templates) {
    await prisma.messageTemplate.upsert({
      where: { name: tmpl.name },
      update: tmpl,
      create: tmpl,
    });
  }
  console.log(`✓ ${templates.length} Message Templates seeded`);

  // 6. Comprehensive FAQ Articles
  const faqs = [
    {
      slug: 'bus-ticket-cancellation-and-refund-rules',
      category: 'BUS',
      titleEn: 'How do I cancel my intercity bus ticket and what are the refund deduction rules?',
      titleBn: 'আন্তঃজেলা বাস টিকিট কীভাবে বাতিল করব এবং রিফান্ডের নিয়ম কী?',
      contentEn: `Under Bangladesh Road Transport Authority (BRTA) official guidelines and Horizon Voyages operator policies:
- **More than 48 hours prior to departure**: 10% deduction of base fare.
- **Between 24 to 48 hours prior to departure**: 25% deduction of base fare.
- **Between 12 to 24 hours prior to departure**: 50% deduction of base fare.
- **Less than 12 hours prior to departure**: Non-refundable.

To initiate a refund, search your PNR at **/help/requests** or contact our 24/7 WhatsApp desk at **+8801675360022**. Refunds to bKash and Nagad are typically disbursed within 2 to 4 business hours.`,
      contentBn: `বাংলাদেশ সড়ক পরিবহন কর্তৃপক্ষ (বিআরটিএ) এবং হরাইজন ভয়েজেসের নীতিমালা অনুযায়ী:
- **যাত্রার ৪৮ ঘণ্টার বেশি পূর্বে**: মূল ভাড়ার ১০% কর্তন।
- **যাত্রার ২৪ থেকে ৪৮ ঘণ্টার মধ্যে**: মূল ভাড়ার ২৫% কর্তন।
- **যাত্রার ১২ থেকে ২৪ ঘণ্টার মধ্যে**: মূল ভাড়ার ৫০% কর্তন।
- **যাত্রার ১২ ঘণ্টার কম সময়ে**: কোনো রিফান্ড প্রযোজ্য নয়।

রিফান্ডের আবেদন করতে **/help/requests**-এ আপনার পিএনআর অনুসন্ধান করুন বা আমাদের ২৪/৭ হোয়াটসঅ্যাপ হেল্পডেস্কে (+৮৮০১৬৭৫৩৬০০২২) যোগাযোগ করুন।`,
      orderRank: 1,
    },
    {
      slug: 'bangladesh-railway-train-ticket-issuance-policy',
      category: 'TRAIN',
      titleEn: 'How does Horizon Voyages handle Bangladesh Railway (BR) train tickets?',
      titleBn: 'হরাইজন ভয়েজেসে বাংলাদেশ রেলওয়ের ট্রেনের টিকিট কীভাবে ইস্যু করা হয়?',
      contentEn: `In compliance with Bangladesh Railway Commercial Code and authorized third-party partner guidelines:
1. **Assisted Ticketing Mode**: When booking via our website or branch counters, your reservation is verified against official BR passenger quota rules (maximum 4 tickets per National ID / Passport).
2. **Pending Official Issuance**: A booking receipt marked "PENDING OFFICIAL ISSUANCE" is issued upon payment confirmation while our desk secures the official BR PNR.
3. **Official E-Ticket**: Once fulfilled, the official Bangladesh Railway E-Ticket with verification QR is dispatched to your registered SMS and email.
4. **Train Cancellations**: Tickets cancelled more than 48 hours before train departure receive a refund with a statutory 10% cancellation charge.`,
      contentBn: `বাংলাদেশ রেলওয়ের বাণিজ্যিক বিধিমালা অনুযায়ী:
১. **সহায়তাপ্রাপ্ত বুকিং মোড**: আপনার বুকিং সর্বোচ্চ ৪টি টিকিট প্রতি জাতীয় পরিচয়পত্র/পাসপোর্ট নীতিমালার অধীনে যাচাই করা হয়।
২. **অফিসিয়াল টিকিট প্রাপ্তি**: টিকিট ইস্যু হওয়ার পর সরাসরি কিউআর কোডসহ আপনার ইমেইল ও মোবাইলে পাঠানো হয়।
৩. **বাতিলকরণ নীতি**: ট্রেন ছাড়ার ৪৮ ঘণ্টার বেশি পূর্বে বাতিল করলে সরকারি ১০% চার্জ প্রযোজ্য হয়।`,
      orderRank: 2,
    },
    {
      slug: 'sadarghat-launch-cabin-booking-and-manifest',
      category: 'LAUNCH',
      titleEn: 'Can I book launch cabins online and how are BIWTA manifests handled?',
      titleBn: 'অনলাইনে লঞ্চের কেবিন বুকিং কীভাবে করবেন এবং বিআইডব্লিউটিএ যাত্রীতালিকা কীভাবে সংরক্ষিত হয়?',
      contentEn: `Horizon Voyages covers major river routes departing from Sadarghat River Port, Dhaka to Barishal, Bhola, Patuakhali, Chandpur, and Hatiya:
- **Cabin Tiers**: Single AC, Deluxe Double VIP, and Family Suites are booked with direct deck selection.
- **BIWTA Manifest Export**: River safety regulations require complete passenger names and contact phone numbers for the vessel manifest before casting off.
- **Weather Alerts**: In the event of BIWTA river signal 2 or 3 suspensions, full 100% waiver refunds or free rescheduling are automatically provided.`,
      contentBn: `সদরঘাট নদীবন্দর থেকে বরিশাল, ভোলা, পটুয়াখালী ও চাঁদপুরের লঞ্চের কেবিন হরাইজন ভয়েজেসে বুক করা যায়। সরকারি নিরাপত্তা নীতি অনুযায়ী যাত্রীদের নাম ও মোবাইল নম্বর সংরক্ষণ বাধ্যতামূলক। নদী সংকেতের কারণে লঞ্চ স্থগিত হলে ১০০% পূর্ণ রিফান্ড নিশ্চিত করা হয়।`,
      orderRank: 3,
    },
    {
      slug: 'supported-bangladesh-payment-methods',
      category: 'PAYMENT_REFUND',
      titleEn: 'What payment methods are supported in Bangladesh?',
      titleBn: 'হরাইজন ভয়েজেসে কোন কোন পেমেন্ট মাধ্যম গ্রহণ করা হয়?',
      contentEn: `We support 100% localized payment methods:
- **Mobile Financial Services (MFS)**: bKash (Direct Tokenized Checkout) and Nagad PGW.
- **Debit / Credit Cards**: Visa, Mastercard, American Express, and UnionPay via SSLCommerz 3D-Secure.
- **Internet Banking**: City Bank Citytouch, BRAC Bank, Dutch-Bangla Bank PLC (NexusPay).
- **Physical Counter Cash**: Visit our Gulshan, Chattogram, or Airport branch desks for cash payments and instant 80mm thermal receipt printing.`,
      contentBn: `আমাদের প্ল্যাটফর্মে বিকাশ, নগদ, ভিসা, মাস্টারকার্ড, অ্যামেক্স এবং সিটিটাচ/ব্র্যাক ব্যাংক ইন্টারনেট ব্যাংকিং সম্পূর্ণ নিরাপদভাবে ব্যবহৃত হয়। এছাড়াও গুলশান ও বিমানবন্দর কাউন্টারে সরাসরি নগদ পরিশোধ করা যায়।`,
      orderRank: 4,
    },
  ];

  for (const faq of faqs) {
    await prisma.fAQArticle.upsert({
      where: { slug: faq.slug },
      update: faq,
      create: faq,
    });
  }
  console.log(`✓ ${faqs.length} FAQ Articles seeded`);

  // 7. Seed Initial Customer Profiles
  // Find or create customer for traveler@horizonvoyages.com
  const travelerUser = await prisma.user.findFirst({
    where: { email: 'traveler@horizonvoyages.com' },
  });

  let customer1 = await prisma.customer.findFirst({
    where: { primaryEmail: 'traveler@horizonvoyages.com' },
  });

  if (!customer1) {
    customer1 = await prisma.customer.create({
      data: {
        userId: travelerUser ? travelerUser.id : null,
        name: 'Tanvir Hossain',
        primaryPhone: '+8801711998877',
        primaryEmail: 'traveler@horizonvoyages.com',
        maskedNid: '329*******',
        maskedPassport: 'A1****26',
        preferredChannel: 'WHATSAPP',
        language: 'en',
        lifetimeValuePaisa: BigInt(4850000), // ৳48,500
        totalBookingsCount: 5,
        consentMarketing: true,
        consentMarketingAt: new Date(),
        consentSource: 'CHECKOUT',
        isVip: true,
        notes: 'Frequent flier on Dhaka-Coxs Bazar route. Prefers window seats.',
      },
    });

    await prisma.customerContactMethod.createMany({
      data: [
        { customerId: customer1.id, type: 'PHONE', value: '+8801711998877', isPrimary: true, isVerified: true },
        { customerId: customer1.id, type: 'EMAIL', value: 'traveler@horizonvoyages.com', isPrimary: true, isVerified: true },
        { customerId: customer1.id, type: 'WHATSAPP', value: '+8801711998877', isPrimary: false, isVerified: true },
      ],
    });

    // Tag customer
    const vipTag = await prisma.supportTag.findUnique({ where: { name: 'VIP' } });
    if (vipTag) {
      await prisma.customerTag.create({
        data: { customerId: customer1.id, tagId: vipTag.id, assignedBy: 'System' },
      });
    }
    console.log('✓ Seeded VIP Customer:', customer1.name);
  }

  // 8. Seed Sample Conversation & Ticket
  const existingConv = await prisma.conversation.findFirst({
    where: { customerId: customer1.id },
  });

  if (!existingConv) {
    const conv = await prisma.conversation.create({
      data: {
        customerId: customer1.id,
        channel: 'WHATSAPP',
        status: 'ACTIVE',
        subject: 'Enquiry regarding Coxs Bazar flight rescheduling',
        lastMessageSnippet: 'Can I reschedule my flight departure to tomorrow morning?',
        unreadCountAgent: 1,
        unreadCountCustomer: 0,
        messages: {
          create: [
            {
              senderType: 'CUSTOMER',
              senderName: 'Tanvir Hossain',
              channel: 'WHATSAPP',
              direction: 'INBOUND',
              content: 'Hello team, I have a confirmed flight booking for tomorrow evening (Ref: HV-CXB-99). Is it possible to reschedule to the 9:30 AM morning departure?',
            },
            {
              senderType: 'AGENT',
              senderName: 'Rahim Ahmed (Staff)',
              channel: 'WHATSAPP',
              direction: 'OUTBOUND',
              content: 'Assalamu Alaikum Mr. Tanvir. We are checking seat availability on Biman BG 433 morning departure. Please allow us 5 minutes.',
            },
          ],
        },
      },
    });

    // Create Support Ticket
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber: 'TCK-2026-0001',
        customerId: customer1.id,
        conversationId: conv.id,
        category: 'BOOKING_CHANGE',
        priority: 'HIGH',
        status: 'OPEN',
        subject: 'Flight Date Reschedule Request - DAC to CXB',
        description: 'Customer requests shifting departure from BG 435 (evening) to BG 433 (09:30 AM).',
        slaPolicyId: slaRecords['VIP Concierge SLA']?.id,
        firstResponseDueAt: new Date(Date.now() + 15 * 60 * 1000),
        resolutionDueAt: new Date(Date.now() + 180 * 60 * 1000),
        events: {
          create: [
            {
              eventType: 'STATUS_CHANGE',
              actorName: 'System',
              oldValue: 'NEW',
              newValue: 'OPEN',
              notes: 'Ticket auto-opened from WhatsApp inbound message',
            },
          ],
        },
      },
    });
    console.log('✓ Seeded Sample Conversation & Ticket:', ticket.ticketNumber);
  }

  // 9. Seed Sample CRM Lead & Quote
  const existingLead = await prisma.crmLead.findFirst({
    where: { leadNumber: 'LED-2026-0001' },
  });

  if (!existingLead) {
    const lead = await prisma.crmLead.create({
      data: {
        leadNumber: 'LED-2026-0001',
        customerId: customer1.id,
        title: 'Corporate Retreat: 25 Pax Coxs Bazar 3D2N',
        contactName: 'Tanvir Hossain',
        contactPhone: '+8801711998877',
        contactEmail: 'traveler@horizonvoyages.com',
        source: 'CORPORATE_FORM',
        utmSource: 'linkedin',
        utmCampaign: 'corporate-2026',
        destination: 'Coxs Bazar',
        paxCount: 25,
        budgetBdt: 750000,
        stage: 'QUOTE_SENT',
        notes: 'Corporate annual retreat. Needs 5-star resort, conference hall, and private AC coach transfers.',
      },
    });

    const quote = await prisma.crmQuote.create({
      data: {
        quoteNumber: 'QTE-2026-0001',
        leadId: lead.id,
        customerId: customer1.id,
        title: 'Executive 3D2N Coxs Bazar Package for 25 Delegates',
        destination: 'Coxs Bazar',
        paxCount: 25,
        validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        subtotalPaisa: BigInt(70000000), // ৳700,000
        taxPaisa: BigInt(3500000),       // ৳35,000
        discountPaisa: BigInt(2500000),  // ৳25,000
        totalPaisa: BigInt(71000000),    // ৳710,000
        currency: 'BDT',
        itineraryJson: JSON.stringify([
          { day: 1, title: 'Arrival & Welcome Dinner', details: 'Flight arrival at CXB airport, private Green Line coach transfer to Sayeman Beach Resort, executive sea-view check-in, sunset gala dinner.' },
          { day: 2, title: 'Conference & Inani Marine Drive Tour', details: 'Half-day conference session in Grand Ballroom with audio-visual equipment, lunch, afternoon tour of Inani Beach and Himchari.' },
          { day: 3, title: 'Beach Leisure & Departure', details: 'Morning beach activities, buffet lunch, transfer to Coxs Bazar airport for return flight to Dhaka.' },
        ]),
        inclusionsJson: JSON.stringify([
          'Return domestic flights Dhaka-Coxs Bazar (Biman / US-Bangla)',
          '2 Nights Deluxe Sea View accommodation at Sayeman Beach Resort',
          'All meals (Buffet breakfast, 2 lunches, 2 executive dinners)',
          'Exclusive AC Scania coach for all local airport and sightseeing transfers',
          'Conference hall reservation with tea/coffee breaks',
        ]),
        exclusionsJson: JSON.stringify([
          'Personal laundry and telephone charges',
          'Optional water sports (jet ski, parasailing)',
        ]),
        termsConditions: '50% advance upon contract signing. Balance 50% payable 7 days prior to departure. Free cancellation up to 14 days before check-in.',
        status: 'SENT',
        sentAt: new Date(),
      },
    });
    console.log('✓ Seeded Sample Lead & Quote:', quote.quoteNumber);
  }

  // 10. Seed Authentic Survey Response
  const existingSurvey = await prisma.surveyResponse.findFirst({
    where: { customerId: customer1.id },
  });

  if (!existingSurvey) {
    await prisma.surveyResponse.create({
      data: {
        customerId: customer1.id,
        csatScore: 5,
        npsScore: 10,
        feedbackText: 'Outstanding service on my recent train and hotel booking. The ticket was issued quickly and the counter staff were courteous.',
        channel: 'WHATSAPP',
      },
    });
    console.log('✓ Seeded Authentic Survey Response (CSAT: 5, NPS: 10)');
  }

  console.log('====================================================');
  console.log('✓ CUSTOMER SUPPORT & CRM SEEDING COMPLETED CLEANLY');
  console.log('====================================================');
}

seedSupportCrm()
  .catch((e) => {
    console.error('Error seeding support CRM data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
