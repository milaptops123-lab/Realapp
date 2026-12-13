"""
Custom permissions for the accounts app.
"""
from rest_framework import permissions


class IsAdminUser(permissions.BasePermission):
    """
    Allows access only to admin users.
    """

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.is_admin_user


class IsOwnerUser(permissions.BasePermission):
    """
    Allows access only to property owners.
    """

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.is_owner


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Allows access to owner of the object or admin users.
    """

    def has_object_permission(self, request, view, obj):
        # Admin users have full access
        if request.user.is_admin_user:
            return True
        # Owner users can only access their own objects
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'owner'):
            return obj.owner == request.user
        return False


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Allows read access to all authenticated users, write access only to owner or admin.
    """

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # Read permissions for all authenticated users
        if request.method in permissions.SAFE_METHODS:
            return True
        # Write permissions only for owner or admin
        if request.user.is_admin_user:
            return True
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'owner'):
            return obj.owner == request.user
        return False


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Allows read access to all, write access only to admin.
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_authenticated and request.user.is_admin_user