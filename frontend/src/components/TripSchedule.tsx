import React from 'react';
import { Clock, Fuel, Moon, Route } from 'lucide-react';
import type { RouteLegMetric, TripScheduleEvent } from '../types';

interface TripScheduleProps {
  schedule: TripScheduleEvent[];
  legs: RouteLegMetric[];
  fuelStopCount: number;
  restStopCount: number;
}

const statusStyles: Record<string, string> = {
  D: 'bg-sky-50 text-sky-700 border-sky-200',
  OFF: 'bg-amber-50 text-amber-700 border-amber-200',
  ON: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SB: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const TripSchedule: React.FC<TripScheduleProps> = ({
  schedule,
  legs,
  fuelStopCount,
  restStopCount,
}) => {
  return (
    <section className="bg-white rounded-lg shadow-md border border-gray-100 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-indigo-600" />
        <h3 className="text-lg font-black text-gray-800 uppercase tracking-tight">Trip Schedule</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
        {legs.map((leg) => (
          <div key={leg.name} className="border border-gray-200 bg-gray-50 p-3 rounded-md">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-gray-500">
              <Route className="w-3.5 h-3.5" />
              {leg.name}
            </div>
            <p className="mt-1 text-sm font-black text-gray-900">{leg.distance_miles.toFixed(1)} mi</p>
            <p className="text-xs text-gray-500">{leg.driving_hours.toFixed(1)} driving hrs | {leg.profile}</p>
          </div>
        ))}
        <div className="border border-gray-200 bg-gray-50 p-3 rounded-md">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-gray-500">
            <Fuel className="w-3.5 h-3.5" />
            Fuel Stops
          </div>
          <p className="mt-1 text-sm font-black text-gray-900">{fuelStopCount}</p>
        </div>
        <div className="border border-gray-200 bg-gray-50 p-3 rounded-md">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-gray-500">
            <Moon className="w-3.5 h-3.5" />
            Rest Stops
          </div>
          <p className="mt-1 text-sm font-black text-gray-900">{restStopCount}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-gray-200">
        {schedule.map((event, index) => (
          <div key={`${event.start_time}-${event.end_time}-${index}`} className="grid grid-cols-1 lg:grid-cols-[160px_190px_1fr_90px] gap-2 border-b border-gray-100 last:border-b-0 p-3 text-sm">
            <div className="font-mono text-xs font-bold text-gray-600">
              {event.start_label} - {event.end_label}
            </div>
            <div>
              <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-black uppercase ${statusStyles[event.status]}`}>
                {event.status_label}
              </span>
            </div>
            <div>
              <p className="font-semibold text-gray-900">{event.title}</p>
              <p className="text-xs text-gray-500 truncate">{event.location}</p>
            </div>
            <div className="font-mono text-xs font-black text-gray-700 lg:text-right">
              {event.duration.toFixed(1)}h
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
