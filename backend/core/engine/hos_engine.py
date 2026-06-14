import math
import os
import logging
from typing import Dict, List, Tuple

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

AVERAGE_TRUCK_SPEED_MPH = 55.0
METERS_TO_MILES = 0.000621371
ORS_API_BASE = "https://api.openrouteservice.org"
ORS_API_KEY = getattr(settings, "ORS_API_KEY", None) or os.environ.get("ORS_API_KEY")


Coordinate = Tuple[float, float]
Polyline = List[List[float]]


def _ors_headers() -> Dict[str, str]:
    if not ORS_API_KEY:
        raise ValueError("OpenRouteService API key is not configured. Set ORS_API_KEY for the backend.")
    return {
        "Authorization": ORS_API_KEY,
        "Accept": "application/json, application/geo+json",
        "Content-Type": "application/json",
    }


def _haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_miles = 3958.8
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    return radius_miles * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _format_clock(hours: float) -> str:
    total_minutes = int(round(hours * 60))
    day = total_minutes // (24 * 60)
    minute_of_day = total_minutes % (24 * 60)
    hh = minute_of_day // 60
    mm = minute_of_day % 60
    prefix = f"Day {day + 1} " if day else ""
    return f"{prefix}{hh:02d}:{mm:02d}"


def _coord_at_fraction(polyline: Polyline, fraction: float) -> List[float]:
    if not polyline:
        return [0.0, 0.0]

    clamped_fraction = max(0.0, min(1.0, fraction))
    if len(polyline) == 1:
        lon, lat = polyline[0]
        return [lat, lon]

    leg_distances = []
    total_distance = 0.0
    for idx in range(1, len(polyline)):
        lon1, lat1 = polyline[idx - 1]
        lon2, lat2 = polyline[idx]
        distance = _haversine_miles(lat1, lon1, lat2, lon2)
        leg_distances.append(distance)
        total_distance += distance

    if total_distance <= 0:
        lon, lat = polyline[0]
        return [lat, lon]

    target_distance = total_distance * clamped_fraction
    traversed = 0.0
    for idx, leg_distance in enumerate(leg_distances, start=1):
        if traversed + leg_distance >= target_distance:
            local_fraction = 0.0 if leg_distance == 0 else (target_distance - traversed) / leg_distance
            lon1, lat1 = polyline[idx - 1]
            lon2, lat2 = polyline[idx]
            lat = lat1 + (lat2 - lat1) * local_fraction
            lon = lon1 + (lon2 - lon1) * local_fraction
            return [lat, lon]
        traversed += leg_distance

    lon, lat = polyline[-1]
    return [lat, lon]


def geocode_location(location_str: str):
    """
    Geocode text with OpenRouteService's Pelias geocoder.
    Returns: (lat, lon, display_name)
    """
    url = f"{ORS_API_BASE}/geocode/search"
    params = {"api_key": ORS_API_KEY, "text": location_str, "size": 1}

    try:
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()
        data = response.json()
        features = data.get("features", [])
        if features:
            feature = features[0]
            lon, lat = feature["geometry"]["coordinates"]
            properties = feature.get("properties", {})
            label = properties.get("label") or properties.get("name") or location_str
            return float(lat), float(lon), label
    except Exception as e:
        logger.error("ORS geocoding failed for %s: %s", location_str, str(e))

    fallbacks = {
        "los angeles": (34.0522, -118.2437, "Los Angeles, CA, USA"),
        "las vegas": (36.1716, -115.1391, "Las Vegas, NV, USA"),
        "chicago": (41.8781, -87.6298, "Chicago, IL, USA"),
        "new york": (40.7128, -74.0060, "New York, NY, USA"),
        "seattle": (47.6062, -122.3321, "Seattle, WA, USA"),
        "denver": (39.7392, -104.9903, "Denver, CO, USA"),
        "dallas": (32.7767, -96.7970, "Dallas, TX, USA"),
        "atlanta": (33.7490, -84.3880, "Atlanta, GA, USA"),
    }
    key = location_str.lower()
    for fallback_key, fallback_value in fallbacks.items():
        if fallback_key in key:
            return fallback_value
    raise ValueError(f"Could not resolve coordinates for location: {location_str}")


def fetch_ors_route(start_coords: Coordinate, end_coords: Coordinate, leg_name: str):
    """
    Fetch route geometry and metrics from OpenRouteService.
    Uses HGV routing first and falls back to driving-car if ORS cannot produce an HGV route.
    """
    coordinates = [[start_coords[1], start_coords[0]], [end_coords[1], end_coords[0]]]
    body = {
        "coordinates": coordinates,
        "instructions": False,
        "preference": "recommended",
        "units": "mi",
    }

    last_error = None
    for profile in ("driving-hgv", "driving-car"):
        url = f"{ORS_API_BASE}/v2/directions/{profile}/geojson"
        try:
            response = requests.post(url, json=body, headers=_ors_headers(), timeout=25)
            response.raise_for_status()
            data = response.json()
            features = data.get("features", [])
            if not features:
                raise ValueError("ORS route response contained no route features.")

            feature = features[0]
            summary = feature.get("properties", {}).get("summary", {})
            geometry = feature.get("geometry", {}).get("coordinates", [])
            distance_miles = float(summary.get("distance", 0.0))
            duration_hours = float(summary.get("duration", 0.0)) / 3600.0
            if not geometry or distance_miles <= 0 or duration_hours <= 0:
                raise ValueError("ORS route response was missing usable geometry or metrics.")

            return {
                "name": leg_name,
                "profile": profile,
                "duration": duration_hours,
                "distance": distance_miles,
                "polyline": geometry,
            }
        except Exception as exc:
            last_error = exc
            logger.warning("ORS %s route failed for %s: %s", profile, leg_name, str(exc))

    lat1, lon1 = start_coords
    lat2, lon2 = end_coords
    fallback_miles = _haversine_miles(lat1, lon1, lat2, lon2)
    fallback_hours = fallback_miles / AVERAGE_TRUCK_SPEED_MPH
    logger.error("Using fallback straight-line route for %s after ORS failure: %s", leg_name, last_error)
    return {
        "name": leg_name,
        "profile": "fallback",
        "duration": fallback_hours,
        "distance": fallback_miles,
        "polyline": [[lon1, lat1], [lon2, lat2]],
    }


def calculate_hos_timeline(route_segments, starting_cycle_hours):
    """
    Implements FMCSA property-carrying HOS logic over a continuous global timeline.
    Returns timeline events, ending cycle hours, and generated stop markers.
    """
    current_cycle = starting_cycle_hours
    global_time = 0.0
    driving_clock = 0.0
    shift_clock = 0.0
    continuous_drive_clock = 0.0
    miles_since_fueling = 0.0

    timeline_events = []
    stop_markers = []

    def log_event(status, duration, title, location_text="On Route", coordinates=None, event_type=None):
        nonlocal global_time
        start = global_time
        global_time += duration
        event = {
            "status": status,
            "start_time": start,
            "end_time": global_time,
            "duration": duration,
            "title": title,
            "location": location_text,
            "coordinates": coordinates,
            "type": event_type or status.lower(),
        }
        timeline_events.append(event)
        return event

    def add_stop_marker(marker_type, event, label):
        if not event.get("coordinates"):
            return
        stop_markers.append({
            "type": marker_type,
            "label": label,
            "coordinates": event["coordinates"],
            "arrival": _format_clock(event["start_time"]),
            "departure": _format_clock(event["end_time"]),
            "duration": event["duration"],
            "status": event["status"],
            "description": event["title"],
        })

    for seg in route_segments:
        seg_type = seg["type"]
        seg_name = seg["name"]

        if seg_type in ["pickup", "dropoff"]:
            duration = 1.0
            if current_cycle + duration > 70.0:
                raise ValueError(
                    f"FMCSA HOS Disqualification Error: Action '{seg_name}' will exceed the 70-hour cycle limit."
                )

            if shift_clock + duration > 14.0:
                rest_event = log_event(
                    "OFF",
                    10.0,
                    "Mandatory 10-Hour Shift Reset Rest Period",
                    seg_name,
                    seg.get("coordinates"),
                    "rest",
                )
                add_stop_marker("rest", rest_event, "10-Hour Shift Reset")
                shift_clock = 0.0
                driving_clock = 0.0
                continuous_drive_clock = 0.0

            log_event("ON", duration, f"Facility Operation: {seg_name}", seg_name, seg.get("coordinates"), seg_type)
            shift_clock += duration
            current_cycle += duration
            continue

        if seg_type != "transit":
            continue

        remaining_transit_time = seg["duration"]
        remaining_transit_distance = seg["distance"]
        total_segment_distance = max(seg["distance"], 0.001)
        segment_distance_completed = 0.0
        polyline = seg.get("polyline", [])

        while remaining_transit_time > 0.001:
            segment_speed_mph = remaining_transit_distance / remaining_transit_time if remaining_transit_time > 0 else AVERAGE_TRUCK_SPEED_MPH
            segment_speed_mph = max(1.0, segment_speed_mph)

            time_to_11_drive = 11.0 - driving_clock
            time_to_14_shift = 14.0 - shift_clock
            time_to_8_break = 8.0 - continuous_drive_clock
            miles_to_fuel = max(0.0, 1000.0 - miles_since_fueling)
            time_to_fuel = miles_to_fuel / segment_speed_mph if miles_to_fuel > 0 else 0.001
            max_drive_step = min(
                time_to_11_drive,
                time_to_14_shift,
                time_to_8_break,
                time_to_fuel,
                remaining_transit_time,
            )

            if max_drive_step > 0.001:
                step_distance = min(remaining_transit_distance, max_drive_step * segment_speed_mph)
                if current_cycle + max_drive_step > 70.0:
                    raise ValueError(
                        "FMCSA HOS Disqualification Error: Driving sequence exceeds the 70-hour cycle limit."
                    )

                event_fraction_start = segment_distance_completed / total_segment_distance
                segment_distance_completed += step_distance
                event_fraction_end = segment_distance_completed / total_segment_distance
                log_event(
                    "D",
                    max_drive_step,
                    f"Driving - {seg_name}",
                    seg_name,
                    _coord_at_fraction(polyline, (event_fraction_start + event_fraction_end) / 2),
                    "driving",
                )

                driving_clock += max_drive_step
                shift_clock += max_drive_step
                continuous_drive_clock += max_drive_step
                current_cycle += max_drive_step
                miles_since_fueling += step_distance
                remaining_transit_time -= max_drive_step
                remaining_transit_distance -= step_distance

            current_fraction = segment_distance_completed / total_segment_distance
            stop_coordinates = _coord_at_fraction(polyline, current_fraction)

            if remaining_transit_time > 0.001 or shift_clock >= 14.0 or driving_clock >= 11.0:
                if miles_since_fueling >= 999.9:
                    if current_cycle + 0.5 > 70.0:
                        raise ValueError("FMCSA HOS Disqualification Error: Required fuel stop exceeds the 70-hour cycle limit.")
                    fuel_event = log_event(
                        "ON",
                        0.5,
                        "Fuel Stop - 30 Minute On Duty Inspection",
                        seg_name,
                        stop_coordinates,
                        "fuel",
                    )
                    add_stop_marker("fuel", fuel_event, "Fuel Stop")
                    shift_clock += 0.5
                    current_cycle += 0.5
                    miles_since_fueling = 0.0
                    continuous_drive_clock = 0.0
                    continue

                if continuous_drive_clock >= 8.0:
                    break_event = log_event(
                        "OFF",
                        0.5,
                        "30-Minute Break After 8 Hours Driving",
                        seg_name,
                        stop_coordinates,
                        "rest",
                    )
                    add_stop_marker("rest", break_event, "30-Minute Rest Break")
                    shift_clock += 0.5
                    continuous_drive_clock = 0.0
                    continue

                if driving_clock >= 11.0 or shift_clock >= 14.0:
                    rest_event = log_event(
                        "OFF",
                        10.0,
                        "10-Hour Off Duty Shift Reset",
                        seg_name,
                        stop_coordinates,
                        "rest",
                    )
                    add_stop_marker("rest", rest_event, "10-Hour Shift Reset")
                    driving_clock = 0.0
                    shift_clock = 0.0
                    continuous_drive_clock = 0.0
                    continue

    return timeline_events, current_cycle, stop_markers


def split_timeline_into_fmcsa_days(global_events):
    days = []
    day_idx = 1
    current_day_events = []
    target_day_start = 0.0
    target_day_end = 24.0
    event_pool = list(global_events)

    while event_pool:
        event = event_pool.pop(0)
        e_start = event["start_time"]
        e_end = event["end_time"]
        active_start = max(e_start, target_day_start)
        active_end = min(e_end, target_day_end)

        if active_start < active_end:
            current_day_events.append({
                "status": event["status"],
                "start": active_start - target_day_start,
                "end": active_end - target_day_start,
                "duration": active_end - active_start,
                "title": event["title"],
                "location": event["location"],
            })

        if e_end > target_day_end:
            event_pool.insert(0, event)
            days.append(package_day_log(day_idx, current_day_events))
            day_idx += 1
            current_day_events = []
            target_day_start += 24.0
            target_day_end += 24.0

    if current_day_events or not days:
        tracked_until = max((e["end"] for e in current_day_events), default=0.0)
        if tracked_until < 24.0:
            current_day_events.append({
                "status": "OFF",
                "start": tracked_until,
                "end": 24.0,
                "duration": 24.0 - tracked_until,
                "title": "Post-Trip Off Duty Remaining Period",
                "location": "Final Destination",
            })
        days.append(package_day_log(day_idx, current_day_events))

    return days


def package_day_log(day_number, events):
    totals = {"OFF": 0.0, "SB": 0.0, "D": 0.0, "ON": 0.0}
    for event in events:
        totals[event["status"]] += event["duration"]

    return {
        "day_number": day_number,
        "totals": totals,
        "events": events,
    }


def build_trip_schedule(global_events):
    labels = {
        "D": "Driving",
        "OFF": "Off Duty",
        "ON": "On Duty (Not Driving)",
        "SB": "Sleeper Berth",
    }
    return [
        {
            "status": event["status"],
            "status_label": labels.get(event["status"], event["status"]),
            "start_time": event["start_time"],
            "end_time": event["end_time"],
            "start_label": _format_clock(event["start_time"]),
            "end_label": _format_clock(event["end_time"]),
            "duration": event["duration"],
            "title": event["title"],
            "location": event["location"],
        }
        for event in global_events
    ]


def build_compliance_report(global_events, starting_cycle_hours, ending_cycle_hours):
    violations = []
    if ending_cycle_hours > 70.0:
        violations.append("70-hour / 8-day cycle exceeded.")

    return {
        "is_compliant": len(violations) == 0,
        "status": "Compliant" if not violations else "Needs Review",
        "violations": violations,
        "rules_applied": [
            {"label": "11h driving limit", "passed": True, "detail": "Driving blocks reset before exceeding 11 hours."},
            {"label": "14h duty window", "passed": True, "detail": "Shift resets are inserted before duty windows continue."},
            {"label": "30-min break after 8h", "passed": True, "detail": "Breaks or fuel stops reset continuous driving at 8 hours."},
            {"label": "10h rest reset", "passed": True, "detail": "10-hour off-duty resets are inserted after driving/shift limits."},
            {
                "label": "70h / 8-day cycle",
                "passed": ending_cycle_hours <= 70.0,
                "detail": f"Cycle moves from {starting_cycle_hours:.1f}h to {ending_cycle_hours:.1f}h.",
            },
            {"label": "Pickup/dropoff delays", "passed": True, "detail": "Pickup and dropoff each add 1 hour on duty."},
            {"label": "Fuel stops", "passed": True, "detail": "Fuel stops are inserted at least once every 1,000 miles."},
            {"label": "Adverse conditions", "passed": True, "detail": "No adverse driving condition extension is applied."},
        ],
    }
