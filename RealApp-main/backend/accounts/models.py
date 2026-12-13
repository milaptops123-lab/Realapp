"""
User models for the commercial real estate platform.
"""
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _


class User(AbstractUser):
    """
    Custom User model with role-based access control.
    Roles: admin, owner, customer
    """

    class Role(models.TextChoices):
        ADMIN = 'admin', _('Administrator')
        OWNER = 'owner', _('Property Owner')
        CUSTOMER = 'customer', _('Customer')

    email = models.EmailField(_('email address'), unique=True)
    role = models.CharField(
        _('role'),
        max_length=20,
        choices=Role.choices,
        default=Role.CUSTOMER,
    )
    phone = models.CharField(_('phone number'), max_length=20, blank=True)
    company_name = models.CharField(_('company name'), max_length=255, blank=True)
    address = models.TextField(_('address'), blank=True)
    city = models.CharField(_('city'), max_length=100, blank=True)
    state = models.CharField(_('state'), max_length=100, blank=True)
    is_verified = models.BooleanField(_('verified'), default=False)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        db_table = 'users'
        verbose_name = _('user')
        verbose_name_plural = _('users')
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
            models.Index(fields=['is_verified']),
        ]

    def __str__(self):
        return f"{self.email} ({self.get_role_display()})"

    @property
    def is_admin_user(self):
        return self.role == self.Role.ADMIN or self.is_superuser

    @property
    def is_owner(self):
        return self.role == self.Role.OWNER

    @property
    def is_customer(self):
        return self.role == self.Role.CUSTOMER


class OwnerVerification(models.Model):
    """
    Model to track owner verification documents and status.
    """

    class VerificationStatus(models.TextChoices):
        PENDING = 'pending', _('Pending')
        APPROVED = 'approved', _('Approved')
        REJECTED = 'rejected', _('Rejected')

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='verification',
        limit_choices_to={'role': User.Role.OWNER}
    )
    status = models.CharField(
        _('status'),
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING
    )
    business_license = models.FileField(
        _('business license'),
        upload_to='verifications/licenses/',
        blank=True,
        null=True
    )
    id_document = models.FileField(
        _('ID document'),
        upload_to='verifications/ids/',
        blank=True,
        null=True
    )
    additional_documents = models.FileField(
        _('additional documents'),
        upload_to='verifications/additional/',
        blank=True,
        null=True
    )
    admin_notes = models.TextField(_('admin notes'), blank=True)
    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_verifications',
        limit_choices_to={'role': User.Role.ADMIN}
    )
    reviewed_at = models.DateTimeField(_('reviewed at'), null=True, blank=True)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    class Meta:
        db_table = 'owner_verifications'
        verbose_name = _('owner verification')
        verbose_name_plural = _('owner verifications')

    def __str__(self):
        return f"Verification for {self.user.email} - {self.get_status_display()}"