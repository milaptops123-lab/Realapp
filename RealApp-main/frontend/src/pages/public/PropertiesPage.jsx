import React, { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Filter, X, ChevronLeft, ChevronRight, Building2 } from 'lucide-react'
import Button from '../../components/common/Button'
import { Input, Select } from '../../components/common/Input'
import { Card, PropertyCard } from '../../components/common/Card'
import { propertyAPI } from '../../services/api'

const categoryOptions = [
  { value: '', label: 'All Categories' },
  { value: 'commercial_shop', label: 'Commercial Shops' },
  { value: 'office_space', label: 'Office Spaces' },
  { value: 'warehouse', label: 'Warehouses' },
  { value: 'industrial', label: 'Industrial Properties' },
  { value: 'showroom', label: 'Showrooms' },
  { value: 'commercial_building', label: 'Commercial Buildings' },
  { value: 'commercial_land', label: 'Commercial Land' },
]

const transactionOptions = [
  { value: '', label: 'Sale / Rent' },
  { value: 'sale', label: 'For Sale' },
  { value: 'rent', label: 'For Rent' },
]

const sortOptions = [
  { value: '-created_at', label: 'Newest First' },
  { value: 'created_at', label: 'Oldest First' },
  { value: '-expected_price', label: 'Price: High to Low' },
  { value: 'expected_price', label: 'Price: Low to High' },
  { value: '-views_count', label: 'Most Viewed' },
  { value: 'title', label: 'Name: A-Z' },
  { value: '-title', label: 'Name: Z-A' },
]

export default function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 12

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    property_type: searchParams.get('property_type') || '',
    city: searchParams.get('city') || '',
    state: searchParams.get('state') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    min_area: searchParams.get('min_area') || '',
    max_area: searchParams.get('max_area') || '',
    ordering: searchParams.get('ordering') || '-created_at',
  })
  const [showFilters, setShowFilters] = useState(false)
  const [cities, setCities] = useState([])

  // Sync when URL query params change (e.g. clicking a category or searching from Header)
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: searchParams.get('search') || '',
      category: searchParams.get('category') || '',
      property_type: searchParams.get('property_type') || '',
      city: searchParams.get('city') || '',
    }))
    setCurrentPage(1)
  }, [searchParams])

  // Fetch cities for dropdown
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const response = await propertyAPI.list({ limit: 500 })
        if (response.data.success) {
          const uniqueCities = [
            ...new Set(
              (response.data.data.results || response.data.data)
                .map((p) => p.city)
                .filter(Boolean)
            ),
          ].sort()
          setCities(uniqueCities)
        }
      } catch (error) {
        console.error('Failed to fetch cities:', error)
      }
    }
    fetchCities()
  }, [])

  const fetchProperties = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, v]) => v !== '' && v !== null)
        ),
      }
      const response = await propertyAPI.list(params)
      if (response.data.success) {
        const data = response.data.data
        setProperties(data.results || data || [])
        setTotalCount(data.count || 0)
      }
    } catch (error) {
      console.error('Failed to fetch properties:', error)
    } finally {
      setLoading(false)
    }
  }, [currentPage, filters, pageSize])

  useEffect(() => {
    fetchProperties()
  }, [fetchProperties])

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      property_type: '',
      city: '',
      state: '',
      min_price: '',
      max_price: '',
      min_area: '',
      max_area: '',
      ordering: '-created_at',
    })
    setSearchParams({})
    setCurrentPage(1)
  }

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) => k !== 'ordering' && v !== '' && v !== null
  ).length
  const hasActiveFilters = activeFilterCount > 0 || filters.ordering !== '-created_at'
  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Commercial Properties</h1>
              <p className="text-gray-600 mt-1 mb-0">
                {totalCount} {totalCount === 1 ? 'property' : 'properties'} available
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden btn-secondary flex items-center space-x-2 px-4 py-2"
              >
                <Filter className="w-5 h-5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="bg-primary-600 text-white text-xs px-2 py-0.5 rounded-full">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <Link to="/owner/submit-property" className="btn-primary">
                <Building2 className="w-5 h-5" />
                <span>List Property</span>
              </Link>
            </div>
          </div>

          {/* Mobile Filters */}
          {showFilters && (
            <div className="mt-6 animate-slide-down lg:hidden">
              <FiltersPanel
                filters={filters}
                onFilterChange={handleFilterChange}
                onClearFilters={clearFilters}
                cities={cities}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="lg:w-72 flex-shrink-0 hidden lg:block">
            <div className="sticky top-24">
              <FiltersPanel
                filters={filters}
                onFilterChange={handleFilterChange}
                onClearFilters={clearFilters}
                cities={cities}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          </aside>

          {/* Properties Grid */}
          <div className="flex-1 min-w-0">
            {/* Sort & View Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div className="flex items-center space-x-2">
                <label htmlFor="sort" className="text-sm font-medium text-gray-700 whitespace-nowrap">
                  Sort by:
                </label>
                <select
                  id="sort"
                  value={filters.ordering}
                  onChange={(e) => handleFilterChange('ordering', e.target.value)}
                  className="px-3 py-2 text-sm text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
                    <div className="aspect-[4/3] bg-gray-200 rounded-lg mb-4" />
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
                    <div className="h-4 bg-gray-200 rounded w-full mb-2" />
                  </div>
                ))}
              </div>
            ) : properties.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {properties.map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav className="mt-8 flex items-center justify-center space-x-2" aria-label="Pagination">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="btn-ghost px-3 py-2 disabled:opacity-50"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum
                      if (totalPages <= 5) {
                        pageNum = i + 1
                      } else if (currentPage <= 3) {
                        pageNum = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i
                      } else {
                        pageNum = currentPage - 2 + i
                      }
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                            currentPage === pageNum
                              ? 'bg-primary-600 text-white'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                          aria-label={`Page ${pageNum}`}
                          aria-current={currentPage === pageNum ? 'page' : undefined}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="btn-ghost px-3 py-2 disabled:opacity-50"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
                <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No properties found</h3>
                <p className="text-gray-500 mb-6">Try adjusting your filters or search criteria</p>
                <Button variant="outline" onClick={clearFilters} leftIcon={<X className="w-4 h-4" />}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function FiltersPanel({ filters, onFilterChange, onClearFilters, cities, hasActiveFilters }) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-5">
        <Input
          label="Keyword"
          placeholder="Search properties..."
          value={filters.search}
          onChange={(e) => onFilterChange('search', e.target.value)}
        />

        <Select
          label="Category"
          options={categoryOptions}
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
        />

        <Select
          label="Transaction Type"
          options={transactionOptions}
          value={filters.property_type}
          onChange={(e) => onFilterChange('property_type', e.target.value)}
        />

        <Select
          label="City"
          options={[{ value: '', label: 'All Cities' }, ...cities.map((c) => ({ value: c, label: c }))]}
          value={filters.city}
          onChange={(e) => onFilterChange('city', e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Price (₹)"
            type="number"
            placeholder="Min"
            value={filters.min_price}
            onChange={(e) => onFilterChange('min_price', e.target.value)}
          />
          <Input
            label="Max Price (₹)"
            type="number"
            placeholder="Max"
            value={filters.max_price}
            onChange={(e) => onFilterChange('max_price', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Area (sq ft)"
            type="number"
            placeholder="Min"
            value={filters.min_area}
            onChange={(e) => onFilterChange('min_area', e.target.value)}
          />
          <Input
            label="Max Area (sq ft)"
            type="number"
            placeholder="Max"
            value={filters.max_area}
            onChange={(e) => onFilterChange('max_area', e.target.value)}
          />
        </div>
      </div>
    </Card>
  )
}
