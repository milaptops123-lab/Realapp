"""
Admin configuration for the properties app.
"""
from django.contrib import admin
from .models import Property, PropertyImage, Amenity, PropertyStatusHistory


class PropertyImageInline(admin.TabularInline):
    model = PropertyImage
    extra = 1
    fields = ['image', 'caption', 'is_primary', 'order']
    readonly_fields = ['created_at']


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ['property_id', 'title', 'owner', 'category', 'property_type', 'status', 'availability', 'city', 'expected_price', 'is_featured', 'created_at']
    list_filter = ['category', 'property_type', 'status', 'availability', 'is_featured', 'is_verified', 'city', 'state', 'created_at']
    search_fields = ['property_id', 'title', 'description', 'location', 'owner__email', 'owner__username']
    readonly_fields = ['property_id', 'views_count', 'enquiries_count', 'created_at', 'updated_at', 'approved_at', 'published_at', 'unpublished_at']
    ordering = ['-created_at']
    inlines = [PropertyImageInline]
    filter_horizontal = ['amenities']

    fieldsets = (
        ('Basic Info', {
            'fields': ('property_id', 'owner', 'title', 'description', 'category', 'property_type')
        }),
        ('Pricing', {
            'fields': ('expected_price', 'price_per_sqft', 'maintenance_charges')
        }),
        ('Location', {
            'fields': ('location', 'city', 'state', 'pincode', 'latitude', 'longitude')
        }),
        ('Area Details', {
            'fields': ('built_up_area', 'land_area', 'carpet_area', 'number_of_floors', 'floor_number')
        }),
        ('Amenities', {
            'fields': ('amenities',)
        }),
        ('Status', {
            'fields': ('status', 'availability', 'is_featured', 'is_verified')
        }),
        ('Admin Actions', {
            'fields': ('approved_by', 'approved_at', 'rejection_reason', 'published_at', 'unpublished_at')
        }),
        ('Statistics', {
            'fields': ('views_count', 'enquiries_count')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )

    actions = ['approve_properties', 'reject_properties', 'publish_properties', 'unpublish_properties', 'feature_properties', 'unfeature_properties']

    def approve_properties(self, request, queryset):
        from django.utils import timezone
        updated = queryset.filter(status='pending').update(
            status='approved',
            approved_by=request.user,
            approved_at=timezone.now(),
            is_verified=True
        )
        self.message_user(request, f'{updated} properties approved.')
    approve_properties.short_description = 'Approve selected properties'

    def reject_properties(self, request, queryset):
        updated = queryset.filter(status__in=['pending', 'draft']).update(status='rejected')
        self.message_user(request, f'{updated} properties rejected.')
    reject_properties.short_description = 'Reject selected properties'

    def publish_properties(self, request, queryset):
        from django.utils import timezone
        updated = queryset.filter(status='approved').update(
            status='published',
            published_at=timezone.now(),
            availability='available'
        )
        self.message_user(request, f'{updated} properties published.')
    publish_properties.short_description = 'Publish selected properties'

    def unpublish_properties(self, request, queryset):
        from django.utils import timezone
        updated = queryset.filter(status='published').update(
            status='unpublished',
            unpublished_at=timezone.now()
        )
        self.message_user(request, f'{updated} properties unpublished.')
    unpublish_properties.short_description = 'Unpublish selected properties'

    def feature_properties(self, request, queryset):
        updated = queryset.update(is_featured=True)
        self.message_user(request, f'{updated} properties marked as featured.')
    feature_properties.short_description = 'Mark as featured'

    def unfeature_properties(self, request, queryset):
        updated = queryset.update(is_featured=False)
        self.message_user(request, f'{updated} properties unmarked as featured.')
    unfeature_properties.short_description = 'Unmark as featured'


@admin.register(PropertyImage)
class PropertyImageAdmin(admin.ModelAdmin):
    list_display = ['property', 'caption', 'is_primary', 'order', 'created_at']
    list_filter = ['is_primary', 'created_at']
    search_fields = ['property__property_id', 'property__title', 'caption']
    ordering = ['property', 'order']


@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ['name', 'icon', 'created_at']
    search_fields = ['name']
    ordering = ['name']


@admin.register(PropertyStatusHistory)
class PropertyStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ['property', 'old_status', 'new_status', 'changed_by', 'created_at']
    list_filter = ['old_status', 'new_status', 'created_at']
    search_fields = ['property__property_id', 'property__title', 'changed_by__email']
    readonly_fields = ['property', 'old_status', 'new_status', 'old_availability', 'new_availability', 'changed_by', 'notes', 'created_at']
    ordering = ['-created_at']