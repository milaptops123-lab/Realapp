import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronLeft, ChevronRight, Building2, Globe, Loader2, ToggleRight, Star, X } from 'lucide-react'
import { propertyAPI, extractErrorMessage } from '../../services/api'
import { Card, formatIndianPrice } from '../../components/common/Card'
import Button from '../../components/common/Button'
import { Input, Select } from '../../components/common/Input'
import toast from 'react-hot-toast'

const availabilityOptions = [
  { value: '', label: 'All Availability' },
  { value: 'available', label: 'Available' },
  { value: 'under_negotiation', label: 'Under Negotiation' },
  { value: 'sold', label: 'Sold' },
  { value: 'leased', label: 'Leased' },
  { value: 'off_market', label: 'Off Market' },
]

export default function PublishedProperties() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [filters, setFilters] = useState({
    category: '',
    property_type: '',
    city: '',
    search: '',
    availability: '',
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const pageSize = 15

  const fetchPublished = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        status: 'published',
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
      }
      const response = await propertyAPI.list(params)
      if (response.data.success) {
        const data = response.data.data
        setProperties(data.results || data || [])
        setTotalPages(Math.max(1, Math.ceil((data.count || 0) / pageSize)))
      }
    } catch (error) {
      toast.error('Failed to load published properties')
    } finally {
      setLoading(false)
    }
  }, [filters, currentPage])

  useEffect(() => {
    fetchPublished()
  }, [fetchPublished])

  const handleAdminAction = async (id, action, extra = {}) => {
    setActionLoading(id)
    try {
      const res = await propertyAPI.adminAction(id, { action, ...extra })
      toast.success(res.data?.message || 'Property updated')
      fetchPublished()
    } catch (error) {
      toast.error(extractErrorMessage(error, `Failed to ${action} property`))
    } finally {
      setActionLoading(null)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const hasActiveFilters = Object.values(filters).some((v) => v)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Published Properties</h1>
        <p className="text-gray-600 mt-1 mb-0">Manage live property listings, featured status, and availability</p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search by title, ID, location..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              leftIcon={<Search className="w-5 h-5" />}
            />
          </div>
          <Select
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              { value: 'commercial_shop', label: 'Commercial Shop' },
              { value: 'office_space', label: 'Office Space' },
              { value: 'warehouse', label: 'Warehouse' },
              { value: 'industrial', label: 'Industrial' },
              { value: 'showroom', label: 'Showroom' },
              { value: 'commercial_building', label: 'Commercial Building' },
              { value: 'commercial_land', label: 'Commercial Land' },
            ]}
          />
          <Select
            value={filters.property_type}
            onChange={(e) => handleFilterChange('property_type', e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              { value: 'sale', label: 'For Sale' },
              { value: 'rent', label: 'For Rent' },
            ]}
          />
          <Select
            value={filters.availability}
            onChange={(e) => handleFilterChange('availability', e.target.value)}
            options={availabilityOptions}
          />
          <div className="flex gap-2">
            <Input
              placeholder="City"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
            {hasActiveFilters && (
              <Button
                variant="outline"
                onClick={() => setFilters({ category: '', property_type: '', city: '', search: '', availability: '' })}
                title="Clear"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Properties Table */}
      {loading ? (
        <Card>
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-4" />
            <p className="text-gray-500 mb-0">Loading properties...</p>
          </div>
        </Card>
      ) : properties.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Property</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Owner</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Availability</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Featured</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {properties.map((property) => {
                  const imgUrl = property.images?.[0]?.image_url || property.primary_image
                  return (
                    <tr key={property.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          {imgUrl ? (
                            <img src={imgUrl} alt={property.title} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <Building2 className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate max-w-[180px] mb-0">{property.title}</p>
                            <p className="text-xs text-gray-500 mb-0">{property.property_id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900 text-sm mb-0">{property.owner_name || 'Owner'}</p>
                        <p className="text-xs text-gray-500 mb-0">{property.owner_email || ''}</p>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">{formatIndianPrice(property.expected_price)}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                        {property.city}, {property.state}
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={property.availability}
                          onChange={(e) => handleAdminAction(property.id, 'set_availability', { availability: e.target.value })}
                          disabled={actionLoading === property.id}
                          className="text-xs font-semibold rounded-lg border border-gray-200 bg-white px-2.5 py-1.5"
                        >
                          {availabilityOptions.filter((o) => o.value).map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleAdminAction(property.id, property.is_featured ? 'unfeature' : 'feature')}
                          disabled={actionLoading === property.id}
                          className={`badge cursor-pointer border-0 ${property.is_featured ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}
                        >
                          <Star className="w-3.5 h-3.5 mr-1" />
                          {property.is_featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <Link
                            to={`/properties/${property.id}`}
                            className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="View Public Page"
                          >
                            <Globe className="w-5 h-5" />
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAdminAction(property.id, 'unpublish')}
                            loading={actionLoading === property.id}
                            className="text-gray-600 hover:bg-gray-100"
                          >
                            <ToggleRight className="w-4 h-4" />
                            Unpublish
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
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
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No published properties</h3>
          <p className="text-gray-500 mb-0">Properties will appear here once approved and published</p>
        </Card>
      )}
    </div>
  )
}
