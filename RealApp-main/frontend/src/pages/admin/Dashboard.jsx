import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Users, Mail, TrendingUp, Clock, CheckCircle, Loader2, Activity, DollarSign } from 'lucide-react'
import { propertyAPI, enquiryAPI, userAPI } from '../../services/api'
import { Card, CardBody, formatIndianPrice } from '../../components/common/Card'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    properties: { total: 0, pending: 0, approved: 0, published: 0, rejected: 0, draft: 0 },
    enquiries: { total: 0, new: 0, contacted: 0, site_visit_scheduled: 0, negotiation: 0, converted: 0, closed: 0 },
    users: { total: 0, owners: 0, customers: 0, active: 0 },
    revenue: { total: 0, avg: 0 },
  })
  const [recentProperties, setRecentProperties] = useState([])
  const [recentEnquiries, setRecentEnquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [propStats, enqStats, userList, recentProps, recentEnqs] = await Promise.all([
        propertyAPI.statistics(),
        enquiryAPI.statistics(),
        userAPI.list({ limit: 500 }),
        propertyAPI.list({ limit: 5, ordering: '-created_at' }),
        enquiryAPI.list({ limit: 5, ordering: '-created_at' }),
      ])

      if (propStats.data.success) {
        setStats((prev) => ({
          ...prev,
          properties: propStats.data.data,
          revenue: propStats.data.data.total_value || { total: 0, avg: 0 },
        }))
      }
      if (enqStats.data.success) {
        setStats((prev) => ({ ...prev, enquiries: enqStats.data.data }))
      }
      if (userList.data.success) {
        const users = userList.data.data.results || userList.data.data || []
        setStats((prev) => ({
          ...prev,
          users: {
            total: userList.data.data.count ?? users.length,
            owners: users.filter((u) => u.role === 'owner').length,
            customers: users.filter((u) => u.role === 'customer').length,
            active: users.filter((u) => u.is_active).length,
          },
        }))
      }
      if (recentProps.data.success) {
        setRecentProperties(recentProps.data.data.results || recentProps.data.data || [])
      }
      if (recentEnqs.data.success) {
        setRecentEnquiries(recentEnqs.data.data.results || recentEnqs.data.data || [])
      }
    } catch (error) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Properties', value: stats.properties.total, icon: Building2, color: 'text-primary-600 bg-primary-100', href: '/admin/properties' },
    { label: 'Pending Review', value: stats.properties.pending, icon: Clock, color: 'text-yellow-600 bg-yellow-100', href: '/admin/pending' },
    { label: 'Published', value: stats.properties.published, icon: CheckCircle, color: 'text-green-600 bg-green-100', href: '/admin/published' },
    { label: 'Total Enquiries', value: stats.enquiries.total, icon: Mail, color: 'text-blue-600 bg-blue-100', href: '/admin/enquiries' },
    { label: 'New Enquiries', value: stats.enquiries.new, icon: Activity, color: 'text-purple-600 bg-purple-100', href: '/admin/enquiries' },
    { label: 'Total Users', value: stats.users.total, icon: Users, color: 'text-indigo-600 bg-indigo-100', href: '/admin/users' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1 mb-0">Overview of your commercial real estate platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <Link key={stat.label} to={stat.href} className="card p-5 hover:shadow-lg transition-shadow group">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-gray-600 mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 mb-0">{Number(stat.value || 0).toLocaleString('en-IN')}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${stat.color} group-hover:scale-105 transition-transform`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Portfolio Value Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 border-l-4 border-l-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Published Portfolio Value</p>
              <p className="text-2xl font-bold text-gray-900 mb-0">{formatIndianPrice(stats.revenue?.total || 0)}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>
        <Card className="p-6 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Average Published Price</p>
              <p className="text-2xl font-bold text-gray-900 mb-0">{formatIndianPrice(stats.revenue?.avg || 0)}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">Recent Properties</h3>
            <Link to="/admin/properties" className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All</Link>
          </div>
          <div className="divide-y divide-gray-200">
            {recentProperties.length > 0 ? (
              recentProperties.map((property) => {
                const imgUrl = property.images?.[0]?.image_url || property.primary_image
                return (
                  <div key={property.id} className="p-4 flex items-center justify-between gap-4 hover:bg-gray-50">
                    <div className="flex items-center space-x-3 min-w-0">
                      {imgUrl ? (
                        <img src={imgUrl} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate mb-0">{property.title}</p>
                        <p className="text-xs text-gray-500 mb-0">{property.property_id}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`badge ${property.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : property.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {property.status}
                      </span>
                      <p className="text-sm font-medium text-gray-900 mt-1 mb-0">{formatIndianPrice(property.expected_price)}</p>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="p-8 text-center text-gray-500">No recent properties</div>
            )}
          </div>
        </Card>

        <Card>
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">Recent Enquiries</h3>
            <Link to="/admin/enquiries" className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All</Link>
          </div>
          <div className="divide-y divide-gray-200">
            {recentEnquiries.length > 0 ? (
              recentEnquiries.map((enquiry) => (
                <div key={enquiry.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate mb-0">{enquiry.customer_name}</p>
                      <p className="text-sm text-gray-500 truncate mb-0">{enquiry.property?.title || 'Property'}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`badge ${enquiry.status === 'new' ? 'bg-blue-100 text-blue-800' : enquiry.status === 'converted' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {enquiry.status}
                      </span>
                      <p className="text-xs text-gray-500 mt-1 mb-0">{new Date(enquiry.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">No recent enquiries</div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardBody>
          <h3 className="text-base font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/admin/pending" className="card p-5 text-center hover:shadow-lg transition-shadow group">
              <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center mx-auto mb-3 group-hover:bg-yellow-600 transition-colors">
                <Clock className="w-6 h-6 text-yellow-600 group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">Review Pending</h4>
              <p className="text-sm text-gray-500 mb-0">{stats.properties.pending} awaiting review</p>
            </Link>
            <Link to="/admin/enquiries" className="card p-5 text-center hover:shadow-lg transition-shadow group">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mx-auto mb-3 group-hover:bg-blue-600 transition-colors">
                <Mail className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">Manage Enquiries</h4>
              <p className="text-sm text-gray-500 mb-0">{stats.enquiries.new} new enquiries</p>
            </Link>
            <Link to="/admin/users" className="card p-5 text-center hover:shadow-lg transition-shadow group">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center mx-auto mb-3 group-hover:bg-indigo-600 transition-colors">
                <Users className="w-6 h-6 text-indigo-600 group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">Manage Users</h4>
              <p className="text-sm text-gray-500 mb-0">{stats.users.total} registered users</p>
            </Link>
            <Link to="/admin/properties" className="card p-5 text-center hover:shadow-lg transition-shadow group">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary-600 transition-colors">
                <Building2 className="w-6 h-6 text-primary-600 group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">All Properties</h4>
              <p className="text-sm text-gray-500 mb-0">{stats.properties.total} total properties</p>
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
