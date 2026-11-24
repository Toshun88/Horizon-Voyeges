'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Star,
  Check,
  ShieldCheck,
  Coffee,
  Wifi,
  Waves,
  Utensils,
  Car,
  Clock,
  Heart,
  ChevronRight,
  Sparkles,
  Users,
  Lock,
} from 'lucide-react';
import type { HotelResult, HotelRoomResult } from '@/services/interfaces';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { useBookingStore } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';

export function HotelDetailClient({
  hotel,
}: {
  hotel: HotelResult & { rooms: HotelRoomResult[] };
}) {
  const router = useRouter();
  const { t, currency, locale } = useTranslation();
  const { setBookingItem, setDates } = useBookingStore();
  const { toggleWishlist, isInWishlist, isAuthenticated } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingRoom, setPendingRoom] = useState<HotelRoomResult | null>(null);

  const [activeImage, setActiveImage] = useState(hotel.mainImage);
  const [selectedRoom, setSelectedRoom] = useState<HotelRoomResult>(
    hotel.rooms[0] || ({} as HotelRoomResult)
  );

  const [checkIn, setCheckIn] = useState(() => getTodayDateString(0));
  const [checkOut, setCheckOut] = useState(() => getTodayDateString(2));
  const [roomsCount, setRoomsCount] = useState(1);
  const [guestsCount, setGuestsCount] = useState(2);

  const isFav = isInWishlist(hotel.slug);

  // Calculate nights
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const nights = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)));

  const totalRoomPrice = selectedRoom ? selectedRoom.pricePerNight * nights * roomsCount : hotel.startingPrice * nights;

  const handleBookRoom = async (room: HotelRoomResult) => {
    setSelectedRoom(room);
    setDates(checkIn, checkOut);

    if (!isAuthenticated) {
      setPendingRoom(room);
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'HOTEL',
            productTitle: `${hotel.name} - ${room.name}`,
            itemId: hotel.id,
            itemPayload: {
              hotel,
              room,
              checkIn,
              checkOut,
              nights,
              roomsCount,
              guestsCount,
              totalPrice: room.pricePerNight * nights * roomsCount,
            },
            priceShownBDT: room.pricePerNight * nights * roomsCount,
            returnUrl: '/booking',
          }),
        });
      } catch (e) {
        console.error('Failed to create hotel booking intent:', e);
      }
      setAuthModalOpen(true);
      return;
    }

    setBookingItem('HOTEL', {
      hotel,
      room,
      checkIn,
      checkOut,
      nights,
      roomsCount,
      guestsCount,
      totalPrice: room.pricePerNight * nights * roomsCount,
    });
    router.push('/booking');
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Breadcrumb Header */}
      <div className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          <span className="hover:text-brand-navy cursor-pointer" onClick={() => router.push('/')}>
            Home
          </span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="hover:text-brand-navy cursor-pointer" onClick={() => router.push('/hotels')}>
            Hotels in {hotel.city}
          </span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-bold text-slate-800 truncate">{hotel.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Title, Stars & Address */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hotel.starRating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-xs font-bold text-slate-500">
                {hotel.starRating}-Star Luxury Hotel
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {hotel.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4 text-brand-orange shrink-0" />
              <span>{hotel.address}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleWishlist(hotel.slug)}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm flex items-center gap-2 text-xs font-bold transition-colors"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span>{isFav ? 'Saved' : 'Save'}</span>
            </button>

            <div className="bg-brand-navy text-white px-4 py-2 rounded-xl text-right">
              <div className="flex items-center gap-1 justify-end">
                <Star className="w-4 h-4 fill-brand-orange text-brand-orange" />
                <span className="font-extrabold text-base">{hotel.guestRating.toFixed(1)}</span>
                <span className="text-xs text-slate-300">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-300 block">{hotel.reviewCount} verified reviews</span>
            </div>
          </div>
        </div>

        {/* Multi-Image Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl overflow-hidden mb-8 shadow-card">
          <div className="md:col-span-3 h-80 sm:h-96 md:h-[420px] bg-slate-100 overflow-hidden relative">
            <Image
              src={activeImage}
              alt={hotel.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 75vw"
              className="object-cover transition-all duration-300"
            />
          </div>

          <div className="grid grid-cols-3 md:grid-cols-1 gap-2">
            {hotel.images.slice(0, 4).map((img, i) => (
              <div
                key={i}
                onClick={() => setActiveImage(img)}
                className={`cursor-pointer h-24 md:h-[98px] rounded-xl overflow-hidden border-2 transition-all relative ${
                  activeImage === img ? 'border-brand-orange shadow-md' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={img}
                  alt={`${hotel.name} preview ${i}`}
                  fill
                  sizes="(max-width: 768px) 33vw, 25vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Content & Sticky Sidebar Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Info */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview & Description */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">About this property</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {hotel.description}
              </p>

              {/* Amenities List */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                  Property Amenities & Highlights
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {hotel.amenities.map((am, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <Sparkles className="w-3.5 h-3.5 text-brand-teal shrink-0" />
                      <span>{am}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Room Types Available */}
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-brand-navy">
                Available Room Types ({hotel.rooms.length})
              </h2>

              {hotel.rooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-brand-orange transition-all flex flex-col md:flex-row gap-5"
                >
                  <div className="w-full md:w-56 h-40 rounded-xl overflow-hidden bg-slate-100 shrink-0 relative">
                    <Image
                      src={room.images[0] || hotel.mainImage}
                      alt={room.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 224px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 text-lg">{room.name}</h3>
                        <span className="text-xs text-slate-500 font-medium">{room.bedType}</span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-slate-500 mt-1.5">
                        <span>Max {room.maxOccupancy} Guests</span>
                        <span>&bull;</span>
                        <span>{room.sizeSqFt} sq ft</span>
                      </div>

                      <p className="text-xs text-slate-600 mt-2">{room.description}</p>

                      <div className="flex flex-wrap gap-2 mt-3">
                        {room.breakfastIncluded && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                            <Check className="w-3.5 h-3.5" />
                            <span>Complimentary Breakfast Included</span>
                          </span>
                        )}
                        {room.freeCancellation && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                            <Check className="w-3.5 h-3.5" />
                            <span>Free Cancellation up to 24h</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-400 line-through mr-1.5">
                          {formatPrice(room.originalPrice, currency, locale)}
                        </span>
                        <span className="text-xl font-extrabold text-brand-navy">
                          {formatPrice(room.pricePerNight, currency, locale)}
                        </span>
                        <span className="text-xs text-slate-500"> / night</span>
                      </div>

                      <button
                        onClick={() => handleBookRoom(room)}
                        className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md active:scale-95"
                      >
                        Reserve Room
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Hotel Policies */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">Hotel Policies & Check-in Info</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="font-bold block text-slate-900 mb-1">Check-in / Check-out</span>
                  <p>Check-in from 14:00 &bull; Check-out until 12:00 PM</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="font-bold block text-slate-900 mb-1">Valid Identification</span>
                  <p>National ID card (NID) or Passport required at reception.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Booking Summary Widget */}
          <div className="lg:col-span-4 sticky top-24 space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-float space-y-5">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase">Selected Room</span>
                <h3 className="font-bold text-brand-navy text-base mt-0.5">
                  {selectedRoom.name || hotel.rooms[0]?.name}
                </h3>
              </div>

              {/* Date Inputs */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold">Check-in</span>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full bg-transparent font-bold text-slate-900 mt-1 focus:outline-none"
                  />
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="block text-slate-500 text-[10px] uppercase font-bold">Check-out</span>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full bg-transparent font-bold text-slate-900 mt-1 focus:outline-none"
                  />
                </div>
              </div>

              {/* Guests Count */}
              <div className="flex justify-between items-center text-xs border-y border-slate-100 py-3">
                <span className="text-slate-600">{nights} Night(s) Stay</span>
                <span className="font-bold text-slate-900">
                  {guestsCount} Guests &bull; {roomsCount} Room
                </span>
              </div>

              {/* Price Calculation */}
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Room Rate:</span>
                  <span>{formatPrice(selectedRoom.pricePerNight || hotel.startingPrice, currency, locale)} &times; {nights} night(s)</span>
                </div>
                <div className="flex justify-between font-bold text-brand-navy text-base pt-2 border-t border-slate-100">
                  <span>Total Amount:</span>
                  <span className="text-xl text-brand-orange">
                    {formatPrice(totalRoomPrice, currency, locale)}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 block text-right">
                  Includes all hotel luxury taxes & VAT
                </span>
              </div>

              <button
                onClick={() => handleBookRoom(selectedRoom || hotel.rooms[0])}
                className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-lg shadow-amber-500/25 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span>Instant Reserve</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <span>100% Guaranteed Booking &bull; Pay with bKash</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Floating Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(0,0,0,0.1)] flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 block">Total for {nights} night(s)</span>
          <span className="text-lg font-extrabold text-brand-navy">
            {formatPrice(totalRoomPrice, currency, locale)}
          </span>
        </div>
        <button
          onClick={() => handleBookRoom(selectedRoom || hotel.rooms[0])}
          className="px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-md active:scale-95 flex items-center gap-1.5"
        >
          <span>Reserve Now</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          const roomToBook = pendingRoom || selectedRoom || hotel.rooms[0];
          setBookingItem('HOTEL', {
            hotel,
            room: roomToBook,
            checkIn,
            checkOut,
            nights,
            roomsCount,
            guestsCount,
            totalPrice: roomToBook.pricePerNight * nights * roomsCount,
          });
          router.push('/booking');
        }}
      />
    </div>
  );
}

export default HotelDetailClient;
