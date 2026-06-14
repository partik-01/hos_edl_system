export interface LogEvent {
  status: 'OFF' | 'SB' | 'D' | 'ON';
  start: number;
  end: number;
  duration: number;
  title: string;
  location: string;
}

export interface DayLog {
  day_number: number;
  totals: {
    OFF: number;
    SB: number;
    D: number;
    ON: number;
  };
  events: LogEvent[];
}

export interface MapMarker {
  type: string;
  label: string;
  coordinates: [number, number];
  arrival?: string;
  departure?: string;
  duration?: number;
  status?: string;
  description?: string;
}

export interface RouteLegMetric {
  name: string;
  distance_miles: number;
  driving_hours: number;
  profile: string;
}

export interface TripScheduleEvent {
  status: 'OFF' | 'SB' | 'D' | 'ON';
  status_label: string;
  start_time: number;
  end_time: number;
  start_label: string;
  end_label: string;
  duration: number;
  title: string;
  location: string;
}

export interface ComplianceRule {
  label: string;
  passed: boolean;
  detail: string;
}

export interface ComplianceReport {
  is_compliant: boolean;
  status: string;
  violations: string[];
  rules_applied: ComplianceRule[];
}

export interface TripCalculationResponse {
  summary: {
    origin_resolved: string;
    pickup_resolved: string;
    dropoff_resolved: string;
    total_transit_miles: number;
    total_transit_driving_hours: number;
    starting_cycle_hours: number;
    ending_cycle_hours: number;
  };
  map_geometries: {
    full_polyline: [number, number][];
    markers: MapMarker[];
  };
  route_metrics: {
    legs: RouteLegMetric[];
    fuel_stop_count: number;
    rest_stop_count: number;
    total_stop_count: number;
  };
  trip_schedule: TripScheduleEvent[];
  compliance_report: ComplianceReport;
  fmcsa_daily_logs: DayLog[];
}
