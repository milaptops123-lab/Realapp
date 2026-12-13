import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Building2, Upload, X, MapPin, DollarSign, Maximize2, Loader2,
  CheckCircle2, ChevronLeft, ChevronRight
} from 'lucide-react'
import { propertyAPI, extractErrorMessage } from '../../services/api'
import { Card } from '../../components/common/Card'
import { Input, Textarea, Select, Checkbox } from '../../components/common/Input'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const categoryOptions = [
  { value: 'commercial_shop', label: 'Commercial Shop' },
  { value: 'office_space', label: 'Office Space' },
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'industrial', label: 'Industrial Property' },
  { value: 'showroom', label: 'Showroom' },
  { value: 'commercial_building', label: 'Commercial Building' },
  { value: 'commercial_land', label: 'Commercial Land' },
]

const transactionOptions = [
  { value: 'sale', label: 'For Sale' },
  { value: 'rent', label: 'For Rent' },
]

const amenityOptions = [
  'Parking', '24/7 Security', 'Power Backup', 'Air Conditioning', 'Fire Safety',
  'Elevator', 'Conference Room', 'Cafeteria', 'Reception', 'High Speed Internet',
  'CCTV Surveillance', 'Access Control', 'Maintenance Staff', 'Water Supply',
  'Waste Management', 'Green Building', 'LEED Certified', 'BMS System',
  'Loading Dock', 'High Ceiling', 'Mezzanine Floor', 'Cold Storage',
  'Crane Facility', 'Heavy Power Load', 'ETP/STP', 'Rain Water Harvesting',
]

export default function SubmitProperty() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = Boolean(id)

  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEditMode)
  const [images, setImages] = useState([])
  const [existingImages, setExistingImages] = useState([])
  const [deletedImageIds, setDeletedImageIds] = useState([])
  const [selectedAmenities, setSelectedAmenities] = useState([])
  const [customAmenities, setCustomAmenities] = useState('')
  const fileInputRef = useRef(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    property_type: '',
    expected_price: '',
    price_per_sqft: '',
    maintenance_charges: '',
    location: '',
    city: '',
    state: '',
    pincode: '',
    latitude: '',
    longitude: '',
    built_up_area: '',
    land_area: '',
    carpet_area: '',
    number_of_floors: '',
    floor_number: '',
    confirm: false,
  })

  useEffect(() => {
    if (!isEditMode) return
    const loadProperty = async () => {
      try {
        const res = await propertyAPI.get(id)
        if (res.data.success) {
          const p = res.data.data
          setFormData({
            title: p.title || '',
            description: p.description || '',
            category: p.category || '',
            property_type: p.property_type || '',
            expected_price: p.expected_price ?? '',
            price_per_sqft: p.price_per_sqft ?? '',
            maintenance_charges: p.maintenance_charges ?? '',
            location: p.location || '',
            city: p.city || '',
            state: p.state || '',
            pincode: p.pincode || '',
            latitude: p.latitude ?? '',
            longitude: p.longitude ?? '',
            built_up_area: p.built_up_area ?? '',
            land_area: p.land_area ?? '',
            carpet_area: p.carpet_area ?? '',
            number_of_floors: p.number_of_floors ?? '',
            floor_number: p.floor_number ?? '',
            confirm: false,
          })
          setExistingImages(p.images || [])
          const names = (p.amenities || []).map((a) => a.name)
          setSelectedAmenities(names.filter((n) => amenityOptions.includes(n)))
          setCustomAmenities(names.filter((n) => !amenityOptions.includes(n)).join(', '))
        }
      } catch (err) {
        toast.error('Failed to load property details')
        navigate('/owner/my-properties')
      } finally {
        setInitialLoading(false)
      }
    }
    loadProperty()
  }, [id, isEditMode, navigate])

  const steps = [
    { number: 1, title: 'Basic Info', desc: 'Property details & category' },
    { number: 2, title: 'Location', desc: 'Address & area details' },
    { number: 3, title: 'Pricing', desc: 'Price & maintenance charges' },
    { number: 4, title: 'Features', desc: 'Amenities & specifications' },
    { number: 5, title: 'Images', desc: 'Upload property photos' },
    { number: 6, title: 'Review', desc: 'Review & submit' },
  ]

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleAmenityChange = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    )
  }

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`)
        return false
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB limit`)
        return false
      }
      return true
    })

    if (existingImages.length + images.length + validFiles.length > 10) {
      toast.error('Maximum 10 images allowed')
      return
    }

    validFiles.forEach((file) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setImages((prev) => [...prev, { file, preview: ev.target.result, id: Date.now() + Math.random() }])
      }
      reader.readAsDataURL(file)
    })
  }

  const removeImage = (imgId) => {
    setImages((prev) => prev.filter((img) => img.id !== imgId))
  }

  const removeExistingImage = (imgId) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== imgId))
    setDeletedImageIds((prev) => [...prev, imgId])
  }

  const validateStep = () => {
    switch (currentStep) {
      case 1:
        if (!formData.title.trim() || !formData.description.trim() || !formData.category || !formData.property_type) {
          toast.error('Please fill all required fields')
          return false
        }
        return true
      case 2:
        if (!formData.location.trim() || !formData.city.trim() || !formData.state.trim() || !formData.built_up_area) {
          toast.error('Please fill all required fields')
          return false
        }
        return true
      case 3:
        if (!formData.expected_price || Number(formData.expected_price) <= 0) {
          toast.error('Expected price must be greater than zero')
          return false
        }
        return true
      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep()) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length))
    }
  }

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (currentStep < steps.length) {
      nextStep()
      return
    }
    if (!formData.confirm) {
      toast.error('Please confirm the submission details before submitting')
      return
    }
    setLoading(true)

    try {
      const { confirm, ...rawFields } = formData
      const customList = customAmenities.split(',').map((a) => a.trim()).filter(Boolean)
      const allAmenityNames = [...new Set([...selectedAmenities, ...customList])]

      const submitData = {
        ...rawFields,
        expected_price: parseFloat(formData.expected_price),
        built_up_area: parseFloat(formData.built_up_area),
        amenity_names: allAmenityNames,
        images: images.map((img) => img.file),
      }

      if (formData.price_per_sqft !== '') submitData.price_per_sqft = parseFloat(formData.price_per_sqft)
      else delete submitData.price_per_sqft
      if (formData.maintenance_charges !== '') submitData.maintenance_charges = parseFloat(formData.maintenance_charges)
      else delete submitData.maintenance_charges
      if (formData.land_area !== '') submitData.land_area = parseFloat(formData.land_area)
      else delete submitData.land_area
      if (formData.carpet_area !== '') submitData.carpet_area = parseFloat(formData.carpet_area)
      else delete submitData.carpet_area
      if (formData.number_of_floors !== '') submitData.number_of_floors = parseInt(formData.number_of_floors, 10)
      else delete submitData.number_of_floors
      if (formData.floor_number !== '') submitData.floor_number = parseInt(formData.floor_number, 10)
      else delete submitData.floor_number
      if (formData.latitude !== '') submitData.latitude = parseFloat(formData.latitude)
      else delete submitData.latitude
      if (formData.longitude !== '') submitData.longitude = parseFloat(formData.longitude)
      else delete submitData.longitude

      if (isEditMode && deletedImageIds.length > 0) {
        submitData.delete_images = deletedImageIds
      }

      const response = isEditMode
        ? await propertyAPI.update(id, submitData)
        : await propertyAPI.create(submitData)

      if (response.data.success) {
        toast.success(isEditMode ? 'Property updated successfully!' : 'Property submitted for review!')
        navigate('/owner/submission-status')
      }
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to submit property'))
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-5">
            <Input
              label="Property Title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Premium Office Space in Business District"
              required
              leftIcon={<Building2 className="w-5 h-5" />}
            />
            <Textarea
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the property features, location advantages, nearby amenities, etc."
              rows={5}
              required
            />
            <div className="grid md:grid-cols-2 gap-5">
              <Select
                label="Property Category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                options={[{ value: '', label: 'Select Category' }, ...categoryOptions]}
                required
              />
              <Select
                label="Transaction Type"
                name="property_type"
                value={formData.property_type}
                onChange={handleChange}
                options={[{ value: '', label: 'Select Type' }, ...transactionOptions]}
                required
              />
            </div>
          </div>
        )
      case 2:
        return (
          <div className="space-y-5">
            <Input
              label="Location / Address"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g. Bandra Kurla Complex, Near BKC Metro Station"
              required
              leftIcon={<MapPin className="w-5 h-5" />}
            />
            <div className="grid md:grid-cols-3 gap-5">
              <Input
                label="City"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="Mumbai"
                required
              />
              <Input
                label="State"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="Maharashtra"
                required
              />
              <Input
                label="Pincode"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                placeholder="400051"
                maxLength={6}
              />
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <Input
                label="Latitude (Optional)"
                name="latitude"
                type="number"
                step="any"
                value={formData.latitude}
                onChange={handleChange}
                placeholder="19.0760"
              />
              <Input
                label="Longitude (Optional)"
                name="longitude"
                type="number"
                step="any"
                value={formData.longitude}
                onChange={handleChange}
                placeholder="72.8777"
              />
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              <Input
                label="Built-up Area (sq ft)"
                name="built_up_area"
                type="number"
                value={formData.built_up_area}
                onChange={handleChange}
                placeholder="2500"
                required
                leftIcon={<Maximize2 className="w-5 h-5" />}
              />
              <Input
                label="Land Area (sq ft)"
                name="land_area"
                type="number"
                value={formData.land_area}
                onChange={handleChange}
                placeholder="5000"
              />
              <Input
                label="Carpet Area (sq ft)"
                name="carpet_area"
                type="number"
                value={formData.carpet_area}
                onChange={handleChange}
                placeholder="2000"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <Input
                label="Number of Floors"
                name="number_of_floors"
                type="number"
                value={formData.number_of_floors}
                onChange={handleChange}
                placeholder="5"
              />
              <Input
                label="Floor Number (if applicable)"
                name="floor_number"
                type="number"
                value={formData.floor_number}
                onChange={handleChange}
                placeholder="3"
              />
            </div>
          </div>
        )
      case 3:
        return (
          <div className="space-y-5">
            <Input
              label="Expected Price (₹)"
              name="expected_price"
              type="number"
              value={formData.expected_price}
              onChange={handleChange}
              placeholder="50000000"
              required
              leftIcon={<DollarSign className="w-5 h-5" />}
              hint="Enter price in rupees (e.g. 50000000 for ₹5 Cr)"
            />
            <div className="grid md:grid-cols-2 gap-5">
              <Input
                label="Price per sq ft (₹) - Optional"
                name="price_per_sqft"
                type="number"
                value={formData.price_per_sqft}
                onChange={handleChange}
                placeholder="20000"
              />
              <Input
                label="Maintenance Charges (₹/month) - Optional"
                name="maintenance_charges"
                type="number"
                value={formData.maintenance_charges}
                onChange={handleChange}
                placeholder="50000"
              />
            </div>
          </div>
        )
      case 4:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">Select Amenities</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-80 overflow-y-auto p-4 border border-gray-200 rounded-lg bg-gray-50">
                {amenityOptions.map((amenity) => (
                  <label key={amenity} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedAmenities.includes(amenity)}
                      onChange={() => handleAmenityChange(amenity)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700">{amenity}</span>
                  </label>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2 mb-0">{selectedAmenities.length} amenities selected</p>
            </div>
            <Textarea
              label="Additional Amenities (comma separated)"
              name="custom_amenities"
              value={customAmenities}
              onChange={(e) => setCustomAmenities(e.target.value)}
              placeholder="e.g. Helipad, Rooftop Garden, Smart Building System"
              rows={3}
            />
          </div>
        )
      case 5:
        return (
          <div className="space-y-6">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-primary-400 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer block">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-700 font-medium mb-1">Click to upload property photographs</p>
                <p className="text-sm text-gray-500 mb-0">Maximum 10 images, 5MB each. JPG, PNG supported.</p>
              </label>
            </div>

            {existingImages.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-3">Existing Images ({existingImages.length})</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {existingImages.map((img) => (
                    <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                      <img src={img.image_url || img.image} alt="Existing property" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(img.id)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                        aria-label="Remove existing image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {images.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-3">New Images ({images.length})</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img, index) => (
                    <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                      <img src={img.preview} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(img.id)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                        aria-label="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      {index === 0 && existingImages.length === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 bg-primary-600 text-white text-xs px-2 py-0.5 rounded">Primary</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      case 6:
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-6">
              <h4 className="text-base font-semibold text-gray-900 mb-4">Review Your Submission</h4>
              <dl className="grid sm:grid-cols-2 gap-4 text-sm mb-0">
                <div><dt className="text-gray-500">Title</dt><dd className="font-medium text-gray-900">{formData.title}</dd></div>
                <div><dt className="text-gray-500">Category</dt><dd className="font-medium text-gray-900">{categoryOptions.find((c) => c.value === formData.category)?.label}</dd></div>
                <div><dt className="text-gray-500">Type</dt><dd className="font-medium text-gray-900">{transactionOptions.find((t) => t.value === formData.property_type)?.label}</dd></div>
                <div><dt className="text-gray-500">Price</dt><dd className="font-medium text-gray-900">₹{Number(formData.expected_price || 0).toLocaleString('en-IN')}</dd></div>
                <div><dt className="text-gray-500">Location</dt><dd className="font-medium text-gray-900">{formData.location}, {formData.city}, {formData.state}</dd></div>
                <div><dt className="text-gray-500">Built-up Area</dt><dd className="font-medium text-gray-900">{formData.built_up_area} sq ft</dd></div>
                <div><dt className="text-gray-500">Amenities</dt><dd className="font-medium text-gray-900">{selectedAmenities.length} selected</dd></div>
                <div><dt className="text-gray-500">Images</dt><dd className="font-medium text-gray-900">{existingImages.length + images.length} total</dd></div>
              </dl>
            </div>
            <Checkbox
              label="I confirm all information is accurate and I authorize PrimeCommercial to review and verify this property before publication"
              name="confirm"
              checked={formData.confirm}
              onChange={handleChange}
              required
            />
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditMode ? 'Edit Property Listing' : 'Submit New Property'}
        </h1>
        <p className="text-gray-600 mt-1 mb-0">
          All listings require administrator verification and approval before going live.
        </p>
      </div>

      {/* Progress Steps */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center justify-between min-w-[480px]">
          {steps.map((step, index) => (
            <React.Fragment key={step.number}>
              <div className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    currentStep > step.number
                      ? 'bg-green-500 text-white'
                      : currentStep === step.number
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {currentStep > step.number ? <CheckCircle2 className="w-5 h-5" /> : step.number}
                </div>
                <span className="text-xs font-medium text-gray-600 mt-1 text-center whitespace-nowrap px-1">
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-1 mx-2 ${currentStep > step.number ? 'bg-green-500' : 'bg-gray-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900">{steps[currentStep - 1].title}</h2>
            <p className="text-gray-600 text-sm mb-0">{steps[currentStep - 1].desc}</p>
          </div>

          {renderStep()}

          <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
            <div>
              {currentStep > 1 && (
                <Button type="button" variant="outline" onClick={prevStep} leftIcon={<ChevronLeft className="w-4 h-4" />}>
                  Previous
                </Button>
              )}
            </div>
            <div>
              {currentStep < steps.length ? (
                <Button type="button" onClick={nextStep} rightIcon={<ChevronRight className="w-4 h-4" />}>
                  Next
                </Button>
              ) : (
                <Button type="submit" loading={loading}>
                  {isEditMode ? 'Update & Resubmit' : 'Submit for Review'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>
    </div>
  )
}
