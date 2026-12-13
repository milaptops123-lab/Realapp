"""
Admin configuration for the enquiries app.
"""
from django.contrib import admin
from .models import PropertyEnquiry, PropertyVisit, EnquiryNote


class EnquiryNoteInline(admin.TabularInline):
    model = EnquiryNote
    extra = 1
    fields = ['author', 'note', 'is_internal', 'created_at']
    readonly_fields = ['author', 'created_at']
    ordering = ['-created_at']


@admin.register(PropertyEnquiry)
class PropertyEnquiryAdmin(admin.ModelAdmin):
    list_display = ['enquiry_id', 'property', 'customer_name', 'customer_email', 'customer_phone', 'status', 'assigned_to', 'created_at']
    list_filter = ['status', 'source', 'assigned_to', 'created_at']
    search_fields = ['enquiry_id', 'customer_name', 'customer_email', 'customer_phone', 'property__title', 'property__property_id']
    readonly_fields = ['enquiry_id', 'property', 'customer_user', 'created_at', 'updated_at', 'assigned_at', 'last_contacted_at']
    ordering = ['-created_at']
    inlines = [EnquiryNoteInline]

    fieldsets = (
        ('Enquiry Info', {
            'fields': ('enquiry_id', 'property', 'customer_user')
        }),
        ('Customer Details', {
            'fields': ('customer_name', 'customer_phone', 'customer_email')
        }),
        ('Enquiry Details', {
            'fields': ('message', 'preferred_visit_date', 'preferred_visit_time', 'source')
        }),
        ('Status & Assignment', {
            'fields': ('status', 'assigned_to', 'assigned_at', 'admin_notes', 'follow_up_date', 'last_contacted_at')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )

    actions = ['mark_contacted', 'mark_site_visit', 'mark_negotiation', 'mark_converted', 'mark_closed']

    def mark_contacted(self, request, queryset):
        from django.utils import timezone
        updated = queryset.update(status='contacted', last_contacted_at=timezone.now())
        self.message_user(request, f'{updated} enquiries marked as contacted.')
    mark_contacted.short_description = 'Mark as contacted'

    def mark_site_visit(self, request, queryset):
        updated = queryset.update(status='site_visit_scheduled')
        self.message_user(request, f'{updated} enquiries marked as site visit scheduled.')
    mark_site_visit.short_description = 'Mark as site visit scheduled'

    def mark_negotiation(self, request, queryset):
        updated = queryset.update(status='negotiation')
        self.message_user(request, f'{updated} enquiries marked as negotiation.')
    mark_negotiation.short_description = 'Mark as negotiation'

    def mark_converted(self, request, queryset):
        updated = queryset.update(status='converted')
        self.message_user(request, f'{updated} enquiries marked as converted.')
    mark_converted.short_description = 'Mark as converted'

    def mark_closed(self, request, queryset):
        updated = queryset.update(status='closed')
        self.message_user(request, f'{updated} enquiries marked as closed.')
    mark_closed.short_description = 'Mark as closed'


@admin.register(PropertyVisit)
class PropertyVisitAdmin(admin.ModelAdmin):
    list_display = ['visit_id', 'enquiry', 'property_title', 'scheduled_date', 'scheduled_time', 'status', 'representative', 'created_at']
    list_filter = ['status', 'scheduled_date', 'representative', 'created_at']
    search_fields = ['visit_id', 'enquiry__enquiry_id', 'enquiry__property__title', 'customer_name', 'customer_email']
    readonly_fields = ['visit_id', 'enquiry', 'created_at', 'updated_at', 'completed_at']
    ordering = ['-scheduled_date', '-scheduled_time']

    fieldsets = (
        ('Visit Info', {
            'fields': ('visit_id', 'enquiry')
        }),
        ('Schedule', {
            'fields': ('scheduled_date', 'scheduled_time', 'duration_minutes')
        }),
        ('Customer Details', {
            'fields': ('customer_name', 'customer_phone', 'customer_email', 'additional_attendees')
        }),
        ('Representative', {
            'fields': ('representative',)
        }),
        ('Status & Notes', {
            'fields': ('status', 'customer_notes', 'representative_notes', 'feedback', 'rating')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'completed_at')
        }),
    )

    def property_title(self, obj):
        return obj.enquiry.property.title
    property_title.short_description = 'Property'


@admin.register(EnquiryNote)
class EnquiryNoteAdmin(admin.ModelAdmin):
    list_display = ['enquiry', 'author', 'is_internal', 'created_at']
    list_filter = ['is_internal', 'created_at', 'author']
    search_fields = ['enquiry__enquiry_id', 'note', 'author__email']
    readonly_fields = ['enquiry', 'author', 'created_at']
    ordering = ['-created_at']