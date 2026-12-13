import React, { useState, useEffect, useCallback } from 'react'
import { Search, ChevronLeft, ChevronRight, Mail, Calendar, Loader2, Eye, CheckCircle, XCircle, X } from 'lucide-react'
import { enquiryAPI, extractErrorMessage } from '../../services/api'
import { Card } from '../../components/common/Card'
import Button from '../../components/common/Button'
import { Input, Select, Textarea } from '../../components/common/Input'
import toast from 'react-hot-toast'

const statusConfig = {
  new: { label: 'New', color: 'bg-blue-100 text-blue-800' },
  contacted: { label: 'Contacted', color: 'bg-purple-100 text-purple-800' },
  site_visit_scheduled: { label: 'Site Visit Scheduled', color: 'bg-yellow-100 text-yellow-800' },
  negotiation: { label: 'Negotiation', color: 'bg-orange-100 text-orange-800' },
  converted: { label: 'Converted', color: 'bg-green-100 text-green-800' },
  closed: { label: 'Closed', color: 'bg-gray-100 text-gray-800' },
}

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'site_visit_scheduled', label: 'Site Visit Scheduled' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'converted', label: 'Converted' },
  { value: 'closed', label: 'Closed' },
]

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [selectedEnquiry, setSelectedEnquiry] = useState(null)
  const [schedulingVisit, setSchedulingVisit] = useState(false)
  const [visitForm, setVisitForm] = useState({
    scheduled_date: '',
    scheduled_time: '',
    additional_attendees: 0,
    customer_notes: '',
  })
  const [adminNotes, setAdminNotes] = useState('')
  const [filters, setFilters] = useState({ status: '', search: '', property: '' })
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const pageSize = 15

  const fetchEnquiries = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
      }
      const response = await enquiryAPI.list(params)
      if (response.data.success) {
        const data = response.data.data
        setEnquiries(data.results || data || [])
        setTotalPages(Math.max(1, Math.ceil((data.count || 0) / pageSize)))
      }
    } catch (error) {
      toast.error('Failed to load enquiries')
    } finally {
      setLoading(false)
    }
  }, [filters, currentPage])

  useEffect(() => {
    fetchEnquiries()
  }, [fetchEnquiries])

  const openModal = (enquiry, showSchedule = false) => {
    setSelectedEnquiry({ ...enquiry, showSchedule })
    setAdminNotes(enquiry.admin_notes || '')
    setVisitForm({
      scheduled_date: enquiry.preferred_visit_date || '',
      scheduled_time: enquiry.preferred_visit_time || '',
      additional_attendees: 0,
      customer_notes: '',
    })
  }

  const handleStatusChange = async (id, newStatus) => {
    setActionLoading(id)
    try {
      await enquiryAPI.update(id, { status: newStatus })
      toast.success(`Enquiry status updated to ${statusConfig[newStatus]?.label || newStatus}`)
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status: newStatus } : e)))
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to update status'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleSaveNotes = async () => {
    if (!selectedEnquiry) return
    try {
      const res = await enquiryAPI.update(selectedEnquiry.id, { admin_notes: adminNotes })
      if (res.data.success) {
        toast.success('Admin notes saved')
        setSelectedEnquiry((prev) => ({ ...prev, admin_notes: adminNotes }))
        setEnquiries((prev) => prev.map((e) => (e.id === selectedEnquiry.id ? { ...e, admin_notes: adminNotes } : e)))
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save notes'))
    }
  }

  const handleScheduleVisit = async (e) => {
    e.preventDefault()
    if (!selectedEnquiry) return
    if (!visitForm.scheduled_date || !visitForm.scheduled_time) {
      toast.error('Please select visit date and time')
      return
    }
    setSchedulingVisit(true)
    try {
      const res = await enquiryAPI.createVisit({
        enquiry_id: selectedEnquiry.id,
        scheduled_date: visitForm.scheduled_date,
        scheduled_time: visitForm.scheduled_time,
        customer_name: selectedEnquiry.customer_name,
        customer_phone: selectedEnquiry.customer_phone,
        customer_email: selectedEnquiry.customer_email,
        additional_attendees: Number(visitForm.additional_attendees) || 0,
        customer_notes: visitForm.customer_notes,
      })
      if (res.data.success) {
        toast.success('Site visit scheduled!')
        setSelectedEnquiry(null)
        fetchEnquiries()
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to schedule visit'))
    } finally {
      setSchedulingVisit(false)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const hasActiveFilters = Object.values(filters).some((v) => v)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customer Enquiries &amp; Visits</h1>
        <p className="text-gray-600 mt-1 mb-0">Manage enquiries, update statuses, and coordinate site visits</p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search by name, email, phone, enquiry ID..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              leftIcon={<Search className="w-5 h-5" />}
            />
          </div>
          <div className="w-full sm:w-52">
            <Select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              options={statusOptions}
            />
          </div>
          {hasActiveFilters && (
            <Button
              variant="outline"
              onClick={() => setFilters({ status: '', search: '', property: '' })}
              leftIcon={<X className="w-4 h-4" />}
            >
              Clear
            </Button>
          )}
        </div>
      </Card>

      {/* Enquiries Table */}
      {enquiries.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enquiry ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Property</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preferred Visit</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {enquiries.map((enquiry) => (
                  <tr key={enquiry.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="font-medium text-gray-900 mb-0">{enquiry.enquiry_id}</p>
                      <p className="text-xs text-gray-500 mb-0">Source: {enquiry.source}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900 mb-0">{enquiry.customer_name}</p>
                      <p className="text-xs text-gray-500 mb-0">{enquiry.customer_email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900 truncate max-w-[180px] mb-0">{enquiry.property?.title || 'N/A'}</p>
                      <p className="text-xs text-gray-500 mb-0">{enquiry.property?.property_id || ''}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {enquiry.customer_phone}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={enquiry.status}
                        onChange={(e) => handleStatusChange(enquiry.id, e.target.value)}
                        disabled={actionLoading === enquiry.id}
                        className="text-xs font-semibold rounded-lg border border-gray-200 bg-white px-2.5 py-1.5"
                      >
                        {Object.entries(statusConfig).map(([key, val]) => (
                          <option key={key} value={key}>{val.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {enquiry.preferred_visit_date ? (
                        <>
                          <p className="mb-0">{new Date(enquiry.preferred_visit_date).toLocaleDateString()}</p>
                          {enquiry.preferred_visit_time && <p className="text-xs mb-0">{enquiry.preferred_visit_time}</p>}
                        </>
                      ) : (
                        <span className="text-gray-400">Not specified</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {new Date(enquiry.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          type="button"
                          onClick={() => openModal(enquiry, false)}
                          className="btn-ghost btn-sm"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {!enquiry.visit && (
                          <button
                            type="button"
                            onClick={() => openModal(enquiry, true)}
                            className="btn-ghost btn-sm text-blue-600 hover:bg-blue-50"
                            title="Schedule Visit"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-600 mb-0">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-12 text-center">
          <Mail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No enquiries found</h3>
          <p className="text-gray-500 mb-0">Customer enquiries will appear here</p>
        </Card>
      )}

      {/* Enquiry Detail & Schedule Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelectedEnquiry(null)}>
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Enquiry Details</h3>
              <button type="button" onClick={() => setSelectedEnquiry(null)} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div><p className="text-gray-500 mb-0.5">Enquiry ID</p><p className="font-medium mb-0">{selectedEnquiry.enquiry_id}</p></div>
                <div>
                  <p className="text-gray-500 mb-0.5">Status</p>
                  <span className={`badge ${statusConfig[selectedEnquiry.status]?.color || 'bg-gray-100 text-gray-800'}`}>
                    {statusConfig[selectedEnquiry.status]?.label || selectedEnquiry.status}
                  </span>
                </div>
                <div><p className="text-gray-500 mb-0.5">Customer Name</p><p className="font-medium mb-0">{selectedEnquiry.customer_name}</p></div>
                <div><p className="text-gray-500 mb-0.5">Phone</p><p className="font-medium mb-0">{selectedEnquiry.customer_phone}</p></div>
                <div><p className="text-gray-500 mb-0.5">Email</p><p className="font-medium mb-0">{selectedEnquiry.customer_email}</p></div>
                <div><p className="text-gray-500 mb-0">Property</p><p className="font-medium mb-0">{selectedEnquiry.property?.title || 'N/A'}</p></div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-1">Customer Message</p>
                <p className="bg-gray-50 p-4 rounded-lg text-sm whitespace-pre-line mb-0">{selectedEnquiry.message}</p>
              </div>

              {selectedEnquiry.visit && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-sm">
                  <p className="font-semibold text-green-900 mb-1">
                    Scheduled Site Visit ({selectedEnquiry.visit.visit_id})
                  </p>
                  <p className="text-green-800 mb-0">
                    {new Date(selectedEnquiry.visit.scheduled_date).toLocaleDateString()} at {selectedEnquiry.visit.scheduled_time} — Status: {selectedEnquiry.visit.status_display}
                  </p>
                </div>
              )}

              {/* Admin Notes */}
              <div className="space-y-2 border-t border-gray-200 pt-4">
                <Textarea
                  label="Admin Notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal notes about follow-up..."
                  rows={2}
                />
                <Button size="sm" variant="outline" onClick={handleSaveNotes}>Save Notes</Button>
              </div>

              {!selectedEnquiry.visit && (
                <form onSubmit={handleScheduleVisit} className="border-t border-gray-200 pt-5 space-y-4">
                  <h4 className="text-base font-semibold text-gray-900">Schedule Site Visit</h4>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Input
                      label="Visit Date"
                      type="date"
                      value={visitForm.scheduled_date}
                      onChange={(e) => setVisitForm((p) => ({ ...p, scheduled_date: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                    <Input
                      label="Visit Time"
                      type="time"
                      value={visitForm.scheduled_time}
                      onChange={(e) => setVisitForm((p) => ({ ...p, scheduled_time: e.target.value }))}
                      required
                    />
                    <Input
                      label="Additional Attendees"
                      type="number"
                      min={0}
                      value={visitForm.additional_attendees}
                      onChange={(e) => setVisitForm((p) => ({ ...p, additional_attendees: e.target.value }))}
                    />
                  </div>
                  <Textarea
                    label="Visit Notes"
                    value={visitForm.customer_notes}
                    onChange={(e) => setVisitForm((p) => ({ ...p, customer_notes: e.target.value }))}
                    placeholder="Meeting point or instructions..."
                    rows={2}
                  />
                  <div className="flex justify-end space-x-3">
                    <Button type="button" variant="ghost" onClick={() => setSelectedEnquiry(null)}>Close</Button>
                    <Button type="submit" loading={schedulingVisit} leftIcon={<Calendar className="w-4 h-4" />}>
                      Schedule Visit
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
