"""
Serializers for the properties app.
"""
from rest_framework import serializers
from .models import Property, PropertyImage, Amenity, PropertyStatusHistory, PropertyCategory, PropertyType, PropertyStatus, PropertyAvailability
from accounts.serializers import UserSerializer


class AmenitySerializer(serializers.ModelSerializer):
    """Serializer for amenities."""

    class Meta:
        model = Amenity
        fields = ['id', 'name', 'icon']


class PropertyImageSerializer(serializers.ModelSerializer):
    """Serializer for property images."""
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = PropertyImage
        fields = ['id', 'image', 'image_url', 'caption', 'is_primary', 'order', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url if obj.image else None


class PropertyStatusHistorySerializer(serializers.ModelSerializer):
    """Serializer for property status history."""
    changed_by_name = serializers.CharField(source='changed_by.get_full_name', read_only=True)
    changed_by_email = serializers.EmailField(source='changed_by.email', read_only=True)

    class Meta:
        model = PropertyStatusHistory
        fields = [
            'id', 'old_status', 'new_status', 'old_availability', 'new_availability',
            'changed_by', 'changed_by_name', 'changed_by_email', 'notes', 'created_at'
        ]
        read_only_fields = fields


class PropertyListSerializer(serializers.ModelSerializer):
    """Serializer for property listings (optimized for lists)."""
    owner_name = serializers.SerializerMethodField()
    owner_email = serializers.SerializerMethodField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    property_type_display = serializers.CharField(source='get_property_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    availability_display = serializers.CharField(source='get_availability_display', read_only=True)
    primary_image = serializers.SerializerMethodField()
    amenities = AmenitySerializer(many=True, read_only=True)

    class Meta:
        model = Property
        fields = [
            'id', 'property_id', 'title', 'description', 'category', 'category_display',
            'property_type', 'property_type_display', 'expected_price', 'price_per_sqft',
            'location', 'city', 'state', 'built_up_area', 'land_area',
            'status', 'status_display', 'availability', 'availability_display',
            'is_featured', 'is_verified', 'owner_name', 'owner_email',
            'primary_image', 'amenities', 'views_count', 'enquiries_count',
            'rejection_reason', 'approved_at', 'unpublished_at',
            'created_at', 'updated_at', 'published_at'
        ]

    def _can_view_owner_details(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        return bool(
            user and user.is_authenticated and (user.is_admin_user or obj.owner_id == user.id)
        )

    def get_owner_name(self, obj):
        if self._can_view_owner_details(obj):
            return obj.owner.get_full_name() or obj.owner.username
        return None

    def get_owner_email(self, obj):
        if self._can_view_owner_details(obj):
            return obj.owner.email
        return None

    def get_primary_image(self, obj):
        primary = obj.images.filter(is_primary=True).first()
        if not primary:
            primary = obj.images.first()
        if primary:
            request = self.context.get('request')
            if request and primary.image:
                return request.build_absolute_uri(primary.image.url)
            return primary.image.url if primary.image else None
        return None


class PropertyDetailSerializer(serializers.ModelSerializer):
    """Serializer for property detail view."""
    owner = serializers.SerializerMethodField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    property_type_display = serializers.CharField(source='get_property_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    availability_display = serializers.CharField(source='get_availability_display', read_only=True)
    images = PropertyImageSerializer(many=True, read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)
    status_history = serializers.SerializerMethodField()
    approved_by_name = serializers.SerializerMethodField()
    rejection_reason = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            'id', 'property_id', 'title', 'description', 'category', 'category_display',
            'property_type', 'property_type_display', 'expected_price', 'price_per_sqft',
            'maintenance_charges', 'location', 'city', 'state', 'pincode',
            'latitude', 'longitude', 'built_up_area', 'land_area', 'carpet_area',
            'number_of_floors', 'floor_number', 'amenities', 'images',
            'status', 'status_display', 'availability', 'availability_display',
            'is_featured', 'is_verified', 'owner', 'approved_by', 'approved_by_name',
            'approved_at', 'rejection_reason', 'published_at', 'unpublished_at',
            'views_count', 'enquiries_count', 'status_history',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'property_id', 'owner', 'status', 'approved_by', 'approved_at',
            'rejection_reason', 'published_at', 'unpublished_at', 'views_count',
            'enquiries_count', 'created_at', 'updated_at'
        ]

    def _can_view_internal_details(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        return bool(
            user and user.is_authenticated and (user.is_admin_user or obj.owner_id == user.id)
        )

    def get_owner(self, obj):
        if self._can_view_internal_details(obj):
            return UserSerializer(obj.owner, context=self.context).data
        return None

    def get_status_history(self, obj):
        if self._can_view_internal_details(obj):
            return PropertyStatusHistorySerializer(obj.status_history.all(), many=True, context=self.context).data
        return []

    def get_approved_by_name(self, obj):
        if self._can_view_internal_details(obj) and obj.approved_by:
            return obj.approved_by.get_full_name()
        return None

    def get_rejection_reason(self, obj):
        if self._can_view_internal_details(obj):
            return obj.rejection_reason
        return ''


class PropertyCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating properties."""
    images = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False
    )
    amenities = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )
    amenity_names = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Property
        fields = [
            'title', 'description', 'category', 'property_type', 'expected_price',
            'price_per_sqft', 'maintenance_charges', 'location', 'city', 'state',
            'pincode', 'latitude', 'longitude', 'built_up_area', 'land_area',
            'carpet_area', 'number_of_floors', 'floor_number', 'amenities',
            'amenity_names', 'images'
        ]

    def validate_category(self, value):
        if value not in PropertyCategory.values:
            raise serializers.ValidationError('Invalid category.')
        return value

    def validate_property_type(self, value):
        if value not in PropertyType.values:
            raise serializers.ValidationError('Invalid property type.')
        return value

    def validate_expected_price(self, value):
        if value <= 0:
            raise serializers.ValidationError('Price must be greater than zero.')
        return value

    def validate_built_up_area(self, value):
        if value <= 0:
            raise serializers.ValidationError('Built-up area must be greater than zero.')
        return value

    def create(self, validated_data):
        images = validated_data.pop('images', [])
        amenity_ids = validated_data.pop('amenities', [])
        amenity_names = validated_data.pop('amenity_names', [])

        # Set owner to current user
        validated_data['owner'] = self.context['request'].user
        validated_data['status'] = PropertyStatus.PENDING

        property_obj = Property.objects.create(**validated_data)

        # Handle amenities
        if amenity_ids:
            property_obj.amenities.set(amenity_ids)

        # Handle new amenity names
        if amenity_names:
            for name in amenity_names:
                amenity, _ = Amenity.objects.get_or_create(name=name.strip())
                property_obj.amenities.add(amenity)

        # Handle images
        for idx, image in enumerate(images):
            PropertyImage.objects.create(
                property=property_obj,
                image=image,
                is_primary=(idx == 0),
                order=idx
            )

        # Create status history
        PropertyStatusHistory.objects.create(
            property=property_obj,
            new_status=PropertyStatus.PENDING,
            changed_by=self.context['request'].user,
            notes='Property submitted for review'
        )

        return property_obj


class PropertyUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating properties (owner can update draft/pending)."""
    images = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False
    )
    amenities = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )
    amenity_names = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False
    )
    delete_images = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Property
        fields = [
            'title', 'description', 'category', 'property_type', 'expected_price',
            'price_per_sqft', 'maintenance_charges', 'location', 'city', 'state',
            'pincode', 'latitude', 'longitude', 'built_up_area', 'land_area',
            'carpet_area', 'number_of_floors', 'floor_number', 'amenities',
            'amenity_names', 'images', 'delete_images'
        ]

    def update(self, instance, validated_data):
        images = validated_data.pop('images', [])
        amenity_ids = validated_data.pop('amenities', None)
        amenity_names = validated_data.pop('amenity_names', None)
        delete_images = validated_data.pop('delete_images', [])

        # Track status change
        old_status = instance.status

        # Update fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Resubmit rejected/draft property to pending review when edited by owner
        request = self.context.get('request')
        if request and request.user.is_owner and instance.status in [PropertyStatus.REJECTED, PropertyStatus.DRAFT]:
            instance.status = PropertyStatus.PENDING
            instance.rejection_reason = ''

        instance.save()

        # Handle amenities
        if amenity_ids is not None:
            instance.amenities.set(amenity_ids)
        elif amenity_names is not None:
            instance.amenities.clear()

        if amenity_names:
            for name in amenity_names:
                clean_name = name.strip()
                if clean_name:
                    amenity, _ = Amenity.objects.get_or_create(name=clean_name)
                    instance.amenities.add(amenity)

        # Delete images
        if delete_images:
            instance.images.filter(id__in=delete_images).delete()

        # Add new images
        for idx, image in enumerate(images):
            PropertyImage.objects.create(
                property=instance,
                image=image,
                is_primary=(idx == 0 and not instance.images.filter(is_primary=True).exists()),
                order=instance.images.count() + idx
            )

        # Create status history if status changed
        if old_status != instance.status:
            PropertyStatusHistory.objects.create(
                property=instance,
                old_status=old_status,
                new_status=instance.status,
                changed_by=self.context['request'].user,
                notes='Property updated and resubmitted by owner'
            )

        return instance


class PropertyAdminActionSerializer(serializers.Serializer):
    """Serializer for admin actions on properties."""
    action = serializers.ChoiceField(choices=[
        ('approve', 'Approve'),
        ('reject', 'Reject'),
        ('publish', 'Publish'),
        ('unpublish', 'Unpublish'),
        ('feature', 'Feature'),
        ('unfeature', 'Unfeature'),
        ('set_availability', 'Set Availability'),
    ])
    availability = serializers.ChoiceField(choices=PropertyAvailability.choices, required=False)
    notes = serializers.CharField(required=False, allow_blank=True)
    rejection_reason = serializers.CharField(required=False, allow_blank=True)


class PropertyFilterSerializer(serializers.Serializer):
    """Serializer for property search filters."""
    category = serializers.ChoiceField(choices=PropertyCategory.choices, required=False)
    property_type = serializers.ChoiceField(choices=PropertyType.choices, required=False)
    city = serializers.CharField(required=False)
    state = serializers.CharField(required=False)
    min_price = serializers.DecimalField(max_digits=15, decimal_places=2, required=False)
    max_price = serializers.DecimalField(max_digits=15, decimal_places=2, required=False)
    min_area = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    max_area = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    status = serializers.ChoiceField(choices=PropertyStatus.choices, required=False)
    availability = serializers.ChoiceField(choices=PropertyAvailability.choices, required=False)
    is_featured = serializers.BooleanField(required=False)
    search = serializers.CharField(required=False)
    ordering = serializers.ChoiceField(choices=[
        'created_at', '-created_at', 'expected_price', '-expected_price',
        'views_count', '-views_count', 'title', '-title'
    ], required=False)