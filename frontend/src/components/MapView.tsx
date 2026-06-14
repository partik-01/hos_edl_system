import React, { useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';
import type { MapMarker } from '../types';

interface MapViewProps {
  polyline: [number, number][];
  markers: MapMarker[];
}

export const MapView: React.FC<MapViewProps> = ({ polyline, markers }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (leafletMapInstanceRef.current) {
      leafletMapInstanceRef.current.remove();
      leafletMapInstanceRef.current = null;
    }

    const L = (window as any).L;
    if (!L) return;

    const defaultCenter: [number, number] = markers.length > 0
      ? [markers[0].coordinates[0], markers[0].coordinates[1]]
      : [39.8283, -98.5795];

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView(defaultCenter, 5);
    leafletMapInstanceRef.current = map;

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    if (polyline && polyline.length > 0) {
      const correctedPolyline = polyline.map((coord: [number, number]) => [coord[1], coord[0]]);
      const pathLine = L.polyline(correctedPolyline, {
        color: '#38bdf8',
        weight: 5,
        opacity: 0.92,
        lineJoin: 'round',
      }).addTo(map);
      map.fitBounds(pathLine.getBounds(), { padding: [40, 40] });
    }

    const colors: Record<string, string> = {
      start: '#2563eb',
      origin: '#2563eb',
      pickup: '#22c55e',
      rest: '#f59e0b',
      fuel: '#f59e0b',
      dropoff: '#ef4444',
    };

    const escapeHtml = (value = '') =>
      value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    markers.forEach((marker) => {
      const markerColor = colors[marker.type] || '#f8fafc';

      const customIcon = L.divIcon({
        html: `<div style="background-color: ${markerColor}; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 0 2px rgba(15,23,42,0.55), 0 6px 12px rgba(0,0,0,0.4);"></div>`,
        className: 'custom-div-icon',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const popupRows = [
        marker.description ? `<p>${escapeHtml(marker.description)}</p>` : '',
        marker.arrival ? `<p><b>Arrival:</b> ${escapeHtml(marker.arrival)}</p>` : '',
        marker.departure ? `<p><b>Departure:</b> ${escapeHtml(marker.departure)}</p>` : '',
        marker.duration ? `<p><b>Duration:</b> ${marker.duration.toFixed(1)}h</p>` : '',
      ].join('');

      L.marker([marker.coordinates[0], marker.coordinates[1]], { icon: customIcon })
        .addTo(map)
        .bindPopup(`
          <div class="route-popup">
            <strong>${escapeHtml(marker.label)}</strong>
            ${popupRows}
          </div>
        `);
    });

    setTimeout(() => map.invalidateSize(), 0);
    return () => {
      map.remove();
      leafletMapInstanceRef.current = null;
    };
  }, [polyline, markers]);

  const legend = [
    ['Start', '#2563eb'],
    ['Pickup', '#22c55e'],
    ['Rest/Fuel', '#f59e0b'],
    ['Dropoff', '#ef4444'],
  ];

  return (
    <div className="bg-slate-950 rounded-lg shadow-md border border-slate-800 p-4 flex flex-col h-full min-h-[460px]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-sky-300" />
          <h3 className="text-lg font-bold text-white">Route Map</h3>
        </div>
        <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-200">
          {legend.map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-white" style={{ backgroundColor: color }} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div
        className="flex-1 rounded-md border border-slate-700 overflow-hidden relative"
        ref={mapContainerRef}
        style={{ height: '100%', width: '100%' }}
      />
    </div>
  );
};
