"""
Views for the enquiries app.
"""
from rest_framework import status, viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Count
from django.utils import timezone
from .models import PropertyEnquiry, PropertyVisit, EnquiryNote, EnquiryStatus
from .serializers import (
    PropertyEnquiryCreateSerializer,
    PropertyEnquirySerializer,
    PropertyEnquiryUpdateSerializer,
    PropertyVisitSerializer,
    PropertyVisitCreateSerializer,
    PropertyVisitUpdateSerializer,
    EnquiryNoteSerializer,
)
from .permissions import CanManageEnquiry, CanViewEnquiry
from accounts.permissions import IsAdminUser, IsOwnerUser
from properties.models import Property


class PropertyEnquiryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for property enquiries.
    """
    queryset = PropertyEnquiry.objects.select_related('property', 'customer_user', 'assigned_to').prefetch_related('visit', 'notes')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, CanViewEnquiry]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'status': ['exact'],
        'source': ['exact'],
        'property': ['exact'],
        'assigned_to': ['exact'],
        'created_at': ['gte', 'lte'],
    }
    search_fields = ['enquiry_id', 'customer_name', 'customer_email', 'customer_phone', 'message']
    ordering_fields = ['created_at', 'status', 'last_contacted_at']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return PropertyEnquiryCreateSerializer
        if self.action in ['update', 'partial_update']:
            return PropertyEnquiryUpdateSerializer
        return PropertyEnquirySerializer

    def get_queryset(self):
        user = self.request.user
        queryset = PropertyEnquiry.objects.select_related('property', 'customer_user', 'assigned_to').prefetch_related('visit', 'notes')

        # Public users can only create, not list
        if not user.is_authenticated:
            return queryset.none()

        # Admin sees all enquiries
        if user.is_admin_user:
            return queryset

        # Owner sees enquiries for their properties
        if user.is_owner:
            return queryset.filter(property__owner=user)

        # Customer sees their own enquiries
        if user.is_customer:
            return queryset.filter(customer_user=user)

        return queryset.none()

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]  # Public can create enquiries
        if self.action in ['update', 'partial_update', 'destroy', 'statistics', 'assign', 'bulk_update_status']:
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
        detail_serializer = PropertyEnquirySerializer(instance, context={'request': request})
        return Response({
            'success': True,
            'message': 'Enquiry updated successfully.',
            'data': detail_serializer.data
        })

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        enquiry = serializer.save()

        # Return success response with enquiry details
        detail_serializer = PropertyEnquirySerializer(enquiry, context={'request': request})
        return Response({
            'success': True,
            'message': 'Enquiry submitted successfully. Our team will contact you soon.',
            'data': detail_serializer.data
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def statistics(self, request):
        """Get enquiry statistics for admin dashboard."""
        total = PropertyEnquiry.objects.count()
        new = PropertyEnquiry.objects.filter(status=EnquiryStatus.NEW).count()
        contacted = PropertyEnquiry.objects.filter(status=EnquiryStatus.CONTACTED).count()
        site_visit = PropertyEnquiry.objects.filter(status=EnquiryStatus.SITE_VISIT_SCHEDULED).count()
        negotiation = PropertyEnquiry.objects.filter(status=EnquiryStatus.NEGOTIATION).count()
        converted = PropertyEnquiry.objects.filter(status=EnquiryStatus.CONVERTED).count()
        closed = PropertyEnquiry.objects.filter(status=EnquiryStatus.CLOSED).count()

        by_source = PropertyEnquiry.objects.values('source').annotate(count=Count('id')).order_by('-count')
        by_property = PropertyEnquiry.objects.values('property__title', 'property__property_id').annotate(count=Count('id')).order_by('-count')[:10]

        # Recent enquiries (last 30 days)
        from datetime import timedelta
        thirty_days_ago = timezone.now() - timedelta(days=30)
        recent = PropertyEnquiry.objects.filter(created_at__gte=thirty_days_ago).count()

        return Response({
            'success': True,
            'data': {
                'total': total,
                'new': new,
                'contacted': contacted,
                'site_visit_scheduled': site_visit,
                'negotiation': negotiation,
                'converted': converted,
                'closed': closed,
                'recent_30_days': recent,
                'by_source': list(by_source),
                'top_properties': list(by_property),
            }
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def assign(self, request, pk=None):
        """Assign enquiry to admin user."""
        enquiry = self.get_object()
        admin_id = request.data.get('admin_id')

        if not admin_id:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Admin ID is required.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        from accounts.models import User
        try:
            admin_user = User.objects.get(id=admin_id, role=User.Role.ADMIN)
        except User.DoesNotExist:
            return Response({
                'success': False,
                'error': {'code': 404, 'message': 'Admin user not found.'}
            }, status=status.HTTP_404_NOT_FOUND)

        enquiry.assigned_to = admin_user
        enquiry.assigned_at = timezone.now()
        enquiry.save(update_fields=['assigned_to', 'assigned_at'])

        serializer = self.get_serializer(enquiry)
        return Response({
            'success': True,
            'message': f'Enquiry assigned to {admin_user.get_full_name()}.',
            'data': serializer.data
        })

    @action(detail=False, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def bulk_update_status(self, request):
        """Bulk update enquiry status."""
        enquiry_ids = request.data.get('enquiry_ids', [])
        new_status = request.data.get('status')

        if not enquiry_ids or not new_status:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Enquiry IDs and status are required.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        if new_status not in EnquiryStatus.values:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Invalid status.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        updated = PropertyEnquiry.objects.filter(id__in=enquiry_ids).update(status=new_status)

        return Response({
            'success': True,
            'message': f'{updated} enquiries updated to {new_status}.',
            'data': {'updated_count': updated}
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def add_note(self, request, pk=None):
        """Add internal note to enquiry (admin only)."""
        if not request.user.is_admin_user:
            return Response({
                'success': False,
                'error': {'code': 403, 'message': 'Only admins can add notes.'}
            }, status=status.HTTP_403_FORBIDDEN)

        enquiry = self.get_object()
        serializer = EnquiryNoteSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save(enquiry=enquiry)

        return Response({
            'success': True,
            'message': 'Note added.',
            'data': serializer.data
        }, status=status.HTTP_201_CREATED)


class PropertyVisitViewSet(viewsets.ModelViewSet):
    """
    ViewSet for property visits.
    """
    queryset = PropertyVisit.objects.select_related('enquiry', 'enquiry__property', 'representative')
    permission_classes = [permissions.IsAuthenticated, CanManageEnquiry]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = {
        'status': ['exact'],
        'scheduled_date': ['gte', 'lte'],
        'representative': ['exact'],
    }
    ordering_fields = ['scheduled_date', 'scheduled_time', 'created_at']
    ordering = ['-scheduled_date', '-scheduled_time']

    def get_serializer_class(self):
        if self.action == 'create':
            return PropertyVisitCreateSerializer
        if self.action in ['update', 'partial_update']:
            return PropertyVisitUpdateSerializer
        return PropertyVisitSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = PropertyVisit.objects.select_related('enquiry', 'enquiry__property', 'representative')

        if user.is_admin_user:
            return queryset

        if user.is_owner:
            return queryset.filter(enquiry__property__owner=user)

        if user.is_customer:
            return queryset.filter(enquiry__customer_user=user)

        return queryset.none()

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'confirm', 'complete']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        visit = serializer.save()
        detail_serializer = PropertyVisitSerializer(visit, context={'request': request})
        return Response({
            'success': True,
            'message': 'Property visit scheduled successfully.',
            'data': detail_serializer.data
        }, status=status.HTTP_201_CREATED)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return Response({'success': True, 'data': self.get_serializer(instance).data})

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def confirm(self, request, pk=None):
        """Confirm a scheduled visit."""
        visit = self.get_object()

        if visit.status != PropertyVisit.VisitStatus.SCHEDULED:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Only scheduled visits can be confirmed.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        visit.status = PropertyVisit.VisitStatus.CONFIRMED
        visit.save(update_fields=['status'])

        serializer = self.get_serializer(visit)
        return Response({
            'success': True,
            'message': 'Visit confirmed.',
            'data': serializer.data
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, CanManageEnquiry])
    def cancel(self, request, pk=None):
        """Cancel a visit."""
        visit = self.get_object()
        reason = request.data.get('reason', '')

        if visit.status in [PropertyVisit.VisitStatus.COMPLETED, PropertyVisit.VisitStatus.CANCELLED]:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Cannot cancel completed or already cancelled visit.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        visit.status = PropertyVisit.VisitStatus.CANCELLED
        visit.representative_notes = f"Cancelled: {reason}" if reason else "Cancelled"
        visit.save(update_fields=['status', 'representative_notes'])

        # Update enquiry status back
        enquiry = visit.enquiry
        if enquiry.status == EnquiryStatus.SITE_VISIT_SCHEDULED:
            enquiry.status = EnquiryStatus.CONTACTED
            enquiry.save(update_fields=['status'])

        serializer = self.get_serializer(visit)
        return Response({
            'success': True,
            'message': 'Visit cancelled.',
            'data': serializer.data
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminUser])
    def complete(self, request, pk=None):
        """Mark visit as completed."""
        visit = self.get_object()

        if visit.status != PropertyVisit.VisitStatus.CONFIRMED:
            return Response({
                'success': False,
                'error': {'code': 400, 'message': 'Only confirmed visits can be completed.'}
            }, status=status.HTTP_400_BAD_REQUEST)

        visit.status = PropertyVisit.VisitStatus.COMPLETED
        visit.completed_at = timezone.now()
        visit.representative_notes = request.data.get('notes', '')
        visit.feedback = request.data.get('feedback', '')
        visit.rating = request.data.get('rating')
        visit.save(update_fields=['status', 'completed_at', 'representative_notes', 'feedback', 'rating'])

        # Update enquiry status
        enquiry = visit.enquiry
        if enquiry.status == EnquiryStatus.SITE_VISIT_SCHEDULED:
            enquiry.status = EnquiryStatus.NEGOTIATION
            enquiry.save(update_fields=['status'])

        serializer = self.get_serializer(visit)
        return Response({
            'success': True,
            'message': 'Visit marked as completed.',
            'data': serializer.data
        })


class EnquiryNoteViewSet(viewsets.ModelViewSet):
    """
    ViewSet for enquiry notes (admin only).
    """
    queryset = EnquiryNote.objects.select_related('enquiry', 'author')
    serializer_class = EnquiryNoteSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        return EnquiryNote.objects.filter(enquiry_id=self.kwargs.get('enquiry_pk'))

    def perform_create(self, serializer):
        enquiry_id = self.kwargs.get('enquiry_pk')
        enquiry = PropertyEnquiry.objects.get(id=enquiry_id)
        serializer.save(enquiry=enquiry, author=self.request.user)