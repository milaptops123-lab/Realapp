import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Calendar, Building2, Clock, CheckCircle, XCircle, Loader2, ArrowRight } from 'lucide-react'
import { enquiryAPI } from '../../services/api'
import { Card, CardBody, formatIndianPrice } from '../../components/common/Card'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const statusConfig = {
  new: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  contacted: { label: 'Contacted', color: 'bg-purple-100 text-purple-800' },
  site_visit_scheduled: { label: 'Site Visit Scheduled', color: 'bg-yellow-100 text-yellow-800' },
  negotiation: { label: 'In Negotiation', color: 'bg-orange-100 text-orange-800' },
  converted: { label: 'Converted', color: 'bg-green-100 text-green-800' },
  closed: { label: 'Closed', color: 'bg-gray-100 text-gray-800' },
}

export default function CustomerEnquiries() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEnquiries = async () => {
      try {
        const response = await enquiryAPI.list({ limit: 50 })
        if (response.data.success) {
          setEnquiries(response.data.data.results || response.data.data || [])
        }
      } catch (error) {
        toast.error('Failed to load your enquiries')
      } finally {
        setLoading(false)
      }
    }
    fetchEnquiries()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Enquiries & Visits</h1>
            <p className="text-gray-600 mt-1 mb-0">Track the status of your property enquiries and scheduled visits</p>
          </div>
          <Link to="/properties">
            <Button rightIcon={<ArrowRight className="w-4 h-4" />}>Browse Properties</Button>
          </Link>
        </div>

        {loading ? (
          <Card className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-3" />
            <p className="text-gray-500 mb-0">Loading your enquiries...</p>
          </Card>
        ) : enquiries.length === 0 ? (
          <Card className="p-12 text-center">
            <Mail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No enquiries yet</h2>
            <p className="text-gray-500 mb-6">Explore commercial listings and submit an enquiry to schedule a visit.</p>
            <Link to="/properties">
              <Button>Explore Properties</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {enquiries.map((enquiry) => {
              const st = statusConfig[enquiry.status] || { label: enquiry.status, color: 'bg-gray-100 text-gray-800' }
              return (
                <Card key={enquiry.id}>
                  <CardBody className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-gray-500">{enquiry.enquiry_id}</span>
                          <span className={`badge ${st.color}`}>{st.label}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {enquiry.property?.title || 'Commercial Property'}
                        </h3>
                        {enquiry.property && (
                          <p className="text-sm text-gray-600 mb-0">
                            {enquiry.property.city}, {enquiry.property.state} • {formatIndianPrice(enquiry.property.expected_price)}
                          </p>
                        )}
                      </div>
                      <div className="text-sm text-gray-500 flex-shrink-0">
                        Submitted {new Date(enquiry.created_at).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
                      {enquiry.message}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-sm">
                      <div className="flex flex-wrap items-center gap-4 text-gray-600">
                        {enquiry.preferred_visit_date && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-primary-600" />
                            Preferred Visit: {new Date(enquiry.preferred_visit_date).toLocaleDateString()}
                            {enquiry.preferred_visit_time ? ` at ${enquiry.preferred_visit_time}` : ''}
                          </span>
                        )}
                        {enquiry.visit && (
                          <span className="inline-flex items-center gap-1.5 text-green-700 font-medium">
                            <Calendar className="w-4 h-4" />
                            Scheduled: {new Date(enquiry.visit.scheduled_date).toLocaleDateString()} at {enquiry.visit.scheduled_time} ({enquiry.visit.status_display})
                          </span>
                        )}
                      </div>
                      {enquiry.property?.id && (
                        <Link
                          to={`/properties/${enquiry.property.id}`}
                          className="text-primary-600 hover:text-primary-700 font-medium inline-flex items-center gap-1"
                        >
                          <Building2 className="w-4 h-4" />
                          View Property
                        </Link>
                      )}
                    </div>
                  </CardBody>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
