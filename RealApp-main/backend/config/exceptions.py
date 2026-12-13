"""
Custom exception handlers for the API.
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError


def custom_exception_handler(exc, context):
    """
    Custom exception handler that provides consistent error responses.
    """
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)

    if response is not None:
        # Standardize the error response format
        error_data = {
            'success': False,
            'error': {
                'code': response.status_code,
                'message': 'An error occurred',
                'details': response.data,
            }
        }

        # Handle specific error types
        if response.status_code == status.HTTP_400_BAD_REQUEST:
            error_data['error']['message'] = 'Validation error'
        elif response.status_code == status.HTTP_401_UNAUTHORIZED:
            error_data['error']['message'] = 'Authentication required'
        elif response.status_code == status.HTTP_403_FORBIDDEN:
            error_data['error']['message'] = 'Permission denied'
        elif response.status_code == status.HTTP_404_NOT_FOUND:
            error_data['error']['message'] = 'Resource not found'
        elif response.status_code >= 500:
            error_data['error']['message'] = 'Server error'

        response.data = error_data

    # Handle Django ValidationError
    elif isinstance(exc, DjangoValidationError):
        return Response({
            'success': False,
            'error': {
                'code': status.HTTP_400_BAD_REQUEST,
                'message': 'Validation error',
                'details': exc.message_dict if hasattr(exc, 'message_dict') else str(exc),
            }
        }, status=status.HTTP_400_BAD_REQUEST)

    # Handle IntegrityError (e.g., unique constraint violations)
    elif isinstance(exc, IntegrityError):
        return Response({
            'success': False,
            'error': {
                'code': status.HTTP_400_BAD_REQUEST,
                'message': 'Data integrity error',
                'details': str(exc),
            }
        }, status=status.HTTP_400_BAD_REQUEST)

    return response