"""
Views for the accounts app.
"""
from rest_framework import status, viewsets, permissions, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import OwnerVerification
from .serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserSerializer,
    UserProfileUpdateSerializer,
    AdminUserListSerializer,
    OwnerVerificationSerializer,
    OwnerVerificationReviewSerializer,
    ChangePasswordSerializer,
)
from .permissions import IsAdminUser, IsOwnerUser, IsOwnerOrAdmin

User = get_user_model()


class AuthViewSet(viewsets.GenericViewSet):
    """
    ViewSet for authentication endpoints.
    """
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['post'])
    def register(self, request):
        """Register a new user."""
        serializer = UserRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'success': True,
            'message': 'Registration successful.',
            'data': {
                'user': UserSerializer(user).data,
                'tokens': {
                    'access': str(refresh.access_token),
                    'refresh': str(refresh),
                }
            }
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def login(self, request):
        """Login user and return tokens."""
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        # Update last login
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        # Generate tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'success': True,
            'message': 'Login successful.',
            'data': {
                'user': UserSerializer(user).data,
                'tokens': {
                    'access': str(refresh.access_token),
                    'refresh': str(refresh),
                }
            }
        })

    @action(detail=False, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def logout(self, request):
        """Logout user by blacklisting refresh token."""
        try:
            refresh_token = request.data.get('refresh')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({
                'success': True,
                'message': 'Logout successful.'
            })
        except Exception as e:
            return Response({
                'success': False,
                'error': {
                    'code': status.HTTP_400_BAD_REQUEST,
                    'message': 'Invalid token.',
                    'details': str(e)
                }
            }, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        """Get current user profile."""
        serializer = UserSerializer(request.user)
        return Response({
            'success': True,
            'data': serializer.data
        })


class CustomTokenRefreshView(TokenRefreshView):
    """Custom token refresh view with standardized response."""

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            return Response({
                'success': True,
                'message': 'Token refreshed successfully.',
                'data': response.data
            })
        return Response({
            'success': False,
            'error': {
                'code': response.status_code,
                'message': 'Token refresh failed.',
                'details': response.data
            }
        }, status=response.status_code)


class UserViewSet(viewsets.ModelViewSet):
    """
    ViewSet for user management.
    """
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['role', 'is_verified', 'is_active', 'city', 'state']
    search_fields = ['username', 'email', 'first_name', 'last_name', 'company_name']
    ordering_fields = ['date_joined', 'last_login', 'email']
    ordering = ['-date_joined']

    def get_serializer_class(self):
        if self.action == 'list' and self.request.user.is_admin_user:
            return AdminUserListSerializer
        if self.action in ['update', 'partial_update']:
            return UserProfileUpdateSerializer
        return UserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_admin_user:
            return User.objects.all()
        elif user.is_owner:
            return User.objects.filter(id=user.id)
        return User.objects.filter(id=user.id)

    def get_permissions(self):
        if self.action in ['destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response({'success': True, 'data': serializer.data})

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({
            'success': True,
            'message': 'User updated successfully.',
            'data': UserSerializer(instance).data
        })

    @action(detail=False, methods=['get', 'put', 'patch'], permission_classes=[permissions.IsAuthenticated])
    def profile(self, request):
        """Get or update current user's profile."""
        if request.method == 'GET':
            serializer = UserSerializer(request.user)
            return Response({'success': True, 'data': serializer.data})

        serializer = UserProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'success': True, 'message': 'Profile updated.', 'data': UserSerializer(request.user).data})

    @action(detail=False, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def change_password(self, request):
        """Change user password."""
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'success': True, 'message': 'Password changed successfully.'})

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def toggle_active(self, request, pk=None):
        """Toggle user active status (admin only)."""
        user = self.get_object()
        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])
        return Response({
            'success': True,
            'message': f'User {"activated" if user.is_active else "deactivated"}.',
            'data': {'is_active': user.is_active}
        })


class OwnerVerificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for owner verification management.
    """
    queryset = OwnerVerification.objects.select_related('user', 'reviewed_by').all()
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['status']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action in ['update', 'partial_update'] and self.request.user.is_admin_user:
            return OwnerVerificationReviewSerializer
        return OwnerVerificationSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_admin_user:
            return OwnerVerification.objects.select_related('user', 'reviewed_by').all()
        elif user.is_owner:
            return OwnerVerification.objects.filter(user=user)
        return OwnerVerification.objects.none()

    def get_permissions(self):
        if self.action in ['create']:
            return [permissions.IsAuthenticated(), IsOwnerUser()]
        if self.action in ['update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    def create(self, request, *args, **kwargs):
        existing = OwnerVerification.objects.filter(user=request.user).first()
        if existing:
            if existing.status == OwnerVerification.VerificationStatus.APPROVED:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Your account is already verified.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            serializer = self.get_serializer(existing, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save(status=OwnerVerification.VerificationStatus.PENDING, admin_notes='')
            return Response({
                'success': True,
                'message': 'Verification documents updated and resubmitted for review.',
                'data': serializer.data
            }, status=status.HTTP_200_OK)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response({
            'success': True,
            'message': 'Verification documents submitted for review.',
            'data': serializer.data
        }, status=status.HTTP_201_CREATED)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return Response({'success': True, 'data': self.get_serializer(instance).data})

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({
            'success': True,
            'message': 'Verification status updated.',
            'data': OwnerVerificationSerializer(instance, context={'request': request}).data
        })

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)