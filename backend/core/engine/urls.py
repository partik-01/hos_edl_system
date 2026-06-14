from django.urls import path
from .views import RouteLogCalculatorView

urlpatterns = [
    path('calculate-trip/', RouteLogCalculatorView.as_view(), name='calculate-trip'),
]