import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapPin, Building2, Share2, Link2, Phone, Mail, Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { propertyAPI, enquiryAPI, extractErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import Button from '../../components/common/Button'
import { Card, formatIndianPrice, formatAreaSqft } from '../../components/common/Card'
import { Input, Textarea } from '../../components/common/Input'
import toast from 'react-hot-toast'

const categoryLabels = {
  commercial_shop: 'Commercial Shop',
  office_space: 'Office Space',
  warehouse: 'Warehouse',
  industrial: 'Industrial Property',
  showroom: 'Showroom',
  commercial_building: 'Commercial Building',
  commercial_land: 'Commercial Land',
}

export default function PropertyDetailPage() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [showEnquiryModal, setShowEnquiryModal] = useState(false)
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false)
  const [enquiryForm, setEnquiryForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    message: '',
    preferred_visit_date: '',
    preferred_visit_time: '',
  })

  useEffect(() => {
    if (isAuthenticated && user) {
      const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || ''
      setEnquiryForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || fullName,
        customer_email: prev.customer_email || user.email || '',
        customer_phone: prev.customer_phone || user.phone || '',
      }))
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    const fetchProperty = async () => {
      setLoading(true)
      try {
        const response = await propertyAPI.get(id)
        if (response.data.success) {
          setProperty(response.data.data)
        } else {
          setError('Property not found')
        }
      } catch (err) {
        setError('Failed to load property')
      } finally {
        setLoading(false)
      }
    }
    fetchProperty()
  }, [id])

  const handleEnquirySubmit = async (e) => {
    e.preventDefault()
    setSubmittingEnquiry(true)
    try {
      const payload = {
        property_id: id,
        customer_name: enquiryForm.customer_name.trim(),
        customer_phone: enquiryForm.customer_phone.trim(),
        customer_email: enquiryForm.customer_email.trim(),
        message: enquiryForm.message.trim(),
        preferred_visit_date: enquiryForm.preferred_visit_date || null,
        preferred_visit_time: enquiryForm.preferred_visit_time || null,
      }
      const response = await enquiryAPI.create(payload)
      if (response.data.success) {
        toast.success('Enquiry submitted successfully! Our team will contact you soon.')
        setShowEnquiryModal(false)
        setEnquiryForm((prev) => ({
          ...prev,
          message: '',
          preferred_visit_date: '',
          preferred_visit_time: '',
        }))
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit enquiry'))
    } finally {
      setSubmittingEnquiry(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Property link copied to clipboard')
    } catch {
      toast.error('Unable to copy link')
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex items-center justify-center min-h-[60vh]">
        <div className="spinner spinner-lg" role="status" aria-label="Loading property..." />
      </div>
    )
  }

  if (error || !property) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center min-h-[60vh]">
        <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Property Not Found</h2>
        <p className="text-gray-500 mb-6">{error || 'The property you are looking for does not exist.'}</p>
        <Link to="/properties" className="btn-primary">Browse Properties</Link>
      </div>
    )
  }

  const images =
    property.images && property.images.length > 0
      ? property.images
      : property.primary_image
        ? [{ image_url: property.primary_image }]
        : []
  const currentImage = images[currentImageIndex]

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="bg-gray-50 border-b border-gray-200" aria-label="Breadcrumb">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <ol className="flex items-center space-x-2 text-sm mb-0 pl-0 list-none">
            <li><Link to="/" className="text-gray-500 hover:text-gray-700">Home</Link></li>
            <li className="text-gray-400">/</li>
            <li><Link to="/properties" className="text-gray-500 hover:text-gray-700">Properties</Link></li>
            <li className="text-gray-400">/</li>
            <li className="text-gray-900 font-medium truncate max-w-xs">{property.title}</li>
          </ol>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Image Gallery & Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-100">
              {images.length > 0 ? (
                <img
                  src={currentImage?.image_url || currentImage?.image}
                  alt={`${property.title} - Image ${currentImageIndex + 1}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Building2 className="w-24 h-24 text-gray-400" />
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-white transition-colors"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-6 h-6 text-gray-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentImageIndex((prev) => (prev + 1) % images.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-white transition-colors"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-6 h-6 text-gray-700" />
                  </button>
                </>
              )}

              <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-2">
                <span className="badge bg-green-100 text-green-800">
                  {property.property_type === 'rent' ? 'For Rent' : 'For Sale'}
                </span>
                <span className="badge bg-primary-100 text-primary-800">
                  {categoryLabels[property.category] || property.category}
                </span>
                {property.is_featured && (
                  <span className="badge bg-amber-100 text-amber-800">Featured</span>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, index) => (
                  <button
                    key={img.id || index}
                    type="button"
                    onClick={() => setCurrentImageIndex(index)}
                    className={`flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                      currentImageIndex === index ? 'border-primary-500' : 'border-transparent hover:border-gray-300'
                    }`}
                    aria-label={`View image ${index + 1}`}
                    aria-current={currentImageIndex === index ? 'true' : 'false'}
                  >
                    <img
                      src={img.image_url || img.image}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <Card className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">{property.title}</h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600 text-sm">
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      <span>{property.location}, {property.city}, {property.state}</span>
                    </span>
                    {property.pincode && <span>PIN: {property.pincode}</span>}
                  </div>
                </div>
                <div className="sm:text-right flex-shrink-0">
                  <p className="text-2xl sm:text-3xl font-bold text-primary-600 mb-0">
                    {formatIndianPrice(property.expected_price)}
                  </p>
                  {property.property_type === 'rent' && (
                    <p className="text-sm text-gray-500 mb-0">per month</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Built-up Area</p>
                  <p className="font-semibold text-gray-900 mb-0">{formatAreaSqft(property.built_up_area)}</p>
                </div>
                {property.land_area && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Land Area</p>
                    <p className="font-semibold text-gray-900 mb-0">{formatAreaSqft(property.land_area)}</p>
                  </div>
                )}
                {property.carpet_area && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Carpet Area</p>
                    <p className="font-semibold text-gray-900 mb-0">{formatAreaSqft(property.carpet_area)}</p>
                  </div>
                )}
                {property.number_of_floors && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Total Floors</p>
                    <p className="font-semibold text-gray-900 mb-0">{property.number_of_floors}</p>
                  </div>
                )}
                {property.floor_number && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Floor Number</p>
                    <p className="font-semibold text-gray-900 mb-0">{property.floor_number}</p>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
                <p className="text-gray-600 whitespace-pre-line mb-0">{property.description}</p>
              </div>

              {property.amenities && property.amenities.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-3">Amenities</h2>
                  <div className="flex flex-wrap gap-2">
                    {property.amenities.map((amenity) => (
                      <span key={amenity.id} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm">
                        {amenity.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-gray-200 pt-5 text-sm text-gray-500 flex flex-wrap gap-x-6 gap-y-2">
                <p className="mb-0">Property ID: <span className="font-mono font-medium text-gray-900">{property.property_id}</span></p>
                <p className="mb-0">Listed: <span className="font-medium text-gray-900">{new Date(property.created_at).toLocaleDateString()}</span></p>
                {property.published_at && (
                  <p className="mb-0">Published: <span className="font-medium text-gray-900">{new Date(property.published_at).toLocaleDateString()}</span></p>
                )}
              </div>
            </Card>
          </div>

          {/* Sidebar - Platform Enquiry */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Interested in this property?</h2>
              <p className="text-sm text-gray-600 mb-5">
                Submit an enquiry through PrimeCommercial and our advisory team will coordinate your visit.
              </p>

              <div className="space-y-3 mb-6">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Phone className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500 mb-0">Platform Desk</p>
                    <p className="font-medium text-gray-900 text-sm mb-0">+91 22 1234 5678</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Mail className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500 mb-0">Email Desk</p>
                    <p className="font-medium text-gray-900 text-sm mb-0">info@primecommercial.com</p>
                  </div>
                </div>
              </div>

              <Button
                fullWidth
                size="lg"
                onClick={() => setShowEnquiryModal(true)}
                leftIcon={<Mail className="w-5 h-5" />}
              >
                Submit Enquiry
              </Button>

              <Button
                fullWidth
                variant="outline"
                size="lg"
                className="mt-3"
                leftIcon={<Calendar className="w-5 h-5" />}
                onClick={() => setShowEnquiryModal(true)}
              >
                Request Property Visit
              </Button>

              <div className="mt-6 pt-5 border-t border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Share this property</h3>
                <div className="flex space-x-3">
                  <button
                    type="button"
                    className="flex-1 btn-ghost border border-gray-200"
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({ title: property.title, url: window.location.href }).catch(() => {})
                      } else {
                        handleCopyLink()
                      }
                    }}
                    aria-label="Share property"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="text-sm">Share</span>
                  </button>
                  <button
                    type="button"
                    className="flex-1 btn-ghost border border-gray-200"
                    onClick={handleCopyLink}
                    aria-label="Copy link"
                  >
                    <Link2 className="w-4 h-4" />
                    <span className="text-sm">Copy Link</span>
                  </button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Enquiry Modal */}
      {showEnquiryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setShowEnquiryModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Submit Enquiry & Visit Request</h3>
              <button
                type="button"
                onClick={() => setShowEnquiryModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEnquirySubmit} className="p-5 space-y-4">
              <Input
                label="Full Name"
                value={enquiryForm.customer_name}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, customer_name: e.target.value }))}
                placeholder="Your full name"
                required
              />
              <Input
                label="Email"
                type="email"
                value={enquiryForm.customer_email}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, customer_email: e.target.value }))}
                placeholder="you@example.com"
                required
              />
              <Input
                label="Phone Number"
                type="tel"
                value={enquiryForm.customer_phone}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, customer_phone: e.target.value }))}
                placeholder="+91 98765 43210"
                required
              />
              <Textarea
                label="Message"
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                placeholder="Tell us about your requirements..."
                rows={3}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Preferred Visit Date"
                  type="date"
                  value={enquiryForm.preferred_visit_date}
                  onChange={(e) => setEnquiryForm((prev) => ({ ...prev, preferred_visit_date: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                />
                <Input
                  label="Preferred Visit Time"
                  type="time"
                  value={enquiryForm.preferred_visit_time}
                  onChange={(e) => setEnquiryForm((prev) => ({ ...prev, preferred_visit_time: e.target.value }))}
                />
              </div>
              <div className="flex space-x-3 pt-2">
                <Button type="button" variant="ghost" fullWidth onClick={() => setShowEnquiryModal(false)}>
                  Cancel
                </Button>
                <Button fullWidth type="submit" loading={submittingEnquiry}>
                  Submit Enquiry
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
