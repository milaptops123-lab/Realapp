"""
Custom permissions for the properties app.
"""
from rest_framework import permissions
from .models import Property, PropertyStatus


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Allows read access to publicly visible properties, and full access to owner or admin users.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            if isinstance(obj, Property) and obj.is_publicly_visible:
                return True

        if not request.user or not request.user.is_authenticated:
            return False

        # Admin users have full access
        if request.user.is_admin_user:
            return True
        # Owner users can only access their own properties
        if isinstance(obj, Property):
            return obj.owner == request.user
        if hasattr(obj, 'property'):
            return obj.property.owner == request.user
        return False


class CanManageProperty(permissions.BasePermission):
    """
    Check if user can manage property (owner for draft/pending/rejected, admin for all).
    """

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if not isinstance(obj, Property):
            return False

        # Admin can manage all
        if request.user.is_admin_user:
            return True

        # Owner can manage their own draft/pending/rejected properties
        if obj.owner == request.user:
            return obj.status in [PropertyStatus.DRAFT, PropertyStatus.PENDING, PropertyStatus.REJECTED]

        return False


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Allows read access to all, write access only to admin.
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_authenticated and request.user.is_admin_user