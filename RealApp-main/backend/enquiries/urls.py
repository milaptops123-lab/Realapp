"""
URL patterns for the enquiries app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PropertyEnquiryViewSet, PropertyVisitViewSet, EnquiryNoteViewSet

router = DefaultRouter()
router.register(r'visits', PropertyVisitViewSet, basename='visit')
router.register(r'', PropertyEnquiryViewSet, basename='enquiry')

urlpatterns = [
    path('', include(router.urls)),
    path('<uuid:enquiry_pk>/notes/', EnquiryNoteViewSet.as_view({'get': 'list', 'post': 'create'}), name='enquiry-notes'),
    path('<uuid:enquiry_pk>/notes/<uuid:pk>/', EnquiryNoteViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}), name='enquiry-note-detail'),
]