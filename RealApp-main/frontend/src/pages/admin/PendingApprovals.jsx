import React, { useState, useEffect } from 'react'
import { Clock, CheckCircle, XCircle, Building2, Loader2, FileText, X } from 'lucide-react'
import { propertyAPI, extractErrorMessage } from '../../services/api'
import { Card, formatIndianPrice, formatAreaSqft } from '../../components/common/Card'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

export default function PendingApprovals() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [selectedProperty, setSelectedProperty] = useState(null)
  const [modalMode, setModalMode] = useState(null) // 'reject' | 'details' | null
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    fetchPending()
  }, [])

  const fetchPending = async () => {
    setLoading(true)
    try {
      const response = await propertyAPI.pendingApprovals({ limit: 100 })
      if (response.data.success) {
        setProperties(response.data.data.results || response.data.data || [])
      }
    } catch (error) {
      toast.error('Failed to load pending properties')
    } finally {
      setLoading(false)
    }
  }

  const openDetailsModal = async (property) => {
    setSelectedProperty(property)
    setModalMode('details')
    try {
      const res = await propertyAPI.get(property.id)
      if (res.data.success) {
        setSelectedProperty(res.data.data)
      }
    } catch {
      // Keep list data if detail fetch fails
    }
  }

  const openRejectModal = (property) => {
    setSelectedProperty(property)
    setRejectReason('')
    setModalMode('reject')
  }

  const closeModal = () => {
    setSelectedProperty(null)
    setModalMode(null)
    setRejectReason('')
  }

  const handleAction = async (id, action, alsoPublish = false) => {
    if (action === 'reject' && !rejectReason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }

    setActionLoading(id)
    try {
      await propertyAPI.adminAction(id, {
        action,
        rejection_reason: rejectReason || undefined,
      })
      if (action === 'approve' && alsoPublish) {
        await propertyAPI.adminAction(id, { action: 'publish' })
        toast.success('Property approved and published!')
      } else {
        toast.success(`Property ${action === 'approve' ? 'approved' : 'rejected'}`)
      }
      setProperties((prev) => prev.filter((p) => p.id !== id))
      closeModal()
    } catch (error) {
      toast.error(extractErrorMessage(error, `Failed to ${action} property`))
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pending Approvals</h1>
          <p className="text-gray-600 mt-1 mb-0">
            {properties.length} {properties.length === 1 ? 'property' : 'properties'} awaiting review
          </p>
        </div>
      </div>

      {properties.length === 0 ? (
        <Card className="p-12 text-center">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-500 mb-0">No properties pending review at the moment.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {properties.map((property) => {
            const imgUrl = property.images?.[0]?.image_url || property.primary_image
            return (
              <Card key={property.id} className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                  {/* Property Image & Info */}
                  <div className="flex items-start space-x-4 flex-1 min-w-0">
                    {imgUrl ? (
                      <img src={imgUrl} alt={property.title} className="w-24 h-24 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-24 h-24 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-10 h-10 text-gray-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">{property.title}</h3>
                        <span className="badge bg-yellow-100 text-yellow-800 gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Pending Review
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1 mb-0">{property.property_id}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-gray-600">
                        <span>{property.category_display || property.category?.replace(/_/g, ' ')}</span>
                        <span>{property.property_type === 'rent' ? 'For Rent' : 'For Sale'}</span>
                        <span className="font-semibold text-primary-600">{formatIndianPrice(property.expected_price)}</span>
                        <span>{property.city}, {property.state}</span>
                        <span>{formatAreaSqft(property.built_up_area)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Owner Info */}
                  <div className="lg:w-64 flex-shrink-0 bg-gray-50 rounded-lg p-4">
                    <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Submitted By</p>
                    <p className="font-medium text-gray-900 text-sm mb-0">{property.owner_name || 'Property Owner'}</p>
                    <p className="text-xs text-gray-600 truncate mb-0">{property.owner_email || ''}</p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDetailsModal(property)}
                      leftIcon={<FileText className="w-4 h-4" />}
                    >
                      Review Details
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleAction(property.id, 'approve', true)}
                      loading={actionLoading === property.id}
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                    >
                      Approve &amp; Publish
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAction(property.id, 'approve', false)}
                      loading={actionLoading === property.id}
                    >
                      Approve Only
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => openRejectModal(property)}
                      leftIcon={<XCircle className="w-4 h-4" />}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Reject Modal */}
      {selectedProperty && modalMode === 'reject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={closeModal}>
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Reject Property</h3>
                <p className="text-sm text-gray-500 mt-0.5 mb-0">{selectedProperty.title}</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <label className="block text-sm font-medium text-gray-900 mb-2">Rejection Reason (Required)</label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Enter reason for rejection..."
                required
              />
              <div className="flex space-x-3 mt-5">
                <Button variant="ghost" fullWidth onClick={closeModal}>Cancel</Button>
                <Button
                  variant="danger"
                  fullWidth
                  onClick={() => handleAction(selectedProperty.id, 'reject')}
                  loading={actionLoading === selectedProperty.id}
                >
                  Reject Property
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedProperty && modalMode === 'details' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={closeModal}>
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedProperty.title}</h3>
                <p className="text-xs text-gray-500 mb-0">{selectedProperty.property_id}</p>
              </div>
              <button type="button" onClick={closeModal} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {selectedProperty.images && selectedProperty.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedProperty.images.map((img) => (
                    <img
                      key={img.id}
                      src={img.image_url || img.image}
                      alt={selectedProperty.title}
                      className="aspect-[4/3] w-full rounded-lg object-cover border border-gray-200"
                    />
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl text-sm">
                <div><span className="text-gray-500">Category:</span> <strong>{selectedProperty.category_display || selectedProperty.category}</strong></div>
                <div><span className="text-gray-500">Type:</span> <strong>{selectedProperty.property_type === 'rent' ? 'For Rent' : 'For Sale'}</strong></div>
                <div><span className="text-gray-500">Expected Price:</span> <strong>{formatIndianPrice(selectedProperty.expected_price)}</strong></div>
                <div><span className="text-gray-500">Built-up Area:</span> <strong>{formatAreaSqft(selectedProperty.built_up_area)}</strong></div>
                <div className="sm:col-span-2"><span className="text-gray-500">Address:</span> <strong>{selectedProperty.location}, {selectedProperty.city}, {selectedProperty.state} {selectedProperty.pincode}</strong></div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Description</h4>
                <p className="text-sm text-gray-600 whitespace-pre-line mb-0">{selectedProperty.description}</p>
              </div>

              {selectedProperty.owner && (
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">Owner Contact Information</h4>
                  <div className="grid sm:grid-cols-2 gap-2 text-sm text-gray-700">
                    <div>Name: <strong>{selectedProperty.owner.full_name || selectedProperty.owner.username}</strong></div>
                    <div>Email: <strong>{selectedProperty.owner.email}</strong></div>
                    <div>Phone: <strong>{selectedProperty.owner.phone || 'N/A'}</strong></div>
                    <div>Company: <strong>{selectedProperty.owner.company_name || 'N/A'}</strong></div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-gray-200">
                <Button variant="ghost" onClick={closeModal}>Close</Button>
                <Button variant="danger" onClick={() => setModalMode('reject')}>Reject</Button>
                <Button
                  variant="success"
                  onClick={() => handleAction(selectedProperty.id, 'approve', true)}
                  loading={actionLoading === selectedProperty.id}
                >
                  Approve &amp; Publish
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
