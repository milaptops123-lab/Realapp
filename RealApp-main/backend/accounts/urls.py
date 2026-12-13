"""
URL patterns for the accounts app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AuthViewSet, CustomTokenRefreshView, UserViewSet, OwnerVerificationViewSet

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'verifications', OwnerVerificationViewSet, basename='verification')

urlpatterns = [
    path('auth/register/', AuthViewSet.as_view({'post': 'register'}), name='register'),
    path('auth/login/', AuthViewSet.as_view({'post': 'login'}), name='login'),
    path('auth/logout/', AuthViewSet.as_view({'post': 'logout'}), name='logout'),
    path('auth/me/', AuthViewSet.as_view({'get': 'me'}), name='current-user'),
    path('auth/refresh/', CustomTokenRefreshView.as_view(), name='token-refresh'),
    path('', include(router.urls)),
]