import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, ChevronLeft, ChevronRight, Building2, Eye, Trash2,
  CheckCircle, XCircle, Clock, AlertTriangle, Loader2, X
} from 'lucide-react'
import { propertyAPI, extractErrorMessage } from '../../services/api'
import { Card, formatIndianPrice } from '../../components/common/Card'
import Button from '../../components/common/Button'
import { Input, Select } from '../../components/common/Input'
import toast from 'react-hot-toast'

const statusConfig = {
  published: { label: 'Published', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
  approved: { label: 'Approved', icon: CheckCircle, color: 'bg-blue-100 text-blue-800' },
  pending: { label: 'Pending Review', icon: Clock, color: 'bg-yellow-100 text-yellow-800' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-red-100 text-red-800' },
  draft: { label: 'Draft', icon: AlertTriangle, color: 'bg-gray-100 text-gray-800' },
  unpublished: { label: 'Unpublished', icon: XCircle, color: 'bg-gray-100 text-gray-800' },
}

export default function AdminProperties() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    property_type: '',
    city: '',
    search: '',
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const pageSize = 15

  const fetchProperties = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
      }
      const response = await propertyAPI.list(params)
      if (response.data.success) {
        const data = response.data.data
        setProperties(data.results || data || [])
        setTotalPages(Math.max(1, Math.ceil((data.count || 0) / pageSize)))
      }
    } catch (error) {
      toast.error('Failed to load properties')
    } finally {
      setLoading(false)
    }
  }, [filters, currentPage])

  useEffect(() => {
    fetchProperties()
  }, [fetchProperties])

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property? This action cannot be undone.')) {
      return
    }
    setDeletingId(id)
    try {
      await propertyAPI.delete(id)
      toast.success('Property deleted')
      setProperties((prev) => prev.filter((p) => p.id !== id))
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to delete property'))
    } finally {
      setDeletingId(null)
    }
  }

  const handleAdminAction = async (id, action) => {
    let payload = { action }
    if (action === 'reject') {
      const reason = window.prompt('Enter rejection reason:')
      if (reason === null) return
      payload.rejection_reason = reason
    }
    try {
      const res = await propertyAPI.adminAction(id, payload)
      toast.success(res.data?.message || `Action "${action}" completed`)
      fetchProperties()
    } catch (error) {
      toast.error(extractErrorMessage(error, `Failed to ${action} property`))
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const clearFilters = () => {
    setFilters({ status: '', category: '', property_type: '', city: '', search: '' })
    setCurrentPage(1)
  }

  const hasActiveFilters = Object.values(filters).some((v) => v)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">All Properties</h1>
          <p className="text-gray-600 mt-1 mb-0">Manage all property listings on the platform</p>
        </div>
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
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            options={[
              { value: '', label: 'All Status' },
              { value: 'published', label: 'Published' },
              { value: 'approved', label: 'Approved' },
              { value: 'pending', label: 'Pending Review' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'draft', label: 'Draft' },
              { value: 'unpublished', label: 'Unpublished' },
            ]}
          />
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
          <div className="flex gap-2">
            <Input
              placeholder="City"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters} title="Clear Filters">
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {properties.map((property) => {
                  const config = statusConfig[property.status] || statusConfig.draft
                  const StatusIcon = config.icon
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
                        <p className="font-medium text-gray-900 text-sm mb-0">{property.owner_name || property.owner?.username || 'N/A'}</p>
                        <p className="text-xs text-gray-500 mb-0">{property.owner_email || property.owner?.email || ''}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap">
                        {property.category_display || property.category?.replace(/_/g, ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`badge ${property.property_type === 'rent' ? 'bg-primary-100 text-primary-800' : 'bg-amber-100 text-amber-800'}`}>
                          {property.property_type === 'rent' ? 'For Rent' : 'For Sale'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">{formatIndianPrice(property.expected_price)}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                        {property.city}, {property.state}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`badge ${config.color} gap-1`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {config.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          <Link
                            to={`/properties/${property.id}`}
                            className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          {property.status === 'pending' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAdminAction(property.id, 'approve')}
                                className="text-green-600 hover:bg-green-50"
                                title="Approve"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAdminAction(property.id, 'reject')}
                                className="text-red-600 hover:bg-red-50"
                                title="Reject"
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          {(property.status === 'approved' || property.status === 'unpublished') && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleAdminAction(property.id, 'publish')}
                              className="text-blue-600 hover:bg-blue-50"
                            >
                              Publish
                            </Button>
                          )}
                          {property.status === 'published' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleAdminAction(property.id, 'unpublish')}
                              className="text-gray-600 hover:bg-gray-100"
                            >
                              Unpublish
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(property.id)}
                            disabled={deletingId === property.id}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            {deletingId === property.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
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
          <h3 className="text-lg font-medium text-gray-900 mb-2">No properties found</h3>
          <p className="text-gray-500 mb-6">Try adjusting your filters</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} leftIcon={<X className="w-4 h-4" />}>
              Clear All Filters
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}
