import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Clock, Eye, AlertTriangle, CheckCircle, XCircle, TrendingUp, Plus, Loader2 } from 'lucide-react'
import { propertyAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Card, CardBody, formatIndianPrice } from '../../components/common/Card'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const statusConfig = {
  published: { label: 'Published', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
  approved: { label: 'Approved', icon: CheckCircle, color: 'bg-blue-100 text-blue-800' },
  pending: { label: 'Pending Review', icon: Clock, color: 'bg-yellow-100 text-yellow-800' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-red-100 text-red-800' },
  draft: { label: 'Draft', icon: AlertTriangle, color: 'bg-gray-100 text-gray-800' },
  unpublished: { label: 'Unpublished', icon: XCircle, color: 'bg-gray-100 text-gray-800' },
}

export default function OwnerDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    pending: 0,
    rejected: 0,
    totalViews: 0,
    totalEnquiries: 0,
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const propsRes = await propertyAPI.list({ limit: 100 })
        if (propsRes.data.success) {
          const props = propsRes.data.data.results || propsRes.data.data || []
          setProperties(props)

          const total = props.length
          const published = props.filter((p) => p.status === 'published').length
          const pending = props.filter((p) => p.status === 'pending').length
          const rejected = props.filter((p) => p.status === 'rejected').length
          const totalViews = props.reduce((sum, p) => sum + (p.views_count || 0), 0)
          const totalEnquiries = props.reduce((sum, p) => sum + (p.enquiries_count || 0), 0)

          setStats({ total, published, pending, rejected, totalViews, totalEnquiries })
        }
      } catch (error) {
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [user?.id])

  const statCards = [
    { label: 'Total Properties', value: stats.total, icon: Building2, color: 'text-primary-600 bg-primary-100' },
    { label: 'Published', value: stats.published, icon: CheckCircle, color: 'text-green-600 bg-green-100' },
    { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-yellow-600 bg-yellow-100' },
    { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-red-600 bg-red-100' },
    { label: 'Total Views', value: stats.totalViews.toLocaleString('en-IN'), icon: Eye, color: 'text-blue-600 bg-blue-100' },
    { label: 'Enquiries', value: stats.totalEnquiries, icon: TrendingUp, color: 'text-purple-600 bg-purple-100' },
  ]

  const recentProperties = properties.slice(0, 6)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.first_name || user?.username}!</h1>
          <p className="text-gray-600 mt-1 mb-0">Here&apos;s an overview of your property portfolio</p>
        </div>
        <Link to="/owner/submit-property">
          <Button leftIcon={<Plus className="w-5 h-5" />}>Add New Property</Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-gray-600 mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 mb-0">{stat.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Recent Properties */}
      <div>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold text-gray-900">Recent Properties</h2>
          <Link to="/owner/my-properties" className="text-primary-600 hover:text-primary-700 font-medium text-sm">
            View All →
          </Link>
        </div>

        {recentProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProperties.map((property) => {
              const config = statusConfig[property.status] || statusConfig.draft
              const StatusIcon = config.icon
              const imgUrl = property.images?.[0]?.image_url || property.primary_image

              return (
                <Card
                  key={property.id}
                  hover
                  onClick={() => navigate('/owner/my-properties')}
                  className="group cursor-pointer"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={property.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Building2 className="w-12 h-12 text-gray-400" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3">
                      <span className={`badge ${config.color} gap-1`}>
                        <StatusIcon className="w-3 h-3" />
                        {config.label}
                      </span>
                    </div>
                  </div>
                  <CardBody className="pb-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-base font-semibold text-gray-900 line-clamp-1 group-hover:text-primary-600 transition-colors">
                        {property.title}
                      </h3>
                      <span className="text-base font-bold text-primary-600 whitespace-nowrap">
                        {formatIndianPrice(property.expected_price)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-500 mb-3">
                      <Building2 className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{property.city}, {property.state}</span>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <span className="flex items-center space-x-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{property.views_count || 0} views</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{property.enquiries_count || 0} enquiries</span>
                      </span>
                    </div>
                  </CardBody>
                </Card>
              )
            })}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No properties yet</h3>
            <p className="text-gray-500 mb-6">Get started by adding your first commercial property</p>
            <Link to="/owner/submit-property">
              <Button leftIcon={<Plus className="w-5 h-5" />}>Add Property</Button>
            </Link>
          </Card>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/owner/submit-property" className="card p-6 text-center hover:shadow-lg transition-shadow group">
          <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-600 transition-colors">
            <Plus className="w-7 h-7 text-primary-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">Add Property</h3>
          <p className="text-sm text-gray-500 mb-0">Submit a new commercial property for review</p>
        </Link>
        <Link to="/owner/my-properties" className="card p-6 text-center hover:shadow-lg transition-shadow group">
          <div className="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-green-600 transition-colors">
            <Building2 className="w-7 h-7 text-green-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">My Properties</h3>
          <p className="text-sm text-gray-500 mb-0">View and manage all your property listings</p>
        </Link>
        <Link to="/owner/submission-status" className="card p-6 text-center hover:shadow-lg transition-shadow group">
          <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-600 transition-colors">
            <Clock className="w-7 h-7 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">Submission Status</h3>
          <p className="text-sm text-gray-500 mb-0">Track the approval status of your submissions</p>
        </Link>
      </div>
    </div>
  )
}
