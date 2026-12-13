import React, { useState, useEffect, useCallback } from 'react'
import {
  Search, ChevronLeft, ChevronRight, User, Shield, Loader2, Eye,
  Building2, X, CheckCircle, XCircle, FileText
} from 'lucide-react'
import { userAPI, extractErrorMessage } from '../../services/api'
import { Card } from '../../components/common/Card'
import Button from '../../components/common/Button'
import { Input, Select } from '../../components/common/Input'
import toast from 'react-hot-toast'

const roleConfig = {
  admin: { label: 'Admin', color: 'bg-purple-100 text-purple-800', icon: Shield },
  owner: { label: 'Owner', color: 'bg-blue-100 text-blue-800', icon: Building2 },
  customer: { label: 'Customer', color: 'bg-green-100 text-green-800', icon: User },
}

export default function AdminUsers() {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [verifications, setVerifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [filters, setFilters] = useState({ role: '', is_active: '', search: '' })
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const pageSize = 15

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== '')),
      }
      const response = await userAPI.list(params)
      if (response.data.success) {
        const data = response.data.data
        setUsers(data.results || data || [])
        setTotalPages(Math.max(1, Math.ceil((data.count || 0) / pageSize)))
      }
    } catch (error) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [filters, currentPage])

  const fetchVerifications = useCallback(async () => {
    setLoading(true)
    try {
      const response = await userAPI.verifications({ limit: 50 })
      if (response.data.success) {
        setVerifications(response.data.data.results || response.data.data || [])
      }
    } catch (error) {
      toast.error('Failed to load verification requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers()
    } else {
      fetchVerifications()
    }
  }, [activeTab, fetchUsers, fetchVerifications])

  const handleToggleActive = async (id, currentStatus) => {
    setActionLoading(id)
    try {
      await userAPI.toggleActive(id)
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'}`)
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, is_active: !currentStatus } : u)))
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to update user status'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleReviewVerification = async (id, status) => {
    let admin_notes = ''
    if (status === 'rejected') {
      const note = window.prompt('Enter rejection reason (optional):')
      if (note === null) return
      admin_notes = note
    }
    setActionLoading(id)
    try {
      await userAPI.reviewVerification(id, { status, admin_notes })
      toast.success(`Owner verification ${status}`)
      fetchVerifications()
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to update verification'))
    } finally {
      setActionLoading(null)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const hasActiveFilters = Object.values(filters).some((v) => v !== '')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">User &amp; Verification Management</h1>
        <p className="text-gray-600 mt-1 mb-0">Manage customers, property owners, and owner verification requests</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'users' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            All Users
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verifications')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'verifications' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Owner Verifications
          </button>
        </nav>
      </div>

      {activeTab === 'users' ? (
        <>
          <Card className="p-4">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder="Search by name, email, company..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  leftIcon={<Search className="w-5 h-5" />}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  value={filters.role}
                  onChange={(e) => handleFilterChange('role', e.target.value)}
                  options={[
                    { value: '', label: 'All Roles' },
                    { value: 'admin', label: 'Admin' },
                    { value: 'owner', label: 'Property Owner' },
                    { value: 'customer', label: 'Customer' },
                  ]}
                />
              </div>
              <div className="w-full sm:w-36">
                <Select
                  value={filters.is_active}
                  onChange={(e) => handleFilterChange('is_active', e.target.value)}
                  options={[
                    { value: '', label: 'All Status' },
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                  ]}
                />
              </div>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={() => setFilters({ role: '', is_active: '', search: '' })}
                  leftIcon={<X className="w-4 h-4" />}
                >
                  Clear
                </Button>
              )}
            </div>
          </Card>

          {loading ? (
            <Card className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto" />
            </Card>
          ) : users.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {users.map((u) => {
                      const config = roleConfig[u.role] || { label: u.role, color: 'bg-gray-100 text-gray-800', icon: User }
                      return (
                        <tr key={u.id} className={`hover:bg-gray-50 ${!u.is_active ? 'opacity-60' : ''}`}>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center flex-shrink-0">
                                <User className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <p className="font-medium text-gray-900 mb-0">{u.full_name || u.username}</p>
                                <p className="text-xs text-gray-500 mb-0">@{u.username}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`badge ${config.color} gap-1`}>
                              <config.icon className="w-3.5 h-3.5" />
                              {config.label}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-700 mb-0">{u.email}</p>
                            {u.phone && <p className="text-xs text-gray-500 mb-0">{u.phone}</p>}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{u.company_name || '—'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u.id, u.is_active)}
                              disabled={actionLoading === u.id}
                              className={`badge cursor-pointer border-0 ${u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                            >
                              {u.is_active ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {new Date(u.date_joined).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedUser(u)}
                              className="btn-ghost btn-sm"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                  <p className="text-sm text-gray-600 mb-0">Page {currentPage} of {totalPages}</p>
                  <div className="flex space-x-2">
                    <Button variant="ghost" size="sm" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-12 text-center">
              <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
              <p className="text-gray-500 mb-0">Try adjusting your filters</p>
            </Card>
          )}
        </>
      ) : (
        /* Owner Verifications Tab */
        loading ? (
          <Card className="p-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto" />
          </Card>
        ) : verifications.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No verification requests</h3>
            <p className="text-gray-500 mb-0">Owner verification submissions will appear here for review.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {verifications.map((v) => (
              <Card key={v.id} className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-gray-900">{v.user_name || v.user_email}</h3>
                      <span
                        className={`badge ${
                          v.status === 'approved'
                            ? 'bg-green-100 text-green-800'
                            : v.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-0">{v.user_email} {v.user_company ? `• ${v.user_company}` : ''}</p>
                    <div className="flex flex-wrap gap-3 pt-2 text-sm">
                      {v.business_license && (
                        <a href={v.business_license} target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">
                          Business License
                        </a>
                      )}
                      {v.id_document && (
                        <a href={v.id_document} target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">
                          ID Document
                        </a>
                      )}
                      {v.additional_documents && (
                        <a href={v.additional_documents} target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">
                          Additional Document
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="success"
                      loading={actionLoading === v.id}
                      onClick={() => handleReviewVerification(v.id, 'approved')}
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={actionLoading === v.id}
                      onClick={() => handleReviewVerification(v.id, 'rejected')}
                      leftIcon={<XCircle className="w-4 h-4" />}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelectedUser(null)}>
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">User Details</h3>
              <button type="button" onClick={() => setSelectedUser(null)} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-gray-500">Name:</span> <strong>{selectedUser.full_name || selectedUser.username}</strong></div>
                <div><span className="text-gray-500">Role:</span> <strong className="capitalize">{selectedUser.role}</strong></div>
                <div><span className="text-gray-500">Email:</span> <strong>{selectedUser.email}</strong></div>
                <div><span className="text-gray-500">Phone:</span> <strong>{selectedUser.phone || 'N/A'}</strong></div>
                <div><span className="text-gray-500">Company:</span> <strong>{selectedUser.company_name || 'N/A'}</strong></div>
                <div><span className="text-gray-500">Location:</span> <strong>{[selectedUser.city, selectedUser.state].filter(Boolean).join(', ') || 'N/A'}</strong></div>
                <div><span className="text-gray-500">Verified:</span> <strong>{selectedUser.is_verified ? 'Yes' : 'No'}</strong></div>
                <div><span className="text-gray-500">Active:</span> <strong>{selectedUser.is_active ? 'Yes' : 'No'}</strong></div>
                <div><span className="text-gray-500">Properties:</span> <strong>{selectedUser.properties_count ?? 0}</strong></div>
                <div><span className="text-gray-500">Enquiries:</span> <strong>{selectedUser.enquiries_count ?? 0}</strong></div>
              </div>
              <div className="pt-4 flex justify-end">
                <Button variant="ghost" onClick={() => setSelectedUser(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
