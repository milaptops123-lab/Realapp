"""
Custom permissions for the enquiries app.
"""
from rest_framework import permissions
from .models import PropertyEnquiry, PropertyVisit
from accounts.permissions import IsAdminUser


class CanViewEnquiry(permissions.BasePermission):
    """
    Determine if user can view enquiry.
    - Admin: all enquiries
    - Owner: enquiries for their properties
    - Customer: their own enquiries
    - Public: cannot list, but can create
    """

    def has_permission(self, request, view):
        # Allow public creation
        if view.action == 'create':
            return True
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        if not isinstance(obj, PropertyEnquiry):
            return False

        # Admin can view all
        if request.user.is_admin_user:
            return True

        # Owner can view enquiries for their properties
        if request.user.is_owner and obj.property.owner == request.user:
            return True

        # Customer can view their own enquiries
        if request.user.is_customer and obj.customer_user == request.user:
            return True

        return False


class CanManageEnquiry(permissions.BasePermission):
    """
    Determine if user can manage enquiry/visit.
    - Admin: full access
    - Owner: read-only for their property enquiries
    - Customer: read-only for their own enquiries
    """

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # Admin has full access
        if request.user.is_admin_user:
            return True

        if isinstance(obj, PropertyEnquiry):
            # Owner can view enquiries for their properties
            if request.user.is_owner and obj.property.owner == request.user:
                return request.method in permissions.SAFE_METHODS
            # Customer can view their own
            if request.user.is_customer and obj.customer_user == request.user:
                return request.method in permissions.SAFE_METHODS

        if isinstance(obj, PropertyVisit):
            # Owner can view visits for their properties
            if request.user.is_owner and obj.enquiry.property.owner == request.user:
                return True  # Owner can manage visits for their properties
            # Customer can view their own visits
            if request.user.is_customer and obj.enquiry.customer_user == request.user:
                return request.method in permissions.SAFE_METHODS
            # Representative can manage their assigned visits
            if obj.representative == request.user:
                return True

        return False