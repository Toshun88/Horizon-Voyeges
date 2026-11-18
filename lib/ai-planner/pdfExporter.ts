import { TripPlan } from './schemas';

export function generatePrintableItineraryHtml(plan: TripPlan, language: 'en' | 'bn' = 'en'): string {
  const isBn = language === 'bn';

  const daysHtml = plan.days
    .map(
      (day) => `
      <div class="day-card" style="margin-bottom: 24px; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px; page-break-inside: avoid;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #0B2545; padding-bottom: 8px; margin-bottom: 12px;">
          <h3 style="margin: 0; color: #0B2545; font-size: 18px;">
            ${isBn ? `দিন ${day.dayNumber}` : `Day ${day.dayNumber}`}: ${day.theme}
          </h3>
          <span style="color: #64748B; font-size: 13px; font-weight: 600;">
            ${day.date || ''} &bull; ${isBn ? 'দৈনিক বাজেট' : 'Budget'}: ৳${day.dayBudgetBDT.toLocaleString()}
          </span>
        </div>
        <p style="color: #334155; font-size: 14px; margin-top: 0; margin-bottom: 14px;">${day.summary}</p>
        
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${day.activities
            .map(
              (act) => `
            <div style="background: #F8FAFC; border-left: 4px solid #134074; padding: 10px 14px; border-radius: 4px;">
              <div style="display: flex; justify-content: space-between; font-weight: bold; color: #0F172A; font-size: 14px;">
                <span>[${act.timeSlot.toUpperCase()}] ${act.title}</span>
                <span style="color: #0284C7; font-size: 13px;">৳${act.approxCostBDT.toLocaleString()}</span>
              </div>
              <p style="margin: 4px 0 0; color: #475569; font-size: 13px;">${act.description}</p>
              <div style="margin-top: 4px; font-size: 12px; color: #64748B;">📍 ${act.location} &bull; ⏱️ ${act.durationMinutes} mins</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <title>${plan.title} - Horizon Voyages Official Itinerary</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      margin: 0;
      padding: 32px;
      line-height: 1.5;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
      .page-break { page-break-before: always; }
    }
    .header-banner {
      border-bottom: 3px solid #F5A623;
      padding-bottom: 20px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .budget-table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
    }
    .budget-table th, .budget-table td {
      border: 1px solid #CBD5E1;
      padding: 8px 12px;
      text-align: left;
      font-size: 13px;
    }
    .budget-table th {
      background: #F1F5F9;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; text-align: right;">
    <button onclick="window.print()" style="background: #0B2545; color: white; padding: 10px 20px; border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">
      🖨️ ${isBn ? 'ইটিনেরারি প্রিন্ট বা পিডিএফ সেভ করুন' : 'Print / Save as PDF'}
    </button>
  </div>

  <div class="header-banner">
    <div>
      <h1 style="color: #0B2545; margin: 0 0 6px 0; font-size: 24px;">HORIZON VOYAGES</h1>
      <p style="margin: 0; color: #64748B; font-size: 13px;">Bangladesh Govt. Approved OTA &bull; AI Grounded Travel Itinerary</p>
    </div>
    <div style="text-align: right;">
      <h2 style="margin: 0; color: #134074; font-size: 18px;">${plan.title}</h2>
      <p style="margin: 4px 0 0; color: #64748B; font-size: 13px;">${plan.destinationSummary}</p>
    </div>
  </div>

  <div style="background: #FEF3C7; border: 1px solid #FCD34D; padding: 12px 16px; border-radius: 8px; margin-bottom: 24px; font-size: 12px; color: #92400E;">
    <strong>ℹ️ ${isBn ? 'সতর্কতা' : 'Notice'}:</strong> ${plan.honestDisclaimer}
  </div>

  <h2 style="color: #0B2545; border-bottom: 1px solid #CBD5E1; padding-bottom: 6px; font-size: 18px;">
    ${isBn ? 'বাজেট সারাংশ' : 'Budget Breakdown'}
  </h2>
  <table class="budget-table">
    <thead>
      <tr>
        <th>${isBn ? 'খাত' : 'Category'}</th>
        <th>${isBn ? 'আনুমানিক পরিমাণ (BDT)' : 'Estimated Amount (BDT)'}</th>
        <th>${isBn ? 'আনুমানিক পরিমাণ (USD)' : 'Estimated (USD)'}</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Transport (Flight / Bus / Train)</td><td>৳${plan.budget.transportBDT.toLocaleString()}</td><td>$${(plan.budget.transportBDT / plan.budget.exchangeRateBDTPerUSD).toFixed(1)}</td></tr>
      <tr><td>Accommodation</td><td>৳${plan.budget.accommodationBDT.toLocaleString()}</td><td>$${(plan.budget.accommodationBDT / plan.budget.exchangeRateBDTPerUSD).toFixed(1)}</td></tr>
      <tr><td>Activities & Sightseeing</td><td>৳${plan.budget.activitiesBDT.toLocaleString()}</td><td>$${(plan.budget.activitiesBDT / plan.budget.exchangeRateBDTPerUSD).toFixed(1)}</td></tr>
      <tr><td>Meals & Food</td><td>৳${plan.budget.mealsBDT.toLocaleString()}</td><td>$${(plan.budget.mealsBDT / plan.budget.exchangeRateBDTPerUSD).toFixed(1)}</td></tr>
      <tr><td>Contingency & Fees (5%)</td><td>৳${plan.budget.contingencyAndFeesBDT.toLocaleString()}</td><td>$${(plan.budget.contingencyAndFeesBDT / plan.budget.exchangeRateBDTPerUSD).toFixed(1)}</td></tr>
      <tr style="font-weight: bold; background: #F8FAFC;">
        <td>TOTAL (${plan.travelers.adults} Adults)</td>
        <td style="color: #0B2545;">৳${plan.budget.totalBDT.toLocaleString()}</td>
        <td style="color: #0B2545;">$${plan.budget.totalUSD}</td>
      </tr>
      <tr style="font-weight: 600;">
        <td>Per Person Cost</td>
        <td style="color: #0284C7;">৳${plan.budget.perPersonBDT.toLocaleString()}</td>
        <td style="color: #0284C7;">$${plan.budget.perPersonUSD}</td>
      </tr>
    </tbody>
  </table>

  <h2 style="color: #0B2545; border-bottom: 1px solid #CBD5E1; padding-bottom: 6px; font-size: 18px; margin-top: 30px;">
    ${isBn ? 'দৈনিক ভ্রমণ সূচি' : 'Day-by-Day Itinerary'}
  </h2>
  ${daysHtml}

  <div class="page-break"></div>

  <h2 style="color: #0B2545; border-bottom: 1px solid #CBD5E1; padding-bottom: 6px; font-size: 18px; margin-top: 30px;">
    ${isBn ? 'প্রয়োজনীয় ভ্রমণ তথ্য' : 'Verified Destination & Practical Information'}
  </h2>
  <div style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 16px; border-radius: 8px; font-size: 13px; line-height: 1.6;">
    <p><strong>🌤️ ${isBn ? 'আবহাওয়া' : 'Weather & Best Season'}:</strong> ${plan.practicalInfo.weatherSummary} (Best: ${plan.practicalInfo.bestTimeToVisit})</p>
    <p><strong>🚗 ${isBn ? 'স্থানীয় যাতায়াত' : 'Local Transport'}:</strong> ${plan.practicalInfo.localTransportTips}</p>
    <p><strong>🛡️ ${isBn ? 'নিরাপত্তা' : 'Safety'}:</strong> ${plan.practicalInfo.safetyNotes}</p>
    <p><strong>🛂 ${isBn ? 'ভিসা ও নথিপত্র' : 'Visa & Documents'}:</strong> ${plan.practicalInfo.visaAndDocuments.visaType}. ${plan.practicalInfo.visaAndDocuments.officialDisclaimer}</p>
    <p><strong>💳 ${isBn ? 'মুদ্রা ও কার্ড' : 'Currency & Plugs'}:</strong> ${plan.practicalInfo.currencyAndPlug.localCurrency} &bull; ${plan.practicalInfo.currencyAndPlug.cardAcceptance}</p>
    <p style="margin-top: 12px; font-size: 11px; color: #64748B;">
      Sources: ${plan.practicalInfo.officialSourceCitation} &bull; Generated by Horizon Voyages AI Planner (Version ${plan.versionNumber}).
    </p>
  </div>
</body>
</html>`;
}
