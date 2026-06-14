import React, { useState } from 'react';
import { Navigation, Play, AlertCircle, Loader2 } from 'lucide-react';

interface TripFormProps {
  onSubmit: (payload: any) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const TripForm: React.FC<TripFormProps> = ({ onSubmit, loading, error }) => {
  const [currentLocation, setCurrentLocation] = useState('Los Angeles, CA');
  const [pickupLocation, setPickupLocation] = useState('Las Vegas, NV');
  const [dropoffLocation, setDropoffLocation] = useState('Chicago, IL');
  const [currentCycleUsed, setCurrentCycleUsed] = useState('10.5');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      current_location: currentLocation,
      pickup_location: pickupLocation,
      dropoff_location: dropoffLocation,
      current_cycle_used: parseFloat(currentCycleUsed) || 0,
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-5">
        <Navigation className="w-6 h-6 text-indigo-600" />
        <h2 className="text-xl font-bold text-gray-800">HOS Routing Parameters</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Current Base Location</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            value={currentLocation}
            onChange={(e) => setCurrentLocation(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Pickup Facility Location</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Dropoff Delivery Terminal</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            value={dropoffLocation}
            onChange={(e) => setDropoffLocation(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Current 70-Hr Cycle Accumulated (Hours)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="70"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            value={currentCycleUsed}
            onChange={(e) => setCurrentCycleUsed(e.target.value)}
            required
          />
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded text-red-700 flex items-start gap-2 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div><span className="font-bold">Validation failure:</span> {error}</div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-lg shadow transition-colors flex items-center justify-center gap-2 disabled:bg-indigo-400"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Compiling Compliant Routing...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              Generate Map & ELD Logs
            </>
          )}
        </button>
      </form>
    </div>
  );
};