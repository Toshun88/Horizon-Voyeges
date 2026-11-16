import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, details, type = 'GENERAL', destination, travelDate, guests } = body;

    if (!name || !email || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name, email and phone number are required' },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        name,
        email,
        phone,
        details: details || 'General enquiry from website',
        type,
        destination: destination || null,
        travelDate: travelDate || null,
        guests: guests ? parseInt(guests, 10) : null,
        status: 'NEW',
      },
    });

    console.log(`[Enquiry] New ${type} lead received from ${name} (${phone})`);

    return NextResponse.json({
      success: true,
      message: 'Your enquiry has been received. Our team will contact you within 2 hours.',
      enquiryId: enquiry.id,
    });
  } catch (error: any) {
    console.error('Enquiry error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
