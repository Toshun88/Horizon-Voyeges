import React from 'react';
import ContactClient from './ContactClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Customer Support & Dhaka Head Office | Horizon Voyages',
  description: 'Connect with Horizon Voyages traveler support. 24/7 hotline (+880 9612 004488), WhatsApp, email and office address at Crystal Palace, Gulshan, Dhaka.',
};

export default function ContactPage() {
  return <ContactClient />;
}
