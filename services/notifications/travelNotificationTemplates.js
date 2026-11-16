/**
 * Bilingual travel notification templates for Horizon Voyages
 * Supports English ('en') and Bengali ('bn') for all transactional events
 */
function toBengaliDigits(num) {
  if (num === undefined || num === null) return '';
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num.toString().replace(/\d/g, (d) => digits[parseInt(d, 10)]);
}

function renderTravelTemplate(event, ctx) {
  const isBn = ctx.locale === 'bn';
  const name = ctx.customerName || (isBn ? 'সম্মানিত যাত্রী' : 'Valued Traveler');
  const ref = ctx.bookingReference;
  const title = ctx.productTitle || (isBn ? 'আপনার ভ্রমণ সেবা' : 'Your Travel Service');
  const pnr = ctx.ticketNumber ? ` (PNR/Ticket: ${ctx.ticketNumber})` : '';

  switch (event) {
    case 'BOOKING_CONFIRMATION':
      return isBn
        ? {
            subject: `বুকিং নিশ্চিত হয়েছে — রেফারেন্স: ${ref}`,
            smsBody: `হরাইজন ভয়েজেস: আপনার ${title} বুকিং সফল হয়েছে। রেফারেন্স: ${ref}। বিস্তারিত দেখতে ভিজিট করুন: ${ctx.actionUrl || 'https://horizonvoyages.com/manage-booking'}`,
            emailHtml: `<h2>বুকিং নিশ্চিতকরণ</h2><p>প্রিয় ${name}, আপনার বুকিং সফলভাবে গৃহীত হয়েছে।</p><p><b>বুকিং রেফারেন্স:</b> ${ref}</p><p><b>সেবা:</b> ${title}</p>`,
          }
        : {
            subject: `Booking Confirmed — Ref: ${ref}`,
            smsBody: `Horizon Voyages: Your booking for ${title} is confirmed. Ref: ${ref}. Manage at: ${ctx.actionUrl || 'https://horizonvoyages.com/manage-booking'}`,
            emailHtml: `<h2>Booking Confirmation</h2><p>Dear ${name}, your booking has been successfully confirmed.</p><p><b>Booking Reference:</b> ${ref}</p><p><b>Service:</b> ${title}</p>`,
          };

    case 'PAYMENT_RECEIVED':
      return isBn
        ? {
            subject: `পেমেন্ট গ্রহণ করা হয়েছে — ৳${ctx.amountBDT?.toLocaleString('bn-BD')} (রেফারেন্স: ${ref})`,
            smsBody: `হরাইজন ভয়েজেস: বুকিং ${ref}-এর জন্য ৳${ctx.amountBDT?.toLocaleString('bn-BD')} পেমেন্ট সফলভাবে সম্পন্ন হয়েছে। ধন্যবাদ।`,
            emailHtml: `<h2>পেমেন্ট রসিদ</h2><p>প্রিয় ${name}, ৳${ctx.amountBDT?.toLocaleString('bn-BD')} পেমেন্ট সফলভাবে জমা হয়েছে।</p>`,
          }
        : {
            subject: `Payment Received — BDT ${ctx.amountBDT?.toLocaleString()} (Ref: ${ref})`,
            smsBody: `Horizon Voyages: Payment of BDT ${ctx.amountBDT?.toLocaleString()} for booking ${ref} was successful. Thank you.`,
            emailHtml: `<h2>Payment Receipt</h2><p>Dear ${name}, payment of BDT ${ctx.amountBDT?.toLocaleString()} was received successfully.</p>`,
          };

    case 'TICKET_ISSUED':
      return isBn
        ? {
            subject: `আপনার ই-টিকিট প্রস্তুত — ${ref}${pnr}`,
            smsBody: `হরাইজন ভয়েজেস: আপনার ভ্রমণ টিকিট ইস্যু করা হয়েছে${pnr}। বুকিং: ${ref}। ডাউনলোড করুন: ${ctx.actionUrl || `https://horizonvoyages.com/manage-booking?pnr=${ref}`}`,
            emailHtml: `<h2>ই-টিকিট ও ভাউচার</h2><p>প্রিয় ${name}, আপনার অফিসিয়াল ভ্রমণ নথি প্রস্তুত।</p><p><b>টিকিট/PNR:</b> ${ctx.ticketNumber || ref}</p>`,
          }
        : {
            subject: `Your E-Ticket is Ready — ${ref}${pnr}`,
            smsBody: `Horizon Voyages: Your travel ticket has been issued${pnr}. Ref: ${ref}. Download at: ${ctx.actionUrl || `https://horizonvoyages.com/manage-booking?pnr=${ref}`}`,
            emailHtml: `<h2>E-Ticket & Travel Voucher</h2><p>Dear ${name}, your official travel document is ready.</p><p><b>Ticket/PNR:</b> ${ctx.ticketNumber || ref}</p>`,
          };

    case 'ASSISTED_TRAIN_STATUS':
      return isBn
        ? {
            subject: `বাংলাদেশ রেলওয়ে টিকিট আপডেট — ${ref}`,
            smsBody: `হরাইজন ভয়েজেস: আপনার রেলওয়ে অনুরোধ (${ref}) স্ট্যাটাস: ${ctx.assistedStatus === 'PNR_ASSIGNED' ? `অফিসিয়াল টিকিট কনফার্ম হয়েছে (PNR: ${ctx.ticketNumber})` : 'কাউন্টারে প্রক্রিয়াজাত হচ্ছে'}।`,
            emailHtml: `<h2>রেলওয়ে অ্যাসিস্টেড টিকিট আপডেট</h2><p>প্রিয় ${name}, আপনার রেলওয়ে টিকিটের স্ট্যাটাস: ${ctx.assistedStatus}</p>`,
          }
        : {
            subject: `Bangladesh Railway Ticket Update — ${ref}`,
            smsBody: `Horizon Voyages: Train booking request (${ref}) status: ${ctx.assistedStatus === 'PNR_ASSIGNED' ? `Confirmed with official BR PNR: ${ctx.ticketNumber}` : 'In progress at BR counter'}.`,
            emailHtml: `<h2>Railway Assisted Booking Update</h2><p>Dear ${name}, railway booking status: ${ctx.assistedStatus}</p>`,
          };

    case 'PAYMENT_FAILED':
      return isBn
        ? {
            subject: `পেমেন্ট সম্পন্ন হয়নি — রেফারেন্স: ${ref}`,
            smsBody: `হরাইজন ভয়েজেস: বুকিং ${ref}-এর পেমেন্ট ব্যর্থ হয়েছে। পুনরায় চেষ্টা করুন: ${ctx.actionUrl || 'https://horizonvoyages.com/booking'}`,
            emailHtml: `<h2>পেমেন্ট ব্যর্থ হয়েছে</h2><p>প্রিয় ${name}, পেমেন্ট সম্পন্ন করা সম্ভব হয়নি। কোনো টাকা কেটে থাকলে স্বয়ংক্রিয়ভাবে রিফান্ড হবে।</p>`,
          }
        : {
            subject: `Payment Incomplete — Ref: ${ref}`,
            smsBody: `Horizon Voyages: Payment failed for booking ${ref}. Please retry at: ${ctx.actionUrl || 'https://horizonvoyages.com/booking'}`,
            emailHtml: `<h2>Payment Incomplete</h2><p>Dear ${name}, the payment attempt was not completed.</p>`,
          };

    case 'REFUND_INITIATED':
      return isBn
        ? {
            subject: `রিফান্ড প্রক্রিয়াধীন — ৳${ctx.refundAmountBDT?.toLocaleString('bn-BD')} (বুকিং: ${ref})`,
            smsBody: `হরাইজন ভয়েজেস: বুকিং ${ref}-এর জন্য ৳${ctx.refundAmountBDT?.toLocaleString('bn-BD')} রিফান্ড প্রক্রিয়া শুরু হয়েছে। ৩-৫ কার্যদিবসে মূল মাধ্যমে জমা হবে।`,
            emailHtml: `<h2>রিফান্ড প্রক্রিয়াকরণ শুরু</h2><p>প্রিয় ${name}, ৳${ctx.refundAmountBDT?.toLocaleString('bn-BD')} রিফান্ড অনুমোদিত হয়েছে।</p>`,
          }
        : {
            subject: `Refund Initiated — BDT ${ctx.refundAmountBDT?.toLocaleString()} (Ref: ${ref})`,
            smsBody: `Horizon Voyages: Refund of BDT ${ctx.refundAmountBDT?.toLocaleString()} initiated for ${ref}. Funds will return to original payment method in 3-5 days.`,
            emailHtml: `<h2>Refund Initiated</h2><p>Dear ${name}, refund of BDT ${ctx.refundAmountBDT?.toLocaleString()} has been initiated.</p>`,
          };

    case 'REFUND_COMPLETED':
      return isBn
        ? {
            subject: `রিফান্ড সম্পন্ন হয়েছে — ৳${ctx.refundAmountBDT?.toLocaleString('bn-BD')}`,
            smsBody: `হরাইজন ভয়েজেস: বুকিং ${ref}-এর রিফান্ড সফলভাবে ক্রেডিট করা হয়েছে। আপনার অ্যাকাউন্ট বা ওয়ালেট ব্যালেন্স চেক করুন।`,
            emailHtml: `<h2>রিফান্ড সম্পন্ন</h2><p>প্রিয় ${name}, আপনার রিফান্ড সফলভাবে সম্পন্ন হয়েছে।</p>`,
          }
        : {
            subject: `Refund Completed — BDT ${ctx.refundAmountBDT?.toLocaleString()}`,
            smsBody: `Horizon Voyages: Refund for ${ref} is completed. Please verify with your issuing bank or wallet.`,
            emailHtml: `<h2>Refund Completed</h2><p>Dear ${name}, refund has been successfully disbursed.</p>`,
          };

    case 'DEPARTURE_REMINDER':
      return isBn
        ? {
            subject: `ভ্রমণ স্মরণিকা: আজ আপনার যাত্রা — ${title}`,
            smsBody: `হরাইজন ভয়েজেস: স্মরণ করিয়ে দেওয়া যাচ্ছে, ${title} আজ ${ctx.departureTime || 'নির্ধারিত সময়ে'} ${ctx.departureStation || 'টার্মিনাল'} থেকে ছাড়বে। টিকিট সাথে রাখুন।`,
            emailHtml: `<h2>ভ্রমণ স্মরণিকা</h2><p>প্রিয় ${name}, আপনার যাত্রা আজ। যাত্রা শুরুর কমপক্ষে ৩০ মিনিট পূর্বে স্টেশনে পৌঁছান।</p>`,
          }
        : {
            subject: `Trip Reminder: Departure Today — ${title}`,
            smsBody: `Horizon Voyages Reminder: Your journey on ${title} departs today at ${ctx.departureTime || 'scheduled time'} from ${ctx.departureStation || 'station'}. Please carry your ticket.`,
            emailHtml: `<h2>Upcoming Departure Reminder</h2><p>Dear ${name}, your trip departs today. Please arrive at least 30 minutes early.</p>`,
          };

    case 'TRIP_DELAY':
      return isBn
        ? {
            subject: `যাত্রার সময় পরিবর্তন / বিলম্ব বিজ্ঞপ্তি — ${title}`,
            smsBody: `হরাইজন ভয়েজেস নোটিশ: প্রতিকূল আবহাওয়া বা ট্রাফিক কারণে ${title} প্রায় ${toBengaliDigits(ctx.delayMinutes || 30)} মিনিট দেরিতে ছাড়বে। নতুন সম্ভাব্য সময়: ${ctx.newDepartureTime || 'অপেক্ষমান'}।`,
            emailHtml: `<h2>বিলম্ব বিজ্ঞপ্তি</h2><p>প্রিয় ${name}, অনিচ্ছাকৃত বিলম্বের জন্য আমরা আন্তরিকভাবে দুঃখিত। নতুন সময়: ${ctx.newDepartureTime}।</p>`,
          }
        : {
            subject: `Schedule Update / Delay Notice — ${title}`,
            smsBody: `Horizon Voyages Notice: Due to operations/weather, ${title} is delayed by approx ${ctx.delayMinutes || 30} mins. Expected departure: ${ctx.newDepartureTime || 'Pending'}.`,
            emailHtml: `<h2>Schedule Delay Notice</h2><p>Dear ${name}, we apologize for the operational delay. Expected departure: ${ctx.newDepartureTime} minutes.</p>`,
          };

    case 'TRIP_CANCELLATION':
      return isBn
        ? {
            subject: `জরুরি: ট্রিপ বাতিলকরণ ও ১০০% রিফান্ড নোটিশ — ${title}`,
            smsBody: `হরাইজন ভয়েজেস জরুরি নোটিশ: ${ctx.cancellationReason || 'অনিবার্য কারণে'} ${title} বাতিল করা হয়েছে। আপনার ১০০% রিফান্ড কোনো কর্তন ছাড়া অবিলম্বে প্রদান করা হবে। সহায়তা: 16753।`,
            emailHtml: `<h2>ট্রিপ বাতিলকরণ ও পূর্ণাঙ্গ রিফান্ড</h2><p>প্রিয় ${name}, পরিষেবাটি বাতিল হওয়ায় আপনার সম্পূর্ণ পরিশোধিত টাকা স্বয়ংক্রিয়ভাবে রিফান্ড করা হচ্ছে।</p>`,
          }
        : {
            subject: `Urgent: Service Cancellation & 100% Waiver Refund — ${title}`,
            smsBody: `Horizon Voyages Urgent: Due to ${ctx.cancellationReason || 'unforeseen conditions'}, ${title} is cancelled. A 100% full waiver refund is being processed without deductions. Support: 16753.`,
            emailHtml: `<h2>Trip Cancellation Notice & Full Refund</h2><p>Dear ${name}, this departure has been cancelled. Your 100% payment is being refunded automatically without deduction.</p>`,
          };

    case 'TERMINAL_PLATFORM_CHANGE':
      return isBn
        ? {
            subject: `টার্মিনাল / প্ল্যাটফর্ম পরিবর্তন বিজ্ঞপ্তি — ${title}`,
            smsBody: `হরাইজন ভয়েজেস নোটিশ: ${title} এখন ${ctx.newPlatformOrTerminal || 'নতুন প্ল্যাটফর্ম'} থেকে ছাড়বে। অনুগ্রহ করে টার্মিনাল ডিসপ্লে চেক করুন।`,
            emailHtml: `<h2>টার্মিনাল / প্ল্যাটফর্ম পরিবর্তন</h2><p>প্রিয় ${name}, বোর্ডিং গেট/প্ল্যাটফর্ম পরিবর্তিত হয়ে: ${ctx.newPlatformOrTerminal} নির্ধারিত হয়েছে।</p>`,
          }
        : {
            subject: `Terminal / Platform Change Alert — ${title}`,
            smsBody: `Horizon Voyages Alert: ${title} will now board at ${ctx.newPlatformOrTerminal || 'new platform'}. Please check station monitors.`,
            emailHtml: `<h2>Platform / Terminal Update</h2><p>Dear ${name}, your boarding point is updated to: ${ctx.newPlatformOrTerminal}.</p>`,
          };

    default:
      return {
        subject: `Horizon Voyages Notification — ${ref}`,
        smsBody: `Horizon Voyages update for booking ${ref}.`,
        emailHtml: `<p>Horizon Voyages update for booking ${ref}.</p>`,
      };
  }
}

module.exports = {
  renderTravelTemplate,
};
