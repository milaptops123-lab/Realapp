"""
URL patterns for the properties app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PropertyViewSet, PropertyImageViewSet, AmenityViewSet

router = DefaultRouter()
router.register(r'images', PropertyImageViewSet, basename='property-image')
router.register(r'amenities', AmenityViewSet, basename='amenity')
router.register(r'', PropertyViewSet, basename='property')

urlpatterns = [
    path('', include(router.urls)),
]