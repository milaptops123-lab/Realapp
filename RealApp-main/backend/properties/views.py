"""
Views for the properties app.
"""
from rest_framework import status, viewsets, permissions, filters, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Count, F
from django.utils import timezone
from .models import Property, PropertyImage, Amenity, PropertyStatus, PropertyAvailability, PropertyStatusHistory
from .serializers import (
    PropertyListSerializer,
    PropertyDetailSerializer,
    PropertyCreateSerializer,
    PropertyUpdateSerializer,
    PropertyAdminActionSerializer,
    PropertyImageSerializer,
    AmenitySerializer,
)
from .permissions import IsOwnerOrAdmin, IsAdminOrReadOnly, CanManageProperty
from accounts.permissions import IsAdminUser, IsOwnerUser


class AmenityViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for amenities (read-only for public).
    """
    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = None


class PropertyViewSet(viewsets.ModelViewSet):
    """
    ViewSet for property management.
    """
    queryset = Property.objects.select_related('owner', 'approved_by').prefetch_related('images', 'amenities')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'category': ['exact'],
        'property_type': ['exact'],
        'city': ['exact', 'icontains'],
        'state': ['exact', 'icontains'],
        'status': ['exact'],
        'availability': ['exact'],
        'is_featured': ['exact'],
        'is_verified': ['exact'],
        'expected_price': ['gte', 'lte'],
        'built_up_area': ['gte', 'lte'],
    }
    search_fields = ['title', 'description', 'location', 'city', 'state', 'property_id']
    ordering_fields = ['created_at', 'expected_price', 'views_count', 'title', 'built_up_area']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return PropertyListSerializer
        if self.action == 'create':
            return PropertyCreateSerializer
        if self.action in ['update', 'partial_update']:
            return PropertyUpdateSerializer
        return PropertyDetailSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = Property.objects.select_related('owner', 'approved_by').prefetch_related('images', 'amenities')

        # Public access: only published and available properties
        if not user.is_authenticated:
            return queryset.filter(
                status=PropertyStatus.PUBLISHED,
                availability=PropertyAvailability.AVAILABLE
            )

        # Admin sees all properties
        if user.is_admin_user:
            return queryset

        # Owner sees their own properties (all statuses)
        if user.is_owner:
            return queryset.filter(owner=user)

        # Customer sees only published and available
        return queryset.filter(
            status=PropertyStatus.PUBLISHED,
            availability=PropertyAvailability.AVAILABLE
        )

    def get_permissions(self):
        if self.action in ['create']:
            return [permissions.IsAuthenticated(), IsOwnerUser()]
        if self.action in ['update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), CanManageProperty()]
        if self.action in ['admin_action', 'pending_approvals', 'approved_properties', 'published_properties', 'statistics']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Increment view count for public views
        if not request.user.is_authenticated or not (request.user.is_admin_user or request.user == instance.owner):
            Property.objects.filter(pk=instance.pk).update(views_count=F('views_count') + 1)
            instance.refresh_from_db()
        serializer = self.get_serializer(instance)
        return Response({'success': True, 'data': serializer.data})

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        # Apply additional filters from query params
        min_price = request.query_params.get('min_price')
        max_price = request.query_params.get('max_price')
        min_area = request.query_params.get('min_area')
        max_area = request.query_params.get('max_area')

        if min_price:
            queryset = queryset.filter(expected_price__gte=min_price)
        if max_price:
            queryset = queryset.filter(expected_price__lte=max_price)
        if min_area:
            queryset = queryset.filter(built_up_area__gte=min_area)
        if max_area:
            queryset = queryset.filter(built_up_area__lte=max_area)

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response({'success': True, 'data': serializer.data})

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        property_obj = serializer.save()

        # Return detailed response
        detail_serializer = PropertyDetailSerializer(property_obj, context={'request': request})
        return Response({
            'success': True,
            'message': 'Property submitted for review.',
            'data': detail_serializer.data
        }, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        property_obj = serializer.save()
        detail_serializer = PropertyDetailSerializer(property_obj, context={'request': request})
        return Response({
            'success': True,
            'message': 'Property updated successfully.',
            'data': detail_serializer.data
        })

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({
            'success': True,
            'message': 'Property deleted successfully.'
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def pending_approvals(self, request):
        """Get properties pending admin approval."""
        queryset = self.get_queryset().filter(status=PropertyStatus.PENDING)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def approved_properties(self, request):
        """Get approved but not yet published properties."""
        queryset = self.get_queryset().filter(status=PropertyStatus.APPROVED)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def published_properties(self, request):
        """Get published properties."""
        queryset = self.get_queryset().filter(status=PropertyStatus.PUBLISHED)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def statistics(self, request):
        """Get property statistics for admin dashboard."""
        from django.db.models import Count, Sum, Avg

        total = Property.objects.count()
        pending = Property.objects.filter(status=PropertyStatus.PENDING).count()
        approved = Property.objects.filter(status=PropertyStatus.APPROVED).count()
        published = Property.objects.filter(status=PropertyStatus.PUBLISHED).count()
        rejected = Property.objects.filter(status=PropertyStatus.REJECTED).count()
        draft = Property.objects.filter(status=PropertyStatus.DRAFT).count()

        by_category = Property.objects.values('category').annotate(count=Count('id')).order_by('-count')
        by_type = Property.objects.values('property_type').annotate(count=Count('id')).order_by('-count')
        by_city = Property.objects.values('city').annotate(count=Count('id')).order_by('-count')[:10]

        total_value = Property.objects.filter(status=PropertyStatus.PUBLISHED).aggregate(
            total=Sum('expected_price'),
            avg=Avg('expected_price')
        )

        return Response({
            'success': True,
            'data': {
                'total': total,
                'pending': pending,
                'approved': approved,
                'published': published,
                'rejected': rejected,
                'draft': draft,
                'by_category': list(by_category),
                'by_type': list(by_type),
                'by_city': list(by_city),
                'total_value': total_value,
            }
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def admin_action(self, request, pk=None):
        """Perform admin action on property."""
        property_obj = self.get_object()
        serializer = PropertyAdminActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        notes = serializer.validated_data.get('notes', '')
        rejection_reason = serializer.validated_data.get('rejection_reason', '')

        old_status = property_obj.status
        old_availability = property_obj.availability

        if action == 'approve':
            if property_obj.status != PropertyStatus.PENDING:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Only pending properties can be approved.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            property_obj.status = PropertyStatus.APPROVED
            property_obj.approved_by = request.user
            property_obj.approved_at = timezone.now()
            property_obj.is_verified = True
            property_obj.save()
            message = 'Property approved.'

        elif action == 'reject':
            if property_obj.status not in [PropertyStatus.PENDING, PropertyStatus.DRAFT]:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Only pending or draft properties can be rejected.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            property_obj.status = PropertyStatus.REJECTED
            property_obj.rejection_reason = rejection_reason or notes
            property_obj.save()
            message = 'Property rejected.'

        elif action == 'publish':
            if property_obj.status not in [PropertyStatus.APPROVED, PropertyStatus.UNPUBLISHED]:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Only approved or unpublished properties can be published.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            property_obj.status = PropertyStatus.PUBLISHED
            property_obj.published_at = timezone.now()
            property_obj.availability = PropertyAvailability.AVAILABLE
            property_obj.save()
            message = 'Property published.'

        elif action == 'unpublish':
            if property_obj.status != PropertyStatus.PUBLISHED:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Only published properties can be unpublished.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            property_obj.status = PropertyStatus.UNPUBLISHED
            property_obj.unpublished_at = timezone.now()
            property_obj.save()
            message = 'Property unpublished.'

        elif action == 'feature':
            property_obj.is_featured = True
            property_obj.save()
            message = 'Property marked as featured.'

        elif action == 'unfeature':
            property_obj.is_featured = False
            property_obj.save()
            message = 'Property unmarked as featured.'

        elif action == 'set_availability':
            new_availability = serializer.validated_data.get('availability')
            if not new_availability:
                return Response({
                    'success': False,
                    'error': {'code': 400, 'message': 'Availability value is required.'}
                }, status=status.HTTP_400_BAD_REQUEST)
            property_obj.availability = new_availability
            property_obj.save()
            message = f'Property availability updated to {new_availability}.'

        # Create status history
        PropertyStatusHistory.objects.create(
            property=property_obj,
            old_status=old_status,
            new_status=property_obj.status,
            old_availability=old_availability,
            new_availability=property_obj.availability,
            changed_by=request.user,
            notes=notes
        )

        detail_serializer = PropertyDetailSerializer(property_obj, context={'request': request})
        return Response({
            'success': True,
            'message': message,
            'data': detail_serializer.data
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def increment_enquiry(self, request, pk=None):
        """Increment enquiry count (called when enquiry is submitted)."""
        property_obj = self.get_object()
        Property.objects.filter(pk=property_obj.pk).update(enquiries_count=F('enquiries_count') + 1)
        return Response({'success': True, 'message': 'Enquiry count updated.'})


class PropertyImageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for property images.
    """
    queryset = PropertyImage.objects.select_related('property')
    serializer_class = PropertyImageSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if user.is_admin_user:
            return PropertyImage.objects.select_related('property')
        return PropertyImage.objects.filter(property__owner=user)

    def perform_create(self, serializer):
        property_id = self.request.data.get('property')
        if not property_id:
            raise serializers.ValidationError({'property': 'Property ID is required.'})

        try:
            property_obj = Property.objects.get(id=property_id)
        except Property.DoesNotExist:
            raise serializers.ValidationError({'property': 'Property not found.'})

        # Check permission
        if not self.request.user.is_admin_user and property_obj.owner != self.request.user:
            raise permissions.PermissionDenied('You do not own this property.')

        # Set as primary if first image
        is_primary = not property_obj.images.filter(is_primary=True).exists()
        order = property_obj.images.count()

        serializer.save(property=property_obj, is_primary=is_primary, order=order)