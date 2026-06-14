from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .serializers import TripCalculationRequestSerializer
from .hos_engine import (
    build_compliance_report,
    build_trip_schedule,
    calculate_hos_timeline,
    fetch_ors_route,
    geocode_location,
    split_timeline_into_fmcsa_days,
)
import logging

logger = logging.getLogger(__name__)

class RouteLogCalculatorView(APIView):
    def post(self, request, format=None):
        serializer = TripCalculationRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        current_loc_str = validated_data['current_location']
        pickup_loc_str = validated_data['pickup_location']
        dropoff_loc_str = validated_data['dropoff_location']
        starting_cycle_hrs = validated_data['current_cycle_used']

        try:
            # 1. Coordinate Geocoding Resolution Pass
            lat_curr, lon_curr, name_curr = geocode_location(current_loc_str)
            lat_pick, lon_pick, name_pick = geocode_location(pickup_loc_str)
            lat_drop, lon_drop, name_drop = geocode_location(dropoff_loc_str)

            # 2. Fetch ORS Routing Geometry & Spatial Metrics
            leg_1 = fetch_ors_route((lat_curr, lon_curr), (lat_pick, lon_pick), "Current location to pickup")
            leg_2 = fetch_ors_route((lat_pick, lon_pick), (lat_drop, lon_drop), "Pickup to dropoff")

            # 3. Structural Segment Matrix Generation
            route_segments = [
                {
                    "type": "transit",
                    "name": f"Start to Pickup ({name_pick})",
                    "duration": leg_1["duration"],
                    "distance": leg_1["distance"],
                    "polyline": leg_1["polyline"],
                },
                {
                    "type": "pickup",
                    "name": f"Pickup Dock: {name_pick}",
                    "duration": 1.0,
                    "distance": 0.0,
                    "coordinates": [lat_pick, lon_pick],
                },
                {
                    "type": "transit",
                    "name": f"Pickup to Dropoff ({name_drop})",
                    "duration": leg_2["duration"],
                    "distance": leg_2["distance"],
                    "polyline": leg_2["polyline"],
                },
                {
                    "type": "dropoff",
                    "name": f"Dropoff Dock: {name_drop}",
                    "duration": 1.0,
                    "distance": 0.0,
                    "coordinates": [lat_drop, lon_drop],
                },
            ]

            # 4. Engine HOS Allocation Profile Computation
            global_events, final_cycle_used, stop_markers = calculate_hos_timeline(route_segments, starting_cycle_hrs)

            # 5. Day Slicing Partitioning Pipeline
            fmcsa_compliant_days = split_timeline_into_fmcsa_days(global_events)
            rest_stop_count = len([marker for marker in stop_markers if marker["type"] == "rest"])
            fuel_stop_count = len([marker for marker in stop_markers if marker["type"] == "fuel"])
            leg_metrics = [
                {
                    "name": leg_1["name"],
                    "distance_miles": leg_1["distance"],
                    "driving_hours": leg_1["duration"],
                    "profile": leg_1["profile"],
                },
                {
                    "name": leg_2["name"],
                    "distance_miles": leg_2["distance"],
                    "driving_hours": leg_2["duration"],
                    "profile": leg_2["profile"],
                },
            ]

            # 6. Aggregate Unified Full-Stack Interface Payload
            response_payload = {
                "summary": {
                    "origin_resolved": name_curr,
                    "pickup_resolved": name_pick,
                    "dropoff_resolved": name_drop,
                    "total_transit_miles": leg_1["distance"] + leg_2["distance"],
                    "total_transit_driving_hours": leg_1["duration"] + leg_2["duration"],
                    "starting_cycle_hours": starting_cycle_hrs,
                    "ending_cycle_hours": final_cycle_used,
                },
                "map_geometries": {
                    "full_polyline": leg_1["polyline"] + leg_2["polyline"],
                    "markers": [
                        {
                            "type": "start",
                            "label": "Start",
                            "coordinates": [lat_curr, lon_curr],
                            "arrival": "00:00",
                            "departure": "00:00",
                            "description": name_curr,
                        },
                        {
                            "type": "pickup",
                            "label": "Pickup",
                            "coordinates": [lat_pick, lon_pick],
                            "arrival": "After first route leg",
                            "departure": "1 hour after arrival",
                            "description": name_pick,
                        },
                        *stop_markers,
                        {
                            "type": "dropoff",
                            "label": "Dropoff",
                            "coordinates": [lat_drop, lon_drop],
                            "arrival": "Trip end",
                            "departure": "After 1 hour dropoff",
                            "description": name_drop,
                        },
                    ],
                },
                "route_metrics": {
                    "legs": leg_metrics,
                    "fuel_stop_count": fuel_stop_count,
                    "rest_stop_count": rest_stop_count,
                    "total_stop_count": fuel_stop_count + rest_stop_count,
                },
                "trip_schedule": build_trip_schedule(global_events),
                "compliance_report": build_compliance_report(global_events, starting_cycle_hrs, final_cycle_used),
                "fmcsa_daily_logs": fmcsa_compliant_days,
            }

            return Response(response_payload, status=status.HTTP_200_OK)

        except ValueError as ve:
            logger.warning(f"Business logic engine operational exception triggered: {str(ve)}")
            return Response({"error": str(ve)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        except Exception as e:
            logger.error(f"Critical execution error processed on runtime handler: {str(e)}")
            return Response({"error": "An internal unexpected architecture runtime failure occurred while processing calculations."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
