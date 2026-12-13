import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Search, MapPin, TrendingUp, Shield, Users, ArrowRight, Building, Warehouse, Store, Factory, Home } from 'lucide-react'
import Button from '../../components/common/Button'
import { PropertyCard } from '../../components/common/Card'
import { propertyAPI } from '../../services/api'

const categories = [
  { name: 'Commercial Shops', icon: Store, count: 245, href: '/properties?category=commercial_shop' },
  { name: 'Office Spaces', icon: Building, count: 189, href: '/properties?category=office_space' },
  { name: 'Warehouses', icon: Warehouse, count: 156, href: '/properties?category=warehouse' },
  { name: 'Industrial Properties', icon: Factory, count: 98, href: '/properties?category=industrial' },
  { name: 'Showrooms', icon: Store, count: 67, href: '/properties?category=showroom' },
  { name: 'Commercial Buildings', icon: Building2, count: 43, href: '/properties?category=commercial_building' },
  { name: 'Commercial Land', icon: Home, count: 34, href: '/properties?category=commercial_land' },
]

const features = [
  { icon: Shield, title: 'Verified Listings', description: 'All properties are manually verified by our team before publishing.' },
  { icon: Search, title: 'Advanced Search', description: 'Filter by location, price, area, category, and more with ease.' },
  { icon: TrendingUp, title: 'Market Insights', description: 'Access real-time market data and property valuation trends.' },
  { icon: Users, title: 'Expert Support', description: 'Dedicated advisors to help you find the perfect commercial space.' },
]

const stats = [
  { label: 'Properties Listed', value: '1,200+', icon: Building2 },
  { label: 'Happy Clients', value: '5,000+', icon: Users },
  { label: 'Cities Covered', value: '50+', icon: MapPin },
  { label: 'Successful Deals', value: '800+', icon: TrendingUp },
]

export default function HomePage() {
  const navigate = useNavigate()
  const [featuredProperties, setFeaturedProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [heroSearch, setHeroSearch] = useState({
    search: '',
    category: '',
    property_type: '',
  })

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        let response = await propertyAPI.list({ is_featured: true, limit: 6 })
        let items = response.data?.success ? (response.data.data.results || response.data.data) : []
        if (!items || items.length === 0) {
          response = await propertyAPI.list({ limit: 6 })
          items = response.data?.success ? (response.data.data.results || response.data.data) : []
        }
        setFeaturedProperties(items || [])
      } catch (error) {
        console.error('Failed to fetch featured properties:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchFeatured()
  }, [])

  const handleHeroSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (heroSearch.search.trim()) params.set('search', heroSearch.search.trim())
    if (heroSearch.category) params.set('category', heroSearch.category)
    if (heroSearch.property_type) params.set('property_type', heroSearch.property_type)
    const qs = params.toString()
    navigate(qs ? `/properties?${qs}` : '/properties')
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-primary-900 via-primary-800 to-primary-900 text-white pb-16">
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10 pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900/50 to-transparent pointer-events-none" aria-hidden="true" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 relative">
          <div className="max-w-3xl">
            <span className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/20 text-white">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" aria-hidden="true" />
              <span>Verified commercial properties across India</span>
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6 text-white">
              Find Your Perfect{' '}
              <span className="text-amber-400">Commercial Space</span>
            </h1>
            <p className="text-base sm:text-xl text-gray-200 mb-8 max-w-2xl">
              India&apos;s trusted marketplace for buying, selling, and leasing commercial properties.
              Verified listings, expert guidance, and seamless transactions.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/properties">
                <Button size="lg" rightIcon={<ArrowRight className="w-5 h-5" />}>
                  Explore Properties
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outlineLight" size="lg">
                  List Your Property
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
          <form onSubmit={handleHeroSearch} className="bg-white rounded-2xl shadow-xl p-5 sm:p-6 border border-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label htmlFor="hero-search" className="block text-sm font-medium text-gray-900 mb-2">
                  Keyword / Location
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="hero-search"
                    type="search"
                    value={heroSearch.search}
                    onChange={(e) => setHeroSearch((prev) => ({ ...prev, search: e.target.value }))}
                    placeholder="e.g. Office space in Mumbai"
                    className="w-full pl-10 pr-4 py-2.5 text-base text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hero-category" className="block text-sm font-medium text-gray-900 mb-2">
                  Property Type
                </label>
                <select
                  id="hero-category"
                  value={heroSearch.category}
                  onChange={(e) => setHeroSearch((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full py-2.5 px-4 text-base text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none bg-[url('data:image/svg+xml,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 fill=%27none%27 viewBox=%270 0 20 20%27%3e%3cpath stroke=%27%236b7280%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27 stroke-width=%271.5%27 d=%27M6 8l4 4 4-4%27/%3e%3c/svg%3e')] bg-[length:1.25rem_1.25rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-10"
                >
                  <option value="">All Categories</option>
                  <option value="commercial_shop">Commercial Shops</option>
                  <option value="office_space">Office Spaces</option>
                  <option value="warehouse">Warehouses</option>
                  <option value="industrial">Industrial Properties</option>
                  <option value="showroom">Showrooms</option>
                  <option value="commercial_building">Commercial Buildings</option>
                  <option value="commercial_land">Commercial Land</option>
                </select>
              </div>
              <div>
                <label htmlFor="hero-transaction" className="block text-sm font-medium text-gray-900 mb-2">
                  Transaction Type
                </label>
                <select
                  id="hero-transaction"
                  value={heroSearch.property_type}
                  onChange={(e) => setHeroSearch((prev) => ({ ...prev, property_type: e.target.value }))}
                  className="w-full py-2.5 px-4 text-base text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none bg-[url('data:image/svg+xml,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 fill=%27none%27 viewBox=%270 0 20 20%27%3e%3cpath stroke=%27%236b7280%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27 stroke-width=%271.5%27 d=%27M6 8l4 4 4-4%27/%3e%3c/svg%3e')] bg-[length:1.25rem_1.25rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-10"
                >
                  <option value="">Sale / Rent</option>
                  <option value="sale">For Sale</option>
                  <option value="rent">For Rent</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" size="md" fullWidth className="h-[46px]" leftIcon={<Search className="w-5 h-5" />}>
                  Search Properties
                </Button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-7 h-7 text-primary-600" aria-hidden="true" />
                </div>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{stat.value}</p>
                <p className="text-sm sm:text-base text-gray-600 mb-0">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Browse by Category</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-0">Explore our extensive portfolio of commercial properties across all major categories</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {categories.map((category) => (
              <Link key={category.name} to={category.href} className="group">
                <div className="h-full bg-gray-50 rounded-xl p-5 text-center hover:bg-primary-50 hover:border-primary-200 border border-gray-100 transition-all duration-300">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary-600 transition-colors">
                    <category.icon className="w-6 h-6 text-primary-600 group-hover:text-white transition-colors" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-1 group-hover:text-primary-600 transition-colors">{category.name}</h3>
                  <p className="text-xs text-gray-500 mb-0">{category.count}+ listings</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Featured Properties</h2>
              <p className="text-gray-600 mt-1 mb-0">Handpicked premium commercial spaces ready for business</p>
            </div>
            <Link to="/properties" className="text-primary-600 hover:text-primary-700 font-medium flex items-center space-x-1 whitespace-nowrap">
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
                  <div className="aspect-[4/3] bg-gray-200 rounded-lg mb-4" />
                  <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
                  <div className="h-4 bg-gray-200 rounded w-full mb-2" />
                </div>
              ))}
            </div>
          ) : featuredProperties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No featured properties yet</h3>
              <p className="text-gray-500 mb-0">Check back soon for premium listings</p>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Why Choose PrimeCommercial?</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-0">We make commercial real estate simple, transparent, and secure</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div key={feature.title} className="p-6 bg-gray-50 rounded-xl hover:bg-primary-50 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600 mb-0">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 text-white">Ready to Find Your Commercial Space?</h2>
          <p className="text-gray-300 text-base sm:text-lg mb-8 max-w-2xl mx-auto">
            Join thousands of businesses that found their perfect location through PrimeCommercial
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/properties">
              <Button size="lg" variant="secondary" rightIcon={<ArrowRight className="w-5 h-5" />}>
                Browse Properties
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outlineLight">
                Contact Our Team
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
