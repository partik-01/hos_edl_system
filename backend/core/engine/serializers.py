from rest_framework import serializers

class TripCalculationRequestSerializer(serializers.Serializer):
    current_location = serializers.CharField(max_length=255, required=True, help_text="Starting Address or City")
    pickup_location = serializers.CharField(max_length=255, required=True, help_text="Pickup Address or City")
    dropoff_location = serializers.CharField(max_length=255, required=True, help_text="Dropoff Address or City")
    current_cycle_used = serializers.FloatField(min_value=0.0, max_value=70.0, required=True, help_text="Hours used out of 70")