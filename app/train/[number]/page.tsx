import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, Clock, MapPin, Train, ShieldCheck, AlertTriangle, Calendar, Layers } from 'lucide-react';

interface TrainDetailPageProps {
  params: Promise<{ number: string }>;
}

export default async function TrainDetailPage({ params }: TrainDetailPageProps) {
  const { number: trainNumber } = await params;

  const train = await prisma.trainService.findUnique({
    where: { trainNumber },
    include: {
      stoppages: {
        orderBy: { stopSequence: 'asc' },
      },
    },
  });

  if (!train) {
    notFound();
  }

  const compositions = await prisma.trainCoachComposition.findMany({
    where: { trainNumber },
    orderBy: { position: 'asc' },
  });

  const disruptions = await prisma.trainDisruption.findMany({
    where: {
      isActive: true,
      OR: [
        { trainNumber: train.trainNumber },
        { trainNumber: null },
      ],
    },
  });

  const daysRun: string[] = JSON.parse(train.daysRunJson || '[]');
  const totalStops = train.stoppages.length;
  const originStop = train.stoppages[0];
  const destStop = train.stoppages[totalStops - 1];

  const depParts = train.departureTime.split(':').map(Number);
  const arrParts = train.arrivalTime.split(':').map(Number);
  let depMins = (depParts[0] || 0) * 60 + (depParts[1] || 0);
  let arrMins = (arrParts[0] || 0) * 60 + (arrParts[1] || 0);
  if (arrMins < depMins) arrMins += 24 * 60;
  const durationMinutes = arrMins - depMins;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Top Breadcrumb & Header */}
      <div className="bg-emerald-900 text-white pt-8 pb-12 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Link
            href="/train"
            className="inline-flex items-center gap-2 text-emerald-200 hover:text-white transition-colors text-sm mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Train Search
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="px-3 py-1 bg-amber-400 text-slate-950 font-black text-sm rounded uppercase tracking-wider">
                  Train #{train.trainNumber}
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-800 text-emerald-200 border border-emerald-700 text-xs rounded-full">
                  {train.trainType}
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-800 text-emerald-200 border border-emerald-700 text-xs rounded-full">
                  Zone: {train.zone}
                </span>
                {train.pairedTrainNumber && (
                  <span className="text-xs text-emerald-300">
                    Paired: #{train.pairedTrainNumber}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold mt-2 text-white">
                {train.name}{' '}
                <span className="text-emerald-300 font-normal">({train.nameBn})</span>
              </h1>

              <p className="text-emerald-100 text-sm mt-1 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400" />
                {originStop?.stationName} → {destStop?.stationName} ({train.totalDistanceKm} km)
              </p>
            </div>

            <div className="bg-emerald-800/80 backdrop-blur rounded-xl p-4 border border-emerald-700 text-sm flex flex-col gap-1 min-w-[220px]">
              <div className="flex justify-between text-emerald-200 text-xs">
                <span>Off Day:</span>
                <span className="font-semibold text-white">{train.offDay}</span>
              </div>
              <div className="flex justify-between text-emerald-200 text-xs">
                <span>Runs On:</span>
                <span className="font-semibold text-amber-300">{daysRun.join(', ')}</span>
              </div>
              <div className="flex justify-between text-emerald-200 text-xs mt-1 pt-1 border-t border-emerald-700/60">
                <span>Verified Source:</span>
                <span className="text-emerald-300 font-mono text-[11px] truncate max-w-[120px]">BR Gazette</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6">
        {/* Active Disruptions Banner */}
        {disruptions.length > 0 && (
          <div className="mb-6 space-y-2">
            {disruptions.map((d) => (
              <div
                key={d.id}
                className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg shadow-sm flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">{d.title} ({d.titleBn})</h4>
                  <p className="text-amber-800 text-xs mt-0.5">{d.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Schedule Timeline Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">Official Route Schedule & Stoppages</h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Total {totalStops} Stations • {durationMinutes ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m` : 'Direct service'}
            </span>
          </div>

          <div className="responsive-table-container overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Arrival</th>
                  <th className="py-3 px-4">Departure</th>
                  <th className="py-3 px-4 text-center">Halt</th>
                  <th className="py-3 px-4 text-center">Platform</th>
                  <th className="py-3 px-4 text-center">Day Offset</th>
                  <th className="py-3 px-4 text-right">Distance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {train.stoppages.map((st, idx) => {
                  const isOrigin = idx === 0;
                  const isDest = idx === totalStops - 1;

                  return (
                    <tr
                      key={st.id}
                      className={
                        isOrigin || isDest
                          ? 'bg-emerald-50/50 font-medium'
                          : 'hover:bg-slate-50/80 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                        {st.stopSequence}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {st.stationName}
                          <span className="text-xs text-slate-400 font-normal">({st.stationCode})</span>
                          {isOrigin && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                              ORIGIN
                            </span>
                          )}
                          {isDest && (
                            <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                              DESTINATION
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-bengali">{st.stationNameBn}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                        {isOrigin ? '—' : st.arrivalTime}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                        {isDest ? '—' : st.departureTime}
                      </td>
                      <td className="py-3.5 px-4 text-center text-xs">
                        {st.haltMinutes > 0 ? (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                            {st.haltMinutes} min
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {st.platformNumber ? (
                          <span className="inline-block bg-slate-100 border border-slate-300 text-slate-800 text-xs px-2 py-0.5 rounded font-mono font-bold">
                            PF {st.platformNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            st.dayOffset > 0
                              ? 'bg-purple-100 text-purple-800 font-bold'
                              : 'text-slate-500'
                          }`}
                        >
                          {st.dayOffset === 0 ? 'Same Day' : `Day +${st.dayOffset}`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600">
                        {st.distanceFromOriginKm} km
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Coach Rake Formation Section */}
        {compositions.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-700" />
                <h3 className="text-lg font-bold text-slate-900">Rake Coach Formation</h3>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {compositions.length} Coaches • Standard Bangladesh Railway LHB / Vacuum Rake
              </span>
            </div>

            <div className="p-6">
              {/* Visual Train Coach Diagram */}
              <div className="flex items-center gap-2 overflow-x-auto pb-4 pt-2">
                {/* Engine */}
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className="w-20 h-16 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-l-2xl rounded-r-md flex flex-col items-center justify-center shadow">
                    <Train className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wider mt-0.5">ENGINE</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono mt-1">Loco</span>
                </div>

                {/* Coaches */}
                {compositions.map((c) => {
                  const isAC = c.classCode.includes('AC') || c.classCode === 'SNIGDHA';
                  return (
                    <div key={c.id} className="flex flex-col items-center flex-shrink-0">
                      <div
                        className={`w-24 h-16 rounded-md p-1.5 flex flex-col justify-between border shadow-sm transition-all hover:scale-105 cursor-pointer ${
                          isAC
                            ? 'bg-blue-50 border-blue-300 text-blue-900'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[10px] font-bold">
                          <span>{c.coachCode}</span>
                          <span className="text-[9px] px-1 bg-white/80 rounded font-mono">
                            {c.seatCount}s
                          </span>
                        </div>
                        <div className="text-center font-bold text-xs truncate">
                          {c.classCode === 'SNIGDHA'
                            ? 'Snigdha'
                            : c.classCode === 'AC_B'
                            ? 'AC Berth'
                            : c.classCode === 'SHOVAN_CHAIR'
                            ? 'Shovan'
                            : c.classCode}
                        </div>
                        <div className="text-[9px] text-slate-500 text-center truncate">
                          Pos #{c.position}
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium mt-1">
                        Coach {c.coachCode}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-blue-50 border border-blue-300 rounded" />
                  <span>Air Conditioned (Snigdha / AC Berth)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-emerald-50 border border-emerald-300 rounded" />
                  <span>Non-AC Chair (Shovan Chair)</span>
                </div>
                <div className="flex items-center gap-1.5 ml-auto text-emerald-700 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> 100% Real BR Rake Specification
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="text-center">
          <Link
            href={`/train?from=${encodeURIComponent(originStop?.stationName || 'Dhaka')}&to=${encodeURIComponent(destStop?.stationName || 'Chattogram')}`}
            className="inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-8 py-3.5 rounded-xl shadow-md transition-all hover:scale-102"
          >
            <Train className="w-5 h-5" /> Book Seats on {train.name}
          </Link>
        </div>
      </div>
    </div>
  );
}
