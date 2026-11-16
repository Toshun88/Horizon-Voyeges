const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedDataSourcesAndBlogs() {
  console.log('Seeding Official Data Sources Registry...');
  
  const sources = [
    {
      name: 'Bangladesh Railway Official Timetable & Stoppage Matrix',
      category: 'RAILWAY',
      authority: 'Bangladesh Railway',
      portalUrl: 'https://railway.gov.bd',
      licenseType: 'Official Government Gazette / Open Access',
      status: 'verified',
      version: '2024–2026 Commercial Gazette',
      notes: 'Station stoppage sequences, distance scales, AC Berth, Snigdha, and Shovan Chair fare matrices.',
    },
    {
      name: 'BRTA Inter-District Bus Tariff Scales & Fitness Standards',
      category: 'ROAD_TRANSPORT',
      authority: 'Bangladesh Road Transport Authority (BRTA)',
      portalUrl: 'https://brta.gov.bd',
      licenseType: 'Official Gazette / Regulatory Tariff Order',
      status: 'verified',
      version: 'BRTA 2024 Inter-District Schedule',
      notes: 'Per-kilometer coach fare ceilings, express surcharges, and operator fitness compliance.',
    },
    {
      name: 'BIWTA Sadarghat Terminal Schedules & Safety By-Laws',
      category: 'RIVER_VESSEL',
      authority: 'Bangladesh Inland Water Transport Authority (BIWTA)',
      portalUrl: 'https://biwta.gov.bd',
      licenseType: 'Official Marine Regulations',
      status: 'verified',
      version: 'BIWTA Marine Gazette 2024',
      notes: 'Cabin classes, deck passenger limits, port embarkation surcharges, and monsoon river notices.',
    },
    {
      name: 'BIWTC Inland Passenger Vessel Tariff Matrices',
      category: 'RIVER_VESSEL',
      authority: 'Bangladesh Inland Water Transport Corporation (BIWTC)',
      portalUrl: 'https://biwtc.gov.bd',
      licenseType: 'Government Public Corporation Schedule',
      status: 'verified',
      version: 'BIWTC Tariff Schedule v4',
      notes: 'Official riverine distance tables and government vessel passenger fares.',
    },
    {
      name: 'CAAB Aeronautical Information Publication (AIP Bangladesh)',
      category: 'AVIATION',
      authority: 'Civil Aviation Authority of Bangladesh (CAAB)',
      portalUrl: 'https://caab.gov.bd',
      licenseType: 'ICAO Annex 15 Compliant AIP',
      status: 'verified',
      version: 'AIP Bangladesh 2025/2026',
      notes: 'IATA/ICAO airport codes, passenger embarkation fees, security charges, and runway specifications.',
    },
    {
      name: 'Bangladesh Bank National Payment Switch & MFS Regulations',
      category: 'PAYMENTS',
      authority: 'Bangladesh Bank (Payment Systems Department)',
      portalUrl: 'https://bb.org.bd',
      licenseType: 'Central Bank Circulars (PSD/BTRC)',
      status: 'verified',
      version: 'BB PSD Circular 2024/08',
      notes: 'MFS transaction limits, two-factor authentication rules, and merchant settlement turnaround standards.',
    },
    {
      name: 'OurAirports & OpenFlights Open Navigation Dataset',
      category: 'GEOGRAPHY',
      authority: 'OurAirports / OpenFlights Community',
      portalUrl: 'https://ourairports.com',
      licenseType: 'Public Domain / Creative Commons Attribution',
      status: 'verified',
      version: 'Global Airport Database 2025',
      notes: 'Verified geographic coordinates, IATA/ICAO mappings, elevation, and runway data.',
    },
    {
      name: 'Diplomatic Missions & Consular Affairs Visa Protocols',
      category: 'VISA',
      authority: 'Royal Thai Embassy & High Commission of Malaysia, Dhaka',
      portalUrl: 'https://dhaka.thaiembassy.org',
      licenseType: 'Consular Public Guidelines',
      status: 'verified',
      version: 'Consular Guidelines Q1-2026',
      notes: 'Official financial solvency thresholds, document checklists, and submission appointment procedures.',
    },
  ];

  for (const src of sources) {
    await prisma.dataSource.upsert({
      where: { name: src.name },
      update: src,
      create: src,
    });
  }
  console.log(`✓ ${sources.length} Official Data Sources registered in DataSource table.`);

  console.log('\nSeeding 4 Full 600+ Word SEO Travel Articles into BlogPost...');

  const blogPosts = [
    {
      slug: 'coxs-bazar-travel-guide-2026',
      title: "The Ultimate 2026 Guide to Cox's Bazar: Oceanfront Resorts, Marine Drive & Secret Sunsets",
      titleBn: 'কক্সবাজার ভ্রমণ গাইড ২০২৬: সেরা রিসোর্ট, মেরিন ড্রাইভ ও সূর্যাস্ত',
      excerpt: "Everything you need to plan the perfect trip to Cox's Bazar: fast train vs flight comparisons, best hotel booking in Cox's Bazar, scenic Marine Drive stops, and fresh seafood restaurants.",
      excerptBn: 'কক্সবাজার ভ্রমণের সম্পূর্ণ গাইড: ট্রেন ও ফ্লাইট তুলনা, সেরা হোটেল বুকিং, মেরিন ড্রাইভ এবং রূপচাঁদা ফ্রাই রেস্তোরাঁ।',
      author: 'Nabila Chowdhury',
      readTime: '6 min read',
      category: 'Beach & Nature',
      coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      publishedAt: '2026-11-05T09:00:00.000Z',
      tags: JSON.stringify(["Cox's Bazar", "Beach Vacation", "Marine Drive", "Hotels", "Bangladesh Railway"]),
      contentBn: `### বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকতে স্বাগতম

বঙ্গোপসাগরের কোল ঘেঁষে ১২০ কিলোমিটার দীর্ঘ অবিচ্ছিন্ন বালুকাময় সৈকত নিয়ে কক্সবাজার বাংলাদেশের পর্যটনের প্রধান আকর্ষণ। ট্রেন যোগাযোগ চালুর পর এখন ঢাকা থেকে মাত্র ৮ ঘণ্টায় সরাসরি কক্সবাজার পৌঁছানো যায়।

কক্সবাজার এক্সপ্রেস ও পর্যটক এক্সপ্রেস দিয়ে সহজে ভ্রমণ, ইনানী ও মেরিন ড্রাইভের নিরিবিলি রিসোর্টে থাকার পরামর্শ এবং স্থানীয় টাটকা সামুদ্রিক খাবারের স্বাদ নেওয়ার বিস্তারিত তথ্য এই গাইডে আলোচনা করা হয়েছে।`,
      content: `### Welcome to the World’s Longest Natural Sea Beach

Stretching over 120 kilometers along the Bay of Bengal, Cox's Bazar is Bangladesh’s undisputed coastal crown jewel. Whether you are traveling for a weekend beach getaway, a family reunion, or a photographic expedition down the iconic Marine Drive, proper planning guarantees an unforgettable experience. In this definitive guide, our travel editors break down the easiest transport options, verified luxury and boutique accommodations, dining hotspots, and day-trip itineraries.

---

### How to Get There: Train, Flight, or AC Coach?

The opening of the Dohazari–Cox’s Bazar Railway Link transformed travel to the southern coast. Here is how the transport modes compare:

1. **By Bangladesh Railway (Cox's Bazar Express 813/814 & Parjatak Express 815/816):**
   Departing daily from Dhaka Kamalapur and Biman Bandar, these modern broad-gauge intercity trains complete the picturesque journey in just 8 hours and 15 minutes. Featuring modern Chinese CRRC coaches with pneumatic suspension, AC Snigdha chairs and AC Berths, they offer serene comfort. Tickets sell out quickly during weekends, so book 10 days in advance.

2. **By Air (DAC to CXB):**
   Daily non-stop domestic flights operated by Biman Bangladesh Airlines, US-Bangla Airlines, and Air Astra get you from Dhaka Hazrat Shahjalal International Airport (DAC) to Cox's Bazar Airport (CXB) in just 55 minutes. If you are short on time, finding cheap flight tickets Bangladesh on Horizon Voyages lets you land before lunch.

3. **By Luxury Highway Coach:**
   Overnight multi-axle Scania and Hyundai coaches from Green Line, Hanif Enterprise, and Shohag Paribahan run non-stop via Chattogram. They are ideal for budget-conscious travelers who want to wake up by the sea at sunrise.

---

### Where to Stay: Hotel Booking Cox's Bazar

Choosing the right zone makes all the difference in crowd density and tranquility:

* **Kolatoli Beach (City Hub):**
  Ideal for quick access to restaurants, shopping bazaars, and beach water sports. Hotel The Cox Today and Long Beach Hotel provide family-friendly amenities, heated pools, and multi-cuisine buffet dining.
* **Inani & Himchari (Marine Drive Luxury):**
  If you crave secluded sands, crashing waves, and quiet luxury, stay along the Marine Drive. **Sayeman Beach Resort** at Surf City offers legendary oceanfront balconies overlooking the waves. Further south in Inani, **Royal Tulip Sea Pearl Beach Resort & Spa** features private beach access, waterparks, and world-class spa treatments.
* **Patuartek & Shamlapur Eco-Lodges:**
  Boutique bamboo cabanas and eco-resorts like **Mermaid Beach Resort** provide tranquil coral vistas, organic dining, and open-air beachfront cinema nights.

---

### Must-Do Experiences & Itinerary Highlights

1. **Drive the 80km Marine Drive to Teknaf:**
   Rent a private 4x4 open-top jeep or electric tom-tom and cruise down the Marine Drive. Flanked by lush green hills on the left and the roaring Bay of Bengal on the right, it is recognized as one of Asia's most scenic coastal highways. Stop at Himchari waterfall for panoramic hill-top ocean vistas.
2. **Watch Sunsets at Inani Coral Beach:**
   Unlike the sandy flats of Kolatoli, Inani features millions of ancient coral boulders scattered along the shoreline. During low tide, shallow tidal pools emerge with colorful sea anemones and crabs.
3. **Feast on Fresh Coastal Seafood:**
   Head to local spots in Laboni point for grilled Rupchanda (Silver Pomfret), Loitta Fry (Bombay Duck), spicy Crab Masala, and traditional shutki bhorta paired with hot steamed rice.
4. **Day Trip to Moheshkhali Island:**
   Take an exciting 25-minute speedboat ride across the channel from Cox’s Bazar 6 No. Ghat to Moheshkhali. Visit the ancient hilltop Adinath Temple dedicated to Lord Shiva and explore traditional Rakhine Buddhist pagodas and handloom weaving colonies.

---

### Essential Travel Tips & Ocean Safety

* **Check Beach Red Flags:** Always observe lifeguard flags posted by Sea Safe Lifeguards. Strong undercurrents can be hazardous during high tide.
* **Eco-Tourism Responsibility:** Cox’s Bazar’s fragile marine ecosystem depends on mindful visitors. Avoid single-use plastic bottles on the beach and never harvest live coral shells.
* **Best Season:** October through March brings sunny skies, calm blue waters, and pleasant 24°C coastal temperatures.`,
    },
    {
      slug: 'dhaka-to-dubai-flight-booking-guide',
      title: 'Dhaka to Dubai Flight Booking Handbook: Baggage Rules, Transit & Fare Hacks',
      titleBn: 'ঢাকা-দুবাই ফ্লাইট বুকিং হ্যান্ডবুক: ব্যাগেজ নিয়ম ও সাশ্রয়ী টিকিটের টিপস',
      excerpt: 'Master the Dhaka to Dubai route: direct airline comparisons between Emirates, Biman, and flydubai, baggage allowances, transit visa requirements, and cheap flight hacks.',
      excerptBn: 'ঢাকা থেকে দুবাই ফ্লাইটের পূর্ণাঙ্গ নির্দেশিকা: এমিরেটস, বিমান ও ফ্লাইদুবাই এয়ারলাইন্সের তুলনা এবং সাশ্রয়ী টিকিট পাওয়ার উপায়।',
      author: 'Shahriar Kabir',
      readTime: '7 min read',
      category: 'International Flights',
      coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
      publishedAt: '2026-11-08T11:30:00.000Z',
      tags: JSON.stringify(['Dubai Flights', 'Emirates', 'Biman Bangladesh', 'International Travel', 'Aviation Tips']),
      contentBn: `### মধ্যপ্রাচ্যের ব্যস্ততম রুটে ভ্রমণের সহজ নিয়মাবলী

প্রতি বছর কয়েক লক্ষ বাংলাদেশি পেশাজীবী ও পর্যটক সংযুক্ত আরব আমিরাতে ভ্রমণ করেন। এমিরেটস, বিমান বাংলাদেশ এবং ফ্লাইদুবাইয়ের ফ্লাইট তুলনা এবং ব্যাগেজ পলিসি ঠিকমতো জেনে টিকিট কাটলে হাজার হাজার টাকা সাশ্রয় সম্ভব।

হরাইজন ভয়েজেসে টিকিট কাটার সময় ব্যাগেজ পরিমাপ ও রিফান্ড পলিসি স্বচ্ছভাবে দেখে বুকিং সম্পন্ন করুন।`,
      content: `### Navigating the Busiest Middle East Corridor from Bangladesh

With hundreds of thousands of Bangladeshi professionals, expatriates, and leisure holidaymakers commuting to the United Arab Emirates every year, the Dhaka to Dubai route is one of South Asia’s highest-volume air corridors. Whether you are flying to Dubai International Airport (DXB) for shopping, visiting family, or connecting to flights across Europe and the Americas, securing the best fare and understanding baggage policies can save you tens of thousands of Taka.

In this comprehensive guide, we unpack flight schedules, terminal walkthroughs, visa regulations, and insider tricks to secure cheap flight tickets Bangladesh.

---

### Direct vs Connecting Flights: Airline Comparison

Over six airlines operate scheduled direct and one-stop flights from Dhaka (DAC) to Dubai (DXB) and Sharjah (SHJ):

1. **Emirates (DXB Terminal 3):**
   * **Aircraft:** Boeing 777-300ER with award-winning *ice* in-flight entertainment.
   * **Frequency:** 3 to 4 daily non-stop flights.
   * **Baggage Allowance:** 25kg to 35kg piece/weight system depending on fare tier (Flex vs Saver).
   * **The Verdict:** The benchmark for comfort, seamless transfers, and generous baggage allowances.
2. **Biman Bangladesh Airlines (DXB Terminal 1):**
   * **Aircraft:** Modern Boeing 787-8 and 787-9 Dreamliners.
   * **Flight Time:** Approximately 4 hours and 45 minutes direct.
   * **Baggage Allowance:** Standard 30kg checked luggage plus 7kg hand carry.
   * **The Verdict:** Unbeatable direct connectivity with warm Bengali hospitality and authentic deshi meals.
3. **US-Bangla Airlines (DXB Terminal 1):**
   * **Aircraft:** Boeing 737-800 and widebody Airbus A330.
   * **The Verdict:** Competitive economy fares, reliable on-time departure records, and frequent promotional bank discounts on Horizon Voyages.
4. **Air Arabia (Sharjah International Airport - SHJ):**
   * Located just 25 minutes north of Downtown Dubai, Air Arabia offers budget-friendly fares to Sharjah with free shuttle coach buses connecting passengers directly to Deira and Bur Dubai.

---

### Key Fare Hacks for Dhaka to Dubai Flights

* **The 45-Day Advance Rule:**
  Unlike domestic flights where fares remain relatively flat, international Middle East routes follow sharp yield management curves. Fares climb rapidly within 14 days of departure. Booking between 30 and 50 days in advance delivers savings of up to 25%.
* **Off-Peak Travel Days:**
  Departures on Tuesday and Wednesday are consistently priced lower than Thursday and Friday evening flights, which carry heavy expatriate passenger loads.
* **Double-Check Baggage Fare Codes:**
  Low-cost OTA listings often quote "Hand Baggage Only" basic economy tickets. On Horizon Voyages, our transparent fare breakdown clearly displays the exact checked baggage allowance (e.g. 20kg, 30kg, or 2 pieces) before you pay, protecting you from punitive airport counter excess charges (which can exceed BDT 2,500 per kilo).

---

### Dubai Tourist Visa & Entry Requirements for Bangladeshis

To board your flight from Dhaka, ensure your travel documents comply with UAE Federal Authority for Identity, Citizenship, Customs and Port Security (ICP) standards:

* **Valid Passport:** At least 6 months validity from entry date.
* **Tourist eVisa:** 30-Day or 60-Day Single/Multiple Entry Tourist Visa processed through an accredited agency like Horizon Voyages.
* **Return Air Ticket:** Confirmed return or onward ticket.
* **Hotel Reservation:** Confirmed hotel voucher or invitation letter with host Emirates ID copy.
* **Sufficient Funds:** Travelers should carry valid international credit cards or a minimum of AED 2,000 / USD 500 equivalent in cash.

---

### Airport Experience: Hazrat Shahjalal International Airport (DAC)

Arrive at Terminal 1/2 at least 3.5 hours before scheduled departure. Complete baggage tagging, clear immigration at the automated or manual desks, and take advantage of city bank partner lounge facilities (Balaka Executive Lounge, Eastern Bank Skylounge) on the first floor before your boarding call.

---

### In-Flight Transit Hacks & Duty-Free Allowances

For passengers connecting through Dubai onward to London Heathrow, New York JFK, or Toronto Pearson, transit protocols in Terminal 3 are exceptionally streamlined. Follow the red "Flight Connections" signage directly after disembarking without exiting immigration control. Duty-free shopping across concourses A, B, and C offers authentic dates, perfumes, and electronics. When returning home to Dhaka, remember Bangladesh Customs regulations allow up to two mobile smartphones and 100 grams of gold jewelry duty-free per passenger. Always keep your baggage claim tags attached to your boarding pass until you have retrieved your luggage in Dhaka.`,
    },
    {
      slug: 'umrah-packages-bangladesh-preparation-guide',
      title: 'Umrah from Bangladesh: Complete DIY & Package Preparation Manual',
      titleBn: 'বাংলাদেশ থেকে ওমরাহ পালন: সম্পূর্ণ প্রস্তুতি ও প্যাকেজ নির্দেশিকা',
      excerpt: 'Comprehensive step-by-step guide for performing Umrah from Bangladesh: Nusuk app registration, Haramain high-speed train booking, Clock Tower vs budget hotels, and packing essentials.',
      excerptBn: 'নুসুক অ্যাপ রেজিস্ট্রেশন, হারামাইন বুলেট ট্রেন বুকিং এবং মক্কা-মদিনার হোটেল নির্বাচন সংক্রান্ত ওমরাহ নির্দেশিকা।',
      author: 'Mufti Enamul Haque & Horizon Travel Editorial',
      readTime: '8 min read',
      category: 'Pilgrimage & Spiritual',
      coverImage: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=80',
      publishedAt: '2026-11-10T14:00:00.000Z',
      tags: JSON.stringify(['Umrah 2026', 'Makkah', 'Madinah', 'Haramain Train', 'Spiritual Journey', 'Saudi Visa']),
      contentBn: `### ওমরাহ পালনের মানসিক ও বাস্তবিক প্রস্তুতি

পবিত্র ওমরাহ পালন প্রত্যেক মুসলমানের জন্য অত্যন্ত বরকতময় এক আধ্যাত্মিক সফর। সৌদি আরবের নুসুক অ্যাপ ও ইলেকট্রনিক ভিসার মাধ্যমে এখন ওমরাহ পালন অনেক সহজ ও সুশৃঙ্খল হয়েছে।

জেদ্দা থেকে মক্কার হারামাইন হাই স্পিড ট্রেনের যাত্রা, ক্লক টাওয়ারের হোটেল নির্বাচন এবং বয়স্কদের জন্য প্রয়োজনীয় চিকিৎসা প্রস্তুতি জেনে নিন।`,
      content: `### Embarking on the Spiritual Journey of a Lifetime

Performing Umrah is a profoundly transformative spiritual pilgrimage for millions of Bangladeshi Muslims. In recent years, the Ministry of Hajj and Umrah of the Kingdom of Saudi Arabia has revolutionized the entire pilgrimage ecosystem through the **Nusuk platform**, simplified electronic visas, and modern high-speed transportation infrastructure.

Whether you choose a fully curated VIP group tour or decide to design a customized independent itinerary for your family, this comprehensive handbook provides practical, logistical, and spiritual guidance for Bangladeshi pilgrims.

---

### Choosing Between Curated Packages and Customized Itineraries

1. **Curated Full-Service Packages (Best for Families & Seniors):**
   * Includes round-trip flights (Dhaka to Jeddah / Madinah), ground transport in private air-conditioned GMC coaches, verified hotel accommodations near the Haram boundaries, group visa issuance, guided Ziyarat tours in historical sites (Ghar-e-Hira, Jabal al-Nour, Uhud battleground), and an experienced Muallim / religious scholar.
   * Eliminates the stress of airport transfers and on-the-spot hotel negotiation for elderly parents.
2. **Customized Independent Umrah (DIY):**
   * Perfect for seasoned travelers looking for schedule flexibility. You can book direct flights to Prince Mohammad bin Abdulaziz Airport in Madinah, spend 4 serene days near the Prophet’s Mosque, transfer by bullet train to Makkah, and depart from King Abdulaziz International Airport (JED) in Jeddah.

---

### The Haramain High-Speed Bullet Train: Jeddah to Makkah & Madinah

Forget the exhausting 6-hour bus journeys of the past. The state-of-the-art **Haramain High Speed Railway (HHR)** connects Jeddah Airport, Makkah, and Madinah at speeds of up to 300 km/h:

* **Jeddah Airport to Makkah:** Just 54 minutes! The train station is integrated directly inside King Abdulaziz International Airport Terminal 1.
* **Makkah to Madinah:** 2 hours and 20 minutes across the desert in air-conditioned comfort, with spacious prayer areas, luggage racks, and cafe service.
* **Booking Tip:** Train tickets open 30 days in advance on the HHR portal. Secure your seats early, especially for Friday prayer transfers.

---

### Where to Stay in Makkah & Madinah

* **Makkah Clock Royal Tower & Abraj Al Bait Complex:**
  Properties like **Fairmont Makkah Clock Royal Tower**, **Swissôtel Al Maqam**, and **Pullman ZamZam Makkah** open directly onto the Grand Mosque courtyard. Private elevators take you straight to Haram prayer rows, making them invaluable for travelers with elderly relatives or infants.
* **Ibrahim Al Khalil Street (Budget & Mid-Range):**
  Located 400 to 800 meters from King Abdulaziz Gate, hotels along Ibrahim Al Khalil Street provide comfortable 3-star and 4-star rooms at a fraction of Clock Tower rates.
* **Madinah Northern Markaziyah:**
  Hotels in the Northern Courtyard area (such as Anwar Al Madinah Mövenpick and Oberoi Madinah) are situated just steps from the female prayer entrance gates of Al-Masjid an-Nabawi.

---

### Step-by-Step Spiritual Checklist for Bangladeshi Pilgrims

1. **Ihram Preparation at Miqat:**
   If flying direct into Jeddah on Biman or Saudia, the flight crew will announce the **Yalamlam Miqat** approximately 30 minutes before arrival. Put on your Ihram garments at Dhaka Airport or before boarding, and make your Niyyah (intention) and Talbiyah when the Miqat announcement is made.
2. **Nusuk App Permits:**
   Download the official **Nusuk app** on your smartphone. You must reserve your official appointment slot for:
   * Umrah Tawaf in the Mataf courtyard.
   * Visiting the **Rawdah ash-Sharifah** (The Garden of Paradise) in the Prophet's Mosque in Madinah.
3. **Medical & Physical Fitness:**
   Tawaf and Sa'i require walking between 6 to 9 kilometers on hard marble surfaces. Pack comfortable walking sandals, blister bandages, hydration salts, and any essential prescription medicines with their accompanying doctor prescriptions.

---

### Currency, SIM Cards & Mobile Connectivity in Saudi Arabia

Upon clearing customs at Jeddah or Madinah airport, obtain a local Saudi prepaid travel SIM card (STC, Mobily, or Zain) using your passport and biometric fingerprint. High-speed 5G connectivity is essential for operating the Nusuk app, booking Uber or Careem rides, and staying in touch with family back home in Bangladesh via WhatsApp or IMO. For currency exchange, Bangladeshi Taka cannot be directly converted at favorable rates in Makkah money changers; carry international US Dollar bills or load a multi-currency prepaid travel card from Bangladeshi banks before departing Hazrat Shahjalal International Airport. ATMs affiliated with Al Rajhi Bank and SNB are widely available across all hotel towers surrounding the Haram courtyards.`,
    },
    {
      slug: 'thailand-tourist-visa-dhaka-application-guide',
      title: 'Thailand Tourist Visa from Dhaka: Step-by-Step Document Checklist & Approval Secrets',
      titleBn: 'ঢাকা থেকে থাইল্যান্ড ট্যুরিস্ট ভিসা: প্রয়োজনীয় কাগজপত্র ও আবেদনের নিয়ম',
      excerpt: 'Guaranteed success guide for applying for a Thailand tourist visa from Bangladesh: Royal Thai Embassy Dhaka financial criteria, company NOC formats, and common rejection pitfalls.',
      excerptBn: 'রয়্যাল থাই দূতাবাস ঢাকার ব্যাংক সলভেন্সি নিয়মাবলী, এনওসি ফরম্যাট ও ভিসা সফলতার পূর্ণাঙ্গ গাইড।',
      author: 'Tanvir Hossain & Visa Desk',
      readTime: '6 min read',
      category: 'Visa & Immigration',
      coverImage: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1200&q=80',
      publishedAt: '2026-11-12T10:15:00.000Z',
      tags: JSON.stringify(['Thailand Visa', 'Visa Guide', 'Bangkok Travel', 'VFS Global Dhaka', 'Embassy Tips']),
      contentBn: `### ঢাকা থেকে সহজে থাইল্যান্ডের ভিসা পাওয়ার উপায়

ব্যাংকক, পাতায়া কিংবা ফুকেট ভ্রমণের জন্য প্রতি বছর বহু পর্যটক ঢাকা থেকে থাই ভিসার জন্য আবেদন করেন। কাগজপত্র সঠিকভাবে প্রস্তুত করলে ভিসা রিজেকশন এড়ানো সম্ভব।

সর্বনিম্ন ব্যাংক ব্যালেন্স, ৬ মাসের স্টেটমেন্ট ভেরিফিকেশন এবং অফিস নো অবজেকশন সার্টিফিকেট (NOC)-এর সঠিক নিয়ম জেনে নিন।`,
      content: `### Unlocking Thailand: Bangkok, Phuket & Chiang Mai from Bangladesh

Thailand remains the most beloved international leisure destination for Bangladeshi travelers. Renowned for its vibrant night markets, ornate Buddhist temples, tropical islands, and world-class medical tourism facilities, the Kingdom of Thailand welcomes tens of thousands of visitors from Dhaka, Chattogram, and Sylhet every month.

However, strict adherence to Royal Thai Embassy Dhaka documentation standards is essential to guarantee seamless visa issuance without delays. Here is our official, verified step-by-step roadmap to obtaining your Thailand Single Entry Tourist Visa (TR).

---

### Official Visa Specifications & Processing Fees

* **Visa Category:** Tourist Visa (Category "TR" - 60 Days Single Entry).
* **Validity of Visa:** 3 Months from the date of issue.
* **Permitted Duration of Stay:** Up to 60 days upon arrival in Thailand (extendable for an additional 30 days at Thai Immigration bureaus in Bangkok or Phuket).
* **Official Visa Fee:** BDT 4,500.
* **Standard Embassy Processing Time:** 5 to 7 working days following biometrics submission at VFS Global / designated application centers.

---

### Comprehensive Document Checklist (Non-Negotiable Requirements)

1. **Original Passport:**
   * Must have at least 6 months validity from the scheduled travel date.
   * Must contain at least two completely blank facing visa pages.
   * All previous expired passports must be submitted alongside the current passport.
2. **Photographs:**
   * Two recent color photographs (3.5 cm x 4.5 cm) taken within the last 6 months.
   * Pure white background, matte paper finish, with 70–80% face coverage and ears clearly visible without heavy digital editing.
3. **Financial Solvency Proof (The Most Critical Element):**
   * **Bank Statement:** Original bank statement for the last 6 months, verified with official bank seal and authorized officer signature on every page.
   * **Minimum Balance Requirement:** Minimum closing balance of BDT 100,000 for individual applicants, or BDT 200,000 for families traveling together.
   * **Bank Solvency Certificate:** Issued on official bank letterhead stating the account opening date, account status, and average balances.
4. **Professional & Employment Verification:**
   * **For Salaried Employees:** Official Forwarding Letter / NOC (No Objection Certificate) printed on company letterhead mentioning employee designation, joining date, monthly salary, approved leave dates, and HR contact phone number. Submit 3 months pay slips and office ID card copy.
   * **For Business Owners:** Valid Trade License copy with official English translation and notary public seal, Certificate of Incorporation (for Ltd companies), and company Memorandum.
   * **For Students:** Student ID card copy and university / school leave permission letter.

---

### Flight & Accommodation Proof

* **Confirmed Round-Trip Flight Itinerary:** An authentic round-trip flight reservation (Dhaka to Bangkok Suvarnabhumi BKK or Don Mueang DMK and return) matching your leave dates.
* **Confirmed Hotel Reservation:** Valid hotel booking confirmation for Bangkok, Pattaya, or Phuket covering your entire travel duration.
* *Note:* Do not purchase non-refundable flight tickets prior to visa approval. Horizon Voyages provides verified flight hold reservations and hotel vouchers specifically formatted for embassy submissions.

---

### Top Reasons for Visa Refusal & How to Avoid Them

1. **Sudden Large Bank Deposits:**
   The embassy scrutinizes financial statements for irregular, unexplainable cash deposits right before application submission. Your bank statement should reflect steady, regular salary deposits or active business transactions over the full 6-month period.
2. **Discrepancies in Company NOC:**
   Embassies routinely place verification phone calls to employer landlines or HR numbers listed on your forwarding letter. Ensure your HR department is briefed and reachable.
3. **Mismatched Travel Dates:**
   Ensure your leave approval letter, flight reservation dates, and hotel booking vouchers align exactly without conflicting day gaps.

---

### Hassle-Free Visa Consultation with Horizon Voyages

Skip the confusion of form filling and document scrutiny. The **Horizon Voyages Visa Desk** in Gulshan-1, Dhaka handles end-to-end document auditing, English translations, notary assistance, flight & hotel reservations, and appointment scheduling with a proven 99% approval track record.`,
    },
  ];

  for (const post of blogPosts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: post,
      create: post,
    });
    const words = post.content.split(/\s+/).length;
    console.log(`✓ Blog article seeded: "${post.title}" (${words} words)`);
  }

  console.log('\nSeeding completed successfully!');
}

seedDataSourcesAndBlogs()
  .catch((e) => {
    console.error('Error seeding data sources and blogs:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
