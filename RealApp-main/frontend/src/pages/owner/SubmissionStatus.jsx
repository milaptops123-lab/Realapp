import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, CheckCircle, XCircle, AlertTriangle, Eye, History, Loader2, Info, Plus, X, Building2 } from 'lucide-react'
import { propertyAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Card, CardBody } from '../../components/common/Card'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const statusConfig = {
  draft: { label: 'Draft', icon: AlertTriangle, color: 'bg-gray-100 text-gray-800', desc: 'Property is saved as draft. Complete and submit for review.' },
  pending: { label: 'Pending Review', icon: Clock, color: 'bg-yellow-100 text-yellow-800', desc: 'Submitted for admin review. Our team will verify your listing before publication.' },
  approved: { label: 'Approved', icon: CheckCircle, color: 'bg-blue-100 text-blue-800', desc: 'Property approved! Admin will publish it to make it live.' },
  published: { label: 'Published', icon: CheckCircle, color: 'bg-green-100 text-green-800', desc: 'Property is live and visible to potential buyers and tenants.' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-red-100 text-red-800', desc: 'Property was rejected. Check the rejection reason, edit, and resubmit.' },
  unpublished: { label: 'Unpublished', icon: XCircle, color: 'bg-gray-100 text-gray-800', desc: 'Property was unpublished by admin. Contact support for details.' },
}

export default function SubmissionStatus() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedProperty, setSelectedProperty] = useState(null)

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        const response = await propertyAPI.list({ limit: 100 })
        if (response.data.success) {
          const props = response.data.data.results || response.data.data || []
          props.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
          setSubmissions(props)
        }
      } catch (error) {
        toast.error('Failed to load submissions')
      } finally {
        setLoading(false)
      }
    }
    fetchSubmissions()
  }, [user?.id])

  const getStatusHistory = (property) => {
    const history = [
      { status: 'draft', date: property.created_at, note: 'Property created' },
    ]
    if (property.status !== 'draft') {
      history.push({ status: 'pending', date: property.updated_at, note: 'Submitted for review' })
    }
    if (['approved', 'published'].includes(property.status)) {
      history.push({ status: 'approved', date: property.approved_at || property.updated_at, note: 'Approved by admin' })
    }
    if (property.status === 'published') {
      history.push({ status: 'published', date: property.published_at || property.updated_at, note: 'Published and live' })
    }
    if (property.status === 'rejected') {
      history.push({ status: 'rejected', date: property.updated_at, note: property.rejection_reason || 'Rejected by admin' })
    }
    if (property.status === 'unpublished') {
      history.push({ status: 'unpublished', date: property.unpublished_at || property.updated_at, note: 'Unpublished by admin' })
    }
    return history
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  const pendingCount = submissions.filter((p) => p.status === 'pending').length
  const approvedCount = submissions.filter((p) => p.status === 'approved').length
  const publishedCount = submissions.filter((p) => p.status === 'published').length
  const rejectedCount = submissions.filter((p) => p.status === 'rejected').length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submission Status</h1>
        <p className="text-gray-600 mt-1 mb-0">Track the approval status of your property submissions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-5 border-l-4 border-l-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Pending Review</p>
              <p className="text-2xl font-bold text-yellow-600 mb-0">{pendingCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-yellow-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Approved</p>
              <p className="text-2xl font-bold text-blue-600 mb-0">{approvedCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-l-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Published</p>
              <p className="text-2xl font-bold text-green-600 mb-0">{publishedCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-l-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Rejected</p>
              <p className="text-2xl font-bold text-red-600 mb-0">{rejectedCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-red-100 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Submissions List */}
      <Card>
        <CardBody className="p-0">
          {submissions.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No submissions yet</h3>
              <p className="text-gray-500 mb-6">Submit your first property to see status tracking here</p>
              <Button leftIcon={<Plus className="w-5 h-5" />} onClick={() => navigate('/owner/submit-property')}>
                Submit Property
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {submissions.map((property) => {
                const config = statusConfig[property.status] || statusConfig.draft
                const StatusIcon = config.icon
                const imgUrl = property.images?.[0]?.image_url || property.primary_image

                return (
                  <div key={property.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex items-start space-x-4 flex-1 min-w-0">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={property.title}
                            className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-gray-900 truncate">{property.title}</h3>
                            <span className={`badge ${config.color} gap-1`}>
                              <StatusIcon className="w-3.5 h-3.5" />
                              {config.label}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1 mb-0">
                            {property.property_id} • {property.category_display || property.category?.replace(/_/g, ' ')} • {property.city}, {property.state}
                          </p>
                          <p className="text-xs text-gray-400 mt-1 mb-0">Updated: {new Date(property.updated_at).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProperty(property)}
                          className="btn-ghost btn-sm"
                        >
                          <History className="w-4 h-4" />
                          <span>Timeline</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/properties/${property.id}`)}
                          className="btn-ghost btn-sm"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View</span>
                        </button>
                        {property.status === 'rejected' && (
                          <Button size="sm" variant="outline" onClick={() => navigate(`/owner/edit-property/${property.id}`)}>
                            Edit &amp; Resubmit
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 p-3.5 bg-gray-50 rounded-lg flex items-start space-x-3">
                      <Info className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-gray-600 mb-0">{config.desc}</p>
                    </div>

                    {property.rejection_reason && property.status === 'rejected' && (
                      <div className="mt-3 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
                        <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-red-800 mb-0">Rejection Reason</p>
                          <p className="text-sm text-red-700 mt-1 mb-0">{property.rejection_reason}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Timeline Modal */}
      {selectedProperty && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setSelectedProperty(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Status Timeline</h3>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="font-medium text-gray-900 mb-1">{selectedProperty.title}</p>
              <p className="text-sm text-gray-500 mb-6">{selectedProperty.property_id}</p>

              <div className="space-y-6">
                {getStatusHistory(selectedProperty).map((item, index, arr) => {
                  const config = statusConfig[item.status] || statusConfig.draft
                  const StatusIcon = config.icon
                  const isLast = index === arr.length - 1

                  return (
                    <div key={item.status} className="relative pl-14 flex items-start">
                      <div className="absolute left-0 top-0.5 flex-shrink-0">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${config.color}`}>
                          <StatusIcon className="w-5 h-5" />
                        </div>
                      </div>
                      {!isLast && <div className="absolute left-5 top-10 bottom-[-24px] w-0.5 bg-gray-200" />}
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className={`badge ${config.color}`}>{config.label}</span>
                          <span className="text-sm text-gray-500">
                            {item.date ? new Date(item.date).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1 mb-0">{item.note}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
