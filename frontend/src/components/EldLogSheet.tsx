import React from 'react';
import { Calendar, Clock, MapIcon } from 'lucide-react';
import type { DayLog } from '../types';

interface EldLogSheetProps {
  log: DayLog;
}

export const EldLogSheet: React.FC<EldLogSheetProps> = ({ log }) => {
  const rowHeight = 35;
  const labelsWidth = 140;
  const gridHourWidth = 30;
  const totalGridWidth = gridHourWidth * 24;

  const statuses: ('OFF' | 'SB' | 'D' | 'ON')[] = ['OFF', 'SB', 'D', 'ON'];
  const statusLabels: Record<string, string> = {
    'OFF': '1. Off Duty',
    'SB': '2. Sleeper Berth',
    'D': '3. Driving',
    'ON': '4. On Duty (ND)'
  };

  const getStatusRowIndex = (status: 'OFF' | 'SB' | 'D' | 'ON'): number => {
    return statuses.indexOf(status);
  };

  const generateSvgPath = (): string => {
    let pathCoordinates = '';

    log.events.forEach((event, idx) => {
      const rowIdx = getStatusRowIndex(event.status);
      const xStart = event.start * gridHourWidth;
      const xEnd = event.end * gridHourWidth;
      const yCenter = (rowIdx * rowHeight) + (rowHeight / 2);

      if (idx === 0) {
        pathCoordinates += `M ${xStart} ${yCenter} L ${xEnd} ${yCenter} `;
      } else {
        const prevEvent = log.events[idx - 1];
        const prevRowIdx = getStatusRowIndex(prevEvent.status);
        const prevYCenter = (prevRowIdx * rowHeight) + (rowHeight / 2);

        pathCoordinates += `L ${xStart} ${prevYCenter} L ${xStart} ${yCenter} L ${xEnd} ${yCenter} `;
      }
    });

    return pathCoordinates;
  };

  return (
    <div className="bg-white border-2 border-gray-800 shadow-lg rounded-none p-6 my-6 max-w-[960px] mx-auto text-black font-mono">
      <div className="border-b-4 border-black pb-4 mb-4 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight">Driver's Daily Log</h1>
          <p className="text-xs font-bold text-gray-600">(24 Hours Continuous Timeline Record)</p>
        </div>
        <div className="text-right border-2 border-black p-2 bg-gray-50 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-700" />
          <span className="text-base font-black uppercase">LOG SHEET: DAY {log.day_number}</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div style={{ width: `${labelsWidth + totalGridWidth + 80}px` }} className="relative select-none">

          <div className="flex border-b-2 border-black" style={{ paddingLeft: `${labelsWidth}px` }}>
            {Array.from({ length: 24 }).map((_, h) => (
              <div key={h} style={{ width: `${gridHourWidth}px` }} className="text-center text-[10px] font-bold border-r border-gray-300 py-1 bg-black text-white">
                {h === 0 ? 'Mid' : h === 12 ? 'Noon' : h > 12 ? h - 12 : h}
              </div>
            ))}
            <div className="w-20 text-center text-[10px] font-bold py-1 bg-gray-800 text-white border-l border-black">Total</div>
          </div>
        <div className="relative border-b-2 border-r border-black flex flex-col">

            <div className="absolute inset-0 z-20 pointer-events-none" style={{ left: `${labelsWidth}px`, width: `${totalGridWidth}px` }}>
              <svg width={totalGridWidth} height={rowHeight * 4} className="w-full h-full">
                <path
                  d={generateSvgPath()}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="3.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>
            </div>

            {statuses.map((status) => (
              <div key={status} className="flex items-center border-b border-gray-400 last:border-b-0" style={{ height: `${rowHeight}px` }}>
                <div style={{ width: `${labelsWidth}px` }} className="font-bold text-xs border-r-2 border-black px-2 bg-gray-100 flex items-center h-full">
                  {statusLabels[status]}
                </div>

                <div className="flex h-full relative" style={{ width: `${totalGridWidth}px` }}>
                  {Array.from({ length: 24 }).map((_, h) => (
                    <div key={h} style={{ width: `${gridHourWidth}px` }} className="border-r border-gray-300 h-full flex relative border-dashed">
                      <div className="absolute left-1/4 top-0 bottom-0 border-l border-gray-200 h-2"></div>
                      <div className="absolute left-1/2 top-0 bottom-0 border-l border-gray-300 h-4"></div>
                      <div className="absolute left-3/4 top-0 bottom-0 border-l border-gray-200 h-2"></div>
                    </div>
                  ))}
                </div>

                <div className="w-20 text-center font-black text-sm border-l-2 border-black bg-gray-50 h-full flex items-center justify-center">
                  {log.totals[status].toFixed(1)} h
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      <div className="mt-6 border-2 border-black p-4">
        <div className="flex items-center gap-2 border-b-2 border-black pb-1 mb-3">
          <Clock className="w-4 h-4" />
          <h4 className="text-xs font-bold uppercase tracking-wider">Timeline Segment Remarks & Location Activity Logs</h4>
        </div>
        <div className="space-y-2">
          {log.events.map((event, idx) => (
            <div key={idx} className="flex text-xs border-b border-gray-100 pb-1.5 last:border-0 items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="bg-gray-200 px-2 py-0.5 rounded font-bold text-[10px] w-12 text-center inline-block">{event.status}</span>
                <span className="font-semibold text-gray-700">
                  [{Math.floor(event.start).toString().padStart(2, '0')}:{(Math.round((event.start % 1) * 60)).toString().padStart(2, '0')} - {Math.floor(event.end).toString().padStart(2, '0')}:{(Math.round((event.end % 1) * 60)).toString().padStart(2, '0')}]
                </span>
                <span className="text-gray-900 font-medium">{event.title}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-500 max-w-[300px] truncate">
                <MapIcon className="w-3 h-3 flex-shrink-0" />
                <span className="text-[11px] italic">{event.location}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};