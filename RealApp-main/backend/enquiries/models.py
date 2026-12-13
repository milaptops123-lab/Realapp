"""
Enquiry models for the commercial real estate platform.
"""
import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from properties.models import Property
from accounts.models import User


class EnquiryStatus(models.TextChoices):
    """Enquiry status choices."""
    NEW = 'new', _('New')
    CONTACTED = 'contacted', _('Contacted')
    SITE_VISIT_SCHEDULED = 'site_visit_scheduled', _('Site Visit Scheduled')
    NEGOTIATION = 'negotiation', _('Negotiation')
    CONVERTED = 'converted', _('Converted')
    CLOSED = 'closed', _('Closed')


class EnquirySource(models.TextChoices):
    """Enquiry source choices."""
    WEBSITE = 'website', _('Website')
    PHONE = 'phone', _('Phone')
    EMAIL = 'email', _('Email')
    WALK_IN = 'walk_in', _('Walk-in')
    REFERRAL = 'referral', _('Referral')
    OTHER = 'other', _('Other')


class PropertyEnquiry(models.Model):
    """Customer enquiries for properties."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    enquiry_id = models.CharField(_('enquiry ID'), max_length=20, unique=True, editable=False)

    # Property reference
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name='enquiries'
    )

    # Customer information (not linked to User model for public enquiries)
    customer_name = models.CharField(_('customer name'), max_length=255)
    customer_phone = models.CharField(_('customer phone'), max_length=20)
    customer_email = models.EmailField(_('customer email'))

    # Optional user link (if customer is registered)
    customer_user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='enquiries',
        limit_choices_to={'role': User.Role.CUSTOMER}
    )

    # Enquiry details
    message = models.TextField(_('message'))
    preferred_visit_date = models.DateField(_('preferred visit date'), null=True, blank=True)
    preferred_visit_time = models.TimeField(_('preferred visit time'), null=True, blank=True)
    source = models.CharField(
        _('source'),
        max_length=20,
        choices=EnquirySource.choices,
        default=EnquirySource.WEBSITE
    )

    # Status tracking
    status = models.CharField(
        _('status'),
        max_length=30,
        choices=EnquiryStatus.choices,
        default=EnquiryStatus.NEW
    )

    # Admin assignment
    assigned_to = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_enquiries',
        limit_choices_to={'role': User.Role.ADMIN}
    )
    assigned_at = models.DateTimeField(_('assigned at'), null=True, blank=True)

    # Admin notes
    admin_notes = models.TextField(_('admin notes'), blank=True)

    # Follow-up
    follow_up_date = models.DateTimeField(_('follow up date'), null=True, blank=True)
    last_contacted_at = models.DateTimeField(_('last contacted at'), null=True, blank=True)

    # Timestamps
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    class Meta:
        db_table = 'property_enquiries'
        verbose_name = _('property enquiry')
        verbose_name_plural = _('property enquiries')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['property', 'status']),
            models.Index(fields=['customer_email']),
            models.Index(fields=['customer_phone']),
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['assigned_to', 'status']),
        ]

    def __str__(self):
        return f"{self.enquiry_id} - {self.property.title} - {self.customer_name}"

    def save(self, *args, **kwargs):
        # Generate enquiry ID if not set
        if not self.enquiry_id:
            count = PropertyEnquiry.objects.count() + 1
            candidate = f"ENQ-{count:06d}"
            while PropertyEnquiry.objects.filter(enquiry_id=candidate).exists():
                count += 1
                candidate = f"ENQ-{count:06d}"
            self.enquiry_id = candidate
        super().save(*args, **kwargs)


class PropertyVisit(models.Model):
    """Scheduled property visits."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    visit_id = models.CharField(_('visit ID'), max_length=20, unique=True, editable=False)

    enquiry = models.OneToOneField(
        PropertyEnquiry,
        on_delete=models.CASCADE,
        related_name='visit'
    )

    # Visit details
    scheduled_date = models.DateField(_('scheduled date'))
    scheduled_time = models.TimeField(_('scheduled time'))
    duration_minutes = models.PositiveIntegerField(_('duration (minutes)'), default=60)

    # Attendees
    customer_name = models.CharField(_('customer name'), max_length=255)
    customer_phone = models.CharField(_('customer phone'), max_length=20)
    customer_email = models.EmailField(_('customer email'))
    additional_attendees = models.PositiveIntegerField(_('additional attendees'), default=0)

    # Property representative
    representative = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='property_visits',
        limit_choices_to={'role__in': [User.Role.ADMIN, User.Role.OWNER]}
    )

    # Status
    class VisitStatus(models.TextChoices):
        SCHEDULED = 'scheduled', _('Scheduled')
        CONFIRMED = 'confirmed', _('Confirmed')
        COMPLETED = 'completed', _('Completed')
        CANCELLED = 'cancelled', _('Cancelled')
        NO_SHOW = 'no_show', _('No Show')
        RESCHEDULED = 'rescheduled', _('Rescheduled')

    status = models.CharField(
        _('status'),
        max_length=20,
        choices=VisitStatus.choices,
        default=VisitStatus.SCHEDULED
    )

    # Notes
    customer_notes = models.TextField(_('customer notes'), blank=True)
    representative_notes = models.TextField(_('representative notes'), blank=True)
    feedback = models.TextField(_('feedback'), blank=True)
    rating = models.PositiveIntegerField(_('rating'), null=True, blank=True, help_text='1-5 rating')

    # Timestamps
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)
    completed_at = models.DateTimeField(_('completed at'), null=True, blank=True)

    class Meta:
        db_table = 'property_visits'
        verbose_name = _('property visit')
        verbose_name_plural = _('property visits')
        ordering = ['-scheduled_date', '-scheduled_time']
        indexes = [
            models.Index(fields=['scheduled_date', 'status']),
            models.Index(fields=['representative', 'status']),
        ]

    def __str__(self):
        return f"{self.visit_id} - {self.enquiry.property.title} - {self.scheduled_date}"

    def save(self, *args, **kwargs):
        if not self.visit_id:
            count = PropertyVisit.objects.count() + 1
            candidate = f"VIS-{count:06d}"
            while PropertyVisit.objects.filter(visit_id=candidate).exists():
                count += 1
                candidate = f"VIS-{count:06d}"
            self.visit_id = candidate
        super().save(*args, **kwargs)


class EnquiryNote(models.Model):
    """Internal notes for enquiries (admin only)."""
    enquiry = models.ForeignKey(
        PropertyEnquiry,
        on_delete=models.CASCADE,
        related_name='notes'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='enquiry_notes',
        limit_choices_to={'role': User.Role.ADMIN}
    )
    note = models.TextField(_('note'))
    is_internal = models.BooleanField(_('internal'), default=True)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)

    class Meta:
        db_table = 'enquiry_notes'
        verbose_name = _('enquiry note')
        verbose_name_plural = _('enquiry notes')
        ordering = ['-created_at']

    def __str__(self):
        return f"Note by {self.author} on {self.enquiry.enquiry_id}"