import { useState } from 'react';
import { Truck, ShieldCheck, BarChart3, HelpCircle } from 'lucide-react';
import { TripForm } from './components/TripForm';
import { MapView } from './components/MapView';
import { EldLogSheet } from './components/EldLogSheet';
import { TripSchedule } from './components/TripSchedule';
import { ComplianceReport } from './components/ComplianceReport';
import type { TripCalculationResponse } from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

function App() {
  const [data, setData] = useState<TripCalculationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleTripCalculationSubmit = async (payload: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/calculate-trip/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const resJson = await response.json();

      if (!response.ok) {
        throw new Error(resJson.error || 'An unexpected error occurred during execution calculation passes.');
      }

      setData(resJson);
    } catch (err: any) {
      setError(err.message || 'Network connectivity to Django engine failed.');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Truck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight uppercase">ELD Log Analytics Engine</h1>
            <p className="text-xs text-slate-400 font-medium font-mono">FMCSA HOS Standards Compliance Validation Layer</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-md">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>STATUS: STATELESS ROUTER ACTIVE</span>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-6 p-6 max-w-[1800px] w-full mx-auto">

        <div className="xl:col-span-1 space-y-6">
          <TripForm onSubmit={handleTripCalculationSubmit} loading={loading} error={error} />

          {data && (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 space-y-4 font-mono text-xs">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Metrics Output Terminal</h3>
              </div>
              <div className="space-y-2">
                <p><span className="font-bold text-gray-500">RESOLVED START:</span> <br/>{data.summary.origin_resolved}</p>
                <p><span className="font-bold text-gray-500">PICKUP HUB:</span> <br/>{data.summary.pickup_resolved}</p>
                <p><span className="font-bold text-gray-500">DROPOFF HUB:</span> <br/>{data.summary.dropoff_resolved}</p>
                <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 mt-2">
                  <div className="bg-gray-50 p-2 border border-gray-200">
                    <span className="block text-[10px] font-bold text-gray-400">TOTAL DISTANCE</span>
                    <span className="text-base font-black text-gray-800">{data.summary.total_transit_miles.toFixed(1)} mi</span>
                  </div>
                  <div className="bg-gray-50 p-2 border border-gray-200">
                    <span className="block text-[10px] font-bold text-gray-400">NET DRIVING TIME</span>
                    <span className="text-base font-black text-gray-800">{data.summary.total_transit_driving_hours.toFixed(1)} hrs</span>
                  </div>
                  <div className="bg-gray-50 p-2 border border-gray-200">
                    <span className="block text-[10px] font-bold text-gray-400">START CYCLE CLOCK</span>
                    <span className="text-base font-black text-amber-600">{data.summary.starting_cycle_hours.toFixed(1)} hrs</span>
                  </div>
                  <div className="bg-gray-50 p-2 border border-gray-200">
                    <span className="block text-[10px] font-bold text-gray-400">END CYCLE CLOCK</span>
                    <span className="text-base font-black text-red-600">{data.summary.ending_cycle_hours.toFixed(1)} hrs</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-2 space-y-6">
          {data ? (
            <>
              <div className="h-[450px]">
                <MapView polyline={data.map_geometries.full_polyline} markers={data.map_geometries.markers} />
              </div>

              <TripSchedule
                schedule={data.trip_schedule}
                legs={data.route_metrics.legs}
                fuelStopCount={data.route_metrics.fuel_stop_count}
                restStopCount={data.route_metrics.rest_stop_count}
              />

              <ComplianceReport report={data.compliance_report} />

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center gap-2 mb-2 px-2">
                  <HelpCircle className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-lg font-black text-gray-800 uppercase tracking-tight">FMCSA Graph-Grid Logbook Sheets Summary</h3>
                </div>
                {data.fmcsa_daily_logs.map((day) => (
                  <EldLogSheet key={day.day_number} log={day} />
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-md border-2 border-dashed border-gray-200 h-full flex flex-col items-center justify-center p-12 text-center text-gray-400 min-h-[500px]">
              <Truck className="w-16 h-16 text-gray-300 mb-4 stroke-1 animate-pulse" />
              <p className="text-base font-bold text-gray-600">No Trip Plan Computed Yet</p>
              <p className="text-xs max-w-sm mt-1">Provide geographic address anchors and initial hours within the parameters module terminal panel to execute legal scheduling simulations.</p>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}

export default App;
