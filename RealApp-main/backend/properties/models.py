"""
Property models for the commercial real estate platform.
"""
import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from accounts.models import User


class PropertyCategory(models.TextChoices):
    """Property category choices."""
    COMMERCIAL_SHOP = 'commercial_shop', _('Commercial Shop')
    OFFICE_SPACE = 'office_space', _('Office Space')
    WAREHOUSE = 'warehouse', _('Warehouse')
    INDUSTRIAL = 'industrial', _('Industrial Property')
    SHOWROOM = 'showroom', _('Showroom')
    COMMERCIAL_BUILDING = 'commercial_building', _('Commercial Building')
    COMMERCIAL_LAND = 'commercial_land', _('Commercial Land')


class PropertyType(models.TextChoices):
    """Property transaction type choices."""
    SALE = 'sale', _('For Sale')
    RENT = 'rent', _('For Rent')


class PropertyStatus(models.TextChoices):
    """Property approval status choices."""
    DRAFT = 'draft', _('Draft')
    PENDING = 'pending', _('Pending Review')
    APPROVED = 'approved', _('Approved')
    REJECTED = 'rejected', _('Rejected')
    PUBLISHED = 'published', _('Published')
    UNPUBLISHED = 'unpublished', _('Unpublished')


class PropertyAvailability(models.TextChoices):
    """Property availability choices."""
    AVAILABLE = 'available', _('Available')
    UNDER_NEGOTIATION = 'under_negotiation', _('Under Negotiation')
    SOLD = 'sold', _('Sold')
    LEASED = 'leased', _('Leased')
    OFF_MARKET = 'off_market', _('Off Market')


class Amenity(models.Model):
    """Property amenities."""
    name = models.CharField(_('name'), max_length=100, unique=True)
    icon = models.CharField(_('icon'), max_length=50, blank=True, help_text='Lucide icon name')
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)

    class Meta:
        db_table = 'amenities'
        verbose_name = _('amenity')
        verbose_name_plural = _('amenities')
        ordering = ['name']

    def __str__(self):
        return self.name


class Property(models.Model):
    """Main property model."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    property_id = models.CharField(_('property ID'), max_length=20, unique=True, editable=False)

    # Owner relationship
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='properties',
        limit_choices_to={'role': User.Role.OWNER}
    )

    # Basic information
    title = models.CharField(_('title'), max_length=255)
    description = models.TextField(_('description'))
    category = models.CharField(
        _('category'),
        max_length=30,
        choices=PropertyCategory.choices
    )
    property_type = models.CharField(
        _('property type'),
        max_length=10,
        choices=PropertyType.choices
    )

    # Pricing
    expected_price = models.DecimalField(_('expected price'), max_digits=15, decimal_places=2)
    price_per_sqft = models.DecimalField(_('price per sq ft'), max_digits=10, decimal_places=2, null=True, blank=True)
    maintenance_charges = models.DecimalField(_('maintenance charges'), max_digits=10, decimal_places=2, null=True, blank=True)

    # Location
    location = models.CharField(_('location'), max_length=255)
    city = models.CharField(_('city'), max_length=100)
    state = models.CharField(_('state'), max_length=100)
    pincode = models.CharField(_('pincode'), max_length=10, blank=True)
    latitude = models.DecimalField(_('latitude'), max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(_('longitude'), max_digits=9, decimal_places=6, null=True, blank=True)

    # Area details
    built_up_area = models.DecimalField(_('built-up area (sq ft)'), max_digits=10, decimal_places=2)
    land_area = models.DecimalField(_('land area (sq ft)'), max_digits=10, decimal_places=2, null=True, blank=True)
    carpet_area = models.DecimalField(_('carpet area (sq ft)'), max_digits=10, decimal_places=2, null=True, blank=True)
    number_of_floors = models.PositiveIntegerField(_('number of floors'), null=True, blank=True)
    floor_number = models.PositiveIntegerField(_('floor number'), null=True, blank=True)

    # Amenities
    amenities = models.ManyToManyField(Amenity, related_name='properties', blank=True)

    # Status fields
    status = models.CharField(
        _('status'),
        max_length=20,
        choices=PropertyStatus.choices,
        default=PropertyStatus.DRAFT
    )
    availability = models.CharField(
        _('availability'),
        max_length=20,
        choices=PropertyAvailability.choices,
        default=PropertyAvailability.AVAILABLE
    )
    is_featured = models.BooleanField(_('featured'), default=False)
    is_verified = models.BooleanField(_('verified'), default=False)

    # Admin fields
    approved_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_properties',
        limit_choices_to={'role': User.Role.ADMIN}
    )
    approved_at = models.DateTimeField(_('approved at'), null=True, blank=True)
    rejection_reason = models.TextField(_('rejection reason'), blank=True)
    published_at = models.DateTimeField(_('published at'), null=True, blank=True)
    unpublished_at = models.DateTimeField(_('unpublished at'), null=True, blank=True)

    # View/Enquiry tracking
    views_count = models.PositiveIntegerField(_('views count'), default=0)
    enquiries_count = models.PositiveIntegerField(_('enquiries count'), default=0)

    # Timestamps
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    class Meta:
        db_table = 'properties'
        verbose_name = _('property')
        verbose_name_plural = _('properties')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'availability']),
            models.Index(fields=['category', 'property_type']),
            models.Index(fields=['city', 'state']),
            models.Index(fields=['owner', 'status']),
            models.Index(fields=['is_featured', 'status']),
            models.Index(fields=['created_at']),
            models.Index(fields=['expected_price']),
        ]

    def __str__(self):
        return f"{self.property_id} - {self.title}"

    def save(self, *args, **kwargs):
        # Generate property ID if not set
        if not self.property_id:
            prefix = self.category[:3].upper()
            count = Property.objects.filter(category=self.category).count() + 1
            candidate = f"{prefix}-{count:06d}"
            while Property.objects.filter(property_id=candidate).exists():
                count += 1
                candidate = f"{prefix}-{count:06d}"
            self.property_id = candidate
        super().save(*args, **kwargs)

    @property
    def is_publicly_visible(self):
        """Check if property should be visible to public."""
        return self.status == PropertyStatus.PUBLISHED and self.availability == PropertyAvailability.AVAILABLE

    @property
    def primary_image(self):
        """Get the primary property image."""
        return self.images.filter(is_primary=True).first() or self.images.first()


class PropertyImage(models.Model):
    """Property images."""
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name='images'
    )
    image = models.ImageField(_('image'), upload_to='properties/%Y/%m/%d/')
    caption = models.CharField(_('caption'), max_length=255, blank=True)
    is_primary = models.BooleanField(_('primary'), default=False)
    order = models.PositiveIntegerField(_('order'), default=0)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)

    class Meta:
        db_table = 'property_images'
        verbose_name = _('property image')
        verbose_name_plural = _('property images')
        ordering = ['order', 'created_at']

    def __str__(self):
        return f"Image for {self.property.property_id}"

    def save(self, *args, **kwargs):
        # Ensure only one primary image per property
        if self.is_primary:
            PropertyImage.objects.filter(property=self.property, is_primary=True).update(is_primary=False)
        super().save(*args, **kwargs)


class PropertyStatusHistory(models.Model):
    """Track property status changes."""
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name='status_history'
    )
    old_status = models.CharField(_('old status'), max_length=20, choices=PropertyStatus.choices, blank=True)
    new_status = models.CharField(_('new status'), max_length=20, choices=PropertyStatus.choices)
    old_availability = models.CharField(_('old availability'), max_length=20, choices=PropertyAvailability.choices, blank=True)
    new_availability = models.CharField(_('new availability'), max_length=20, choices=PropertyAvailability.choices, blank=True)
    changed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='property_status_changes'
    )
    notes = models.TextField(_('notes'), blank=True)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)

    class Meta:
        db_table = 'property_status_history'
        verbose_name = _('property status history')
        verbose_name_plural = _('property status histories')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.property.property_id}: {self.old_status} -> {self.new_status}"