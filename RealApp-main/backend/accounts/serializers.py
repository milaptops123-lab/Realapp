"""
Serializers for the accounts app.
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from .models import OwnerVerification

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    role = serializers.ChoiceField(
        choices=[
            (User.Role.CUSTOMER, 'Customer'),
            (User.Role.OWNER, 'Property Owner'),
        ],
        default=User.Role.CUSTOMER
    )

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'password', 'password_confirm',
            'first_name', 'last_name', 'phone', 'role',
            'company_name', 'address', 'city', 'state'
        ]
        read_only_fields = ['id']

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return email

    def validate_username(self, value):
        username = value.strip()
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return username

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({
                'password_confirm': 'Passwords do not match.'
            })
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class UserLoginSerializer(serializers.Serializer):
    """Serializer for user login."""
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'}
    )

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')

        if email and password:
            user = User.objects.filter(email__iexact=email.strip()).first()
            if user and user.check_password(password):
                if not user.is_active:
                    raise serializers.ValidationError('User account is disabled.')
                attrs['user'] = user
                return attrs
            raise serializers.ValidationError('Invalid credentials.')
        raise serializers.ValidationError('Email and password are required.')


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user profile."""
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    verification_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'phone', 'role', 'role_display', 'company_name',
            'address', 'city', 'state', 'is_verified',
            'verification_status', 'date_joined', 'last_login'
        ]
        read_only_fields = ['id', 'email', 'role', 'is_verified', 'date_joined', 'last_login']

    def get_verification_status(self, obj):
        if obj.is_owner and hasattr(obj, 'verification'):
            return obj.verification.status
        return None


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile."""

    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'phone',
            'company_name', 'address', 'city', 'state'
        ]


class AdminUserListSerializer(serializers.ModelSerializer):
    """Serializer for admin user listing."""
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    properties_count = serializers.SerializerMethodField()
    enquiries_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'phone', 'role', 'role_display', 'company_name',
            'address', 'city', 'state', 'is_verified', 'is_active',
            'date_joined', 'last_login', 'properties_count', 'enquiries_count'
        ]
        read_only_fields = fields

    def get_properties_count(self, obj):
        if obj.is_owner:
            return obj.properties.count()
        return 0

    def get_enquiries_count(self, obj):
        if obj.is_customer:
            return obj.enquiries.count()
        return 0


class OwnerVerificationSerializer(serializers.ModelSerializer):
    """Serializer for owner verification."""
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_company = serializers.CharField(source='user.company_name', read_only=True)
    user_phone = serializers.CharField(source='user.phone', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.get_full_name', read_only=True)

    class Meta:
        model = OwnerVerification
        fields = [
            'id', 'user', 'user_email', 'user_name', 'user_company', 'user_phone', 'status',
            'business_license', 'id_document', 'additional_documents',
            'admin_notes', 'reviewed_by', 'reviewed_by_name',
            'reviewed_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'status', 'admin_notes', 'reviewed_by', 'reviewed_at', 'created_at', 'updated_at']


class OwnerVerificationReviewSerializer(serializers.ModelSerializer):
    """Serializer for admin to review owner verification."""

    class Meta:
        model = OwnerVerification
        fields = ['status', 'admin_notes']

    def update(self, instance, validated_data):
        instance.status = validated_data.get('status', instance.status)
        instance.admin_notes = validated_data.get('admin_notes', instance.admin_notes)
        instance.reviewed_by = self.context['request'].user
        instance.reviewed_at = timezone.now()
        instance.save()

        # Update user's is_verified status
        if instance.status == OwnerVerification.VerificationStatus.APPROVED:
            instance.user.is_verified = True
        else:
            instance.user.is_verified = False
        instance.user.save(update_fields=['is_verified'])

        return instance


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for changing password."""
    old_password = serializers.CharField(required=True, style={'input_type': 'password'})
    new_password = serializers.CharField(required=True, style={'input_type': 'password'}, validators=[validate_password])
    new_password_confirm = serializers.CharField(required=True, style={'input_type': 'password'})

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': 'Passwords do not match.'})

        user = self.context['request'].user
        if not user.check_password(attrs['old_password']):
            raise serializers.ValidationError({'old_password': 'Current password is incorrect.'})

        return attrs

    def save(self):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()