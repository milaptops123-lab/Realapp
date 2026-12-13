"""
Serializers for the enquiries app.
"""
from rest_framework import serializers
from django.utils import timezone
from .models import PropertyEnquiry, PropertyVisit, EnquiryNote, EnquiryStatus, EnquirySource
from properties.models import Property
from properties.serializers import PropertyListSerializer
from accounts.serializers import UserSerializer


class PropertyEnquiryCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating enquiries (public)."""
    property_id = serializers.UUIDField(write_only=True)
    preferred_visit_date = serializers.DateField(required=False, allow_null=True)
    preferred_visit_time = serializers.TimeField(required=False, allow_null=True)

    class Meta:
        model = PropertyEnquiry
        fields = [
            'property_id', 'customer_name', 'customer_phone', 'customer_email',
            'message', 'preferred_visit_date', 'preferred_visit_time', 'source'
        ]

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, 'copy') else dict(data)
        if mutable.get('preferred_visit_date') == '':
            mutable['preferred_visit_date'] = None
        if mutable.get('preferred_visit_time') == '':
            mutable['preferred_visit_time'] = None
        return super().to_internal_value(mutable)

    def validate_property_id(self, value):
        try:
            property_obj = Property.objects.get(id=value)
        except Property.DoesNotExist:
            raise serializers.ValidationError('Property not found.')

        if not property_obj.is_publicly_visible:
            raise serializers.ValidationError('This property is not available for enquiries.')

        return value

    def validate_customer_phone(self, value):
        # Basic phone validation
        import re
        if not re.match(r'^[\+]?[0-9\s\-\(\)]{10,}$', value):
            raise serializers.ValidationError('Invalid phone number format.')
        return value

    def create(self, validated_data):
        property_id = validated_data.pop('property_id')
        property_obj = Property.objects.get(id=property_id)

        # Check if user is authenticated and link to user
        request = self.context.get('request')
        customer_user = None
        if request and request.user.is_authenticated and request.user.is_customer:
            customer_user = request.user
            # Pre-fill from user profile if not provided
            validated_data.setdefault('customer_name', request.user.get_full_name() or request.user.username)
            validated_data.setdefault('customer_email', request.user.email)
            validated_data.setdefault('customer_phone', request.user.phone)

        enquiry = PropertyEnquiry.objects.create(
            property=property_obj,
            customer_user=customer_user,
            **validated_data
        )

        # Increment property enquiry count
        property_obj.enquiries_count = property_obj.enquiries.count()
        property_obj.save(update_fields=['enquiries_count'])

        return enquiry


class PropertyEnquirySerializer(serializers.ModelSerializer):
    """Serializer for property enquiries (admin/owner/customer view)."""
    property = PropertyListSerializer(read_only=True)
    customer_user = UserSerializer(read_only=True)
    assigned_to = serializers.SerializerMethodField()
    admin_notes = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    source_display = serializers.CharField(source='get_source_display', read_only=True)
    visit = serializers.SerializerMethodField()

    class Meta:
        model = PropertyEnquiry
        fields = [
            'id', 'enquiry_id', 'property', 'customer_name', 'customer_phone',
            'customer_email', 'customer_user', 'message', 'preferred_visit_date',
            'preferred_visit_time', 'source', 'source_display', 'status',
            'status_display', 'assigned_to', 'assigned_at', 'admin_notes',
            'follow_up_date', 'last_contacted_at', 'visit', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'enquiry_id', 'property', 'customer_user', 'created_at', 'updated_at'
        ]

    def _is_admin(self):
        request = self.context.get('request')
        return bool(request and request.user.is_authenticated and request.user.is_admin_user)

    def get_assigned_to(self, obj):
        if self._is_admin() and obj.assigned_to:
            return UserSerializer(obj.assigned_to, context=self.context).data
        return None

    def get_admin_notes(self, obj):
        if self._is_admin():
            return obj.admin_notes
        return ''

    def get_visit(self, obj):
        if hasattr(obj, 'visit'):
            return PropertyVisitSerializer(obj.visit, context=self.context).data
        return None


class PropertyEnquiryUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating enquiry status (admin only)."""

    class Meta:
        model = PropertyEnquiry
        fields = ['status', 'assigned_to', 'admin_notes', 'follow_up_date']

    def update(self, instance, validated_data):
        old_status = instance.status
        instance = super().update(instance, validated_data)

        # Update last_contacted_at when status changes to contacted
        if instance.status == EnquiryStatus.CONTACTED and old_status != EnquiryStatus.CONTACTED:
            instance.last_contacted_at = timezone.now()
            instance.save(update_fields=['last_contacted_at'])

        # Update assigned_at when assigned_to changes
        if 'assigned_to' in validated_data and validated_data['assigned_to']:
            instance.assigned_at = timezone.now()
            instance.save(update_fields=['assigned_at'])

        return instance


class PropertyVisitSerializer(serializers.ModelSerializer):
    """Serializer for property visits."""
    enquiry_id = serializers.CharField(source='enquiry.enquiry_id', read_only=True)
    property_title = serializers.CharField(source='enquiry.property.title', read_only=True)
    representative = UserSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = PropertyVisit
        fields = [
            'id', 'visit_id', 'enquiry', 'enquiry_id', 'property_title',
            'scheduled_date', 'scheduled_time', 'duration_minutes',
            'customer_name', 'customer_phone', 'customer_email',
            'additional_attendees', 'representative', 'status',
            'status_display', 'customer_notes', 'representative_notes',
            'feedback', 'rating', 'created_at', 'updated_at', 'completed_at'
        ]
        read_only_fields = ['id', 'visit_id', 'enquiry', 'created_at', 'updated_at', 'completed_at']


class PropertyVisitCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating property visits (from enquiry)."""
    enquiry_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = PropertyVisit
        fields = [
            'enquiry_id', 'scheduled_date', 'scheduled_time', 'duration_minutes',
            'customer_name', 'customer_phone', 'customer_email',
            'additional_attendees', 'customer_notes'
        ]

    def validate_enquiry_id(self, value):
        try:
            enquiry = PropertyEnquiry.objects.get(id=value)
        except PropertyEnquiry.DoesNotExist:
            raise serializers.ValidationError('Enquiry not found.')

        if hasattr(enquiry, 'visit'):
            raise serializers.ValidationError('Visit already scheduled for this enquiry.')

        return value

    def create(self, validated_data):
        enquiry_id = validated_data.pop('enquiry_id')
        enquiry = PropertyEnquiry.objects.get(id=enquiry_id)

        visit = PropertyVisit.objects.create(
            enquiry=enquiry,
            **validated_data
        )

        # Update enquiry status
        enquiry.status = EnquiryStatus.SITE_VISIT_SCHEDULED
        enquiry.save(update_fields=['status'])

        return visit


class PropertyVisitUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating property visits (admin/representative)."""

    class Meta:
        model = PropertyVisit
        fields = ['status', 'scheduled_date', 'scheduled_time', 'representative', 'representative_notes', 'feedback', 'rating']

    def update(self, instance, validated_data):
        old_status = instance.status
        instance = super().update(instance, validated_data)

        if instance.status == PropertyVisit.VisitStatus.COMPLETED and old_status != PropertyVisit.VisitStatus.COMPLETED:
            instance.completed_at = timezone.now()
            instance.save(update_fields=['completed_at'])

            # Update enquiry status
            enquiry = instance.enquiry
            if enquiry.status == EnquiryStatus.SITE_VISIT_SCHEDULED:
                enquiry.status = EnquiryStatus.NEGOTIATION
                enquiry.save(update_fields=['status'])

        return instance


class EnquiryNoteSerializer(serializers.ModelSerializer):
    """Serializer for enquiry notes (admin only)."""
    author = UserSerializer(read_only=True)

    class Meta:
        model = EnquiryNote
        fields = ['id', 'enquiry', 'author', 'note', 'is_internal', 'created_at']
        read_only_fields = ['id', 'enquiry', 'author', 'created_at']

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)


class EnquiryFilterSerializer(serializers.Serializer):
    """Serializer for enquiry filters."""
    status = serializers.ChoiceField(choices=EnquiryStatus.choices, required=False)
    source = serializers.ChoiceField(choices=EnquirySource.choices, required=False)
    property = serializers.UUIDField(required=False)
    assigned_to = serializers.UUIDField(required=False)
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)
    search = serializers.CharField(required=False)