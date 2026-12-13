import React, { useState, useEffect } from 'react'
import { User, Building, Mail, Phone, MapPin, Eye, EyeOff, Shield, Upload, CheckCircle, Clock, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { userAPI, extractErrorMessage } from '../../services/api'
import { Card, CardBody } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

export default function OwnerProfile() {
  const { user, updateProfile, changePassword } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [saving, setSaving] = useState(false)

  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    company_name: '',
    address: '',
    city: '',
    state: '',
  })

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    new_password_confirm: '',
  })

  const [verification, setVerification] = useState(null)
  const [verificationFiles, setVerificationFiles] = useState({
    business_license: null,
    id_document: null,
    additional_documents: null,
  })
  const [submittingVerification, setSubmittingVerification] = useState(false)

  const [showOldPassword, setShowOldPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (user) {
      setProfileData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        company_name: user.company_name || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
      })
    }
  }, [user])

  useEffect(() => {
    const fetchVerification = async () => {
      try {
        const res = await userAPI.verifications()
        if (res.data.success) {
          const items = res.data.data.results || res.data.data || []
          if (items.length > 0) setVerification(items[0])
        }
      } catch {
        // Ignore if none
      }
    }
    fetchVerification()
  }, [])

  const handleProfileChange = (e) => {
    const { name, value } = e.target
    setProfileData((prev) => ({ ...prev, [name]: value }))
  }

  const handlePasswordChange = (e) => {
    const { name, value } = e.target
    setPasswordData((prev) => ({ ...prev, [name]: value }))
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateProfile(profileData)
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSave = async (e) => {
    e.preventDefault()
    if (passwordData.new_password !== passwordData.new_password_confirm) {
      toast.error('Passwords do not match')
      return
    }
    if (passwordData.new_password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setSaving(true)
    try {
      const result = await changePassword(passwordData)
      if (result.success) {
        setPasswordData({ old_password: '', new_password: '', new_password_confirm: '' })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleVerificationSubmit = async (e) => {
    e.preventDefault()
    if (!verificationFiles.business_license && !verificationFiles.id_document) {
      toast.error('Please upload at least a business license or ID document')
      return
    }
    setSubmittingVerification(true)
    try {
      const res = await userAPI.submitVerification(verificationFiles)
      if (res.data.success) {
        setVerification(res.data.data)
        toast.success(res.data.message || 'Verification documents submitted')
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit verification documents'))
    } finally {
      setSubmittingVerification(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-gray-600 mt-1 mb-0">Manage your account settings and verification</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6 overflow-x-auto" aria-label="Profile tabs">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === 'profile'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Profile Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('password')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === 'password'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Change Password
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verification')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === 'verification'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Verification
          </button>
        </nav>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <Card>
          <CardBody>
            <div className="flex items-center space-x-4 mb-8">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center flex-shrink-0">
                <User className="w-8 h-8 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 truncate">{user?.full_name || user?.username}</h3>
                <p className="text-gray-500 text-sm mb-1 truncate">{user?.email}</p>
                <span className={`badge ${user?.is_verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {user?.is_verified ? 'Verified Owner' : 'Pending Verification'}
                </span>
              </div>
            </div>

            <form onSubmit={handleProfileSave} className="space-y-5">
              <h4 className="text-base font-semibold text-gray-900 border-b border-gray-200 pb-2">Personal Information</h4>
              <div className="grid md:grid-cols-2 gap-5">
                <Input
                  label="First Name"
                  name="first_name"
                  value={profileData.first_name}
                  onChange={handleProfileChange}
                  required
                  leftIcon={<User className="w-5 h-5" />}
                />
                <Input
                  label="Last Name"
                  name="last_name"
                  value={profileData.last_name}
                  onChange={handleProfileChange}
                  required
                  leftIcon={<User className="w-5 h-5" />}
                />
              </div>
              <Input
                label="Phone Number"
                name="phone"
                type="tel"
                value={profileData.phone}
                onChange={handleProfileChange}
                leftIcon={<Phone className="w-5 h-5" />}
              />
              <Input
                label="Email Address"
                type="email"
                value={user?.email || ''}
                disabled
                leftIcon={<Mail className="w-5 h-5" />}
                hint="Email cannot be changed. Contact support if needed."
              />

              {user?.role === 'owner' && (
                <>
                  <h4 className="text-base font-semibold text-gray-900 border-b border-gray-200 pb-2 pt-2">Company Information</h4>
                  <Input
                    label="Company Name"
                    name="company_name"
                    value={profileData.company_name}
                    onChange={handleProfileChange}
                    leftIcon={<Building className="w-5 h-5" />}
                  />
                  <Input
                    label="Address"
                    name="address"
                    value={profileData.address}
                    onChange={handleProfileChange}
                    leftIcon={<MapPin className="w-5 h-5" />}
                  />
                  <div className="grid md:grid-cols-2 gap-5">
                    <Input
                      label="City"
                      name="city"
                      value={profileData.city}
                      onChange={handleProfileChange}
                    />
                    <Input
                      label="State"
                      name="state"
                      value={profileData.state}
                      onChange={handleProfileChange}
                    />
                  </div>
                </>
              )}

              <Button type="submit" loading={saving}>
                Save Changes
              </Button>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Password Tab */}
      {activeTab === 'password' && (
        <Card>
          <CardBody>
            <form onSubmit={handlePasswordSave} className="space-y-5 max-w-md">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">Change Password</h4>
              <p className="text-sm text-gray-600">Your new password must be at least 8 characters long.</p>

              <div className="relative">
                <Input
                  label="Current Password"
                  type={showOldPassword ? 'text' : 'password'}
                  name="old_password"
                  value={passwordData.old_password}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="current-password"
                  leftIcon={<Shield className="w-5 h-5" />}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                >
                  {showOldPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label="New Password"
                  type={showNewPassword ? 'text' : 'password'}
                  name="new_password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="new-password"
                  leftIcon={<Shield className="w-5 h-5" />}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                >
                  {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="new_password_confirm"
                  value={passwordData.new_password_confirm}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="new-password"
                  leftIcon={<Shield className="w-5 h-5" />}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <Button type="submit" loading={saving}>
                Update Password
              </Button>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Verification Tab */}
      {activeTab === 'verification' && (
        <Card>
          <CardBody className="space-y-6">
            <div className="text-center py-4">
              {user?.is_verified || verification?.status === 'approved' ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">Account Verified</h3>
                  <p className="text-gray-600 mb-0">Your owner account has been verified by our admin team.</p>
                </>
              ) : verification?.status === 'rejected' ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
                    <XCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">Verification Rejected</h3>
                  <p className="text-red-600 text-sm mb-0">{verification.admin_notes || 'Please upload clear documents and resubmit.'}</p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-8 h-8 text-yellow-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">
                    {verification ? 'Verification Under Review' : 'Verification Required'}
                  </h3>
                  <p className="text-gray-600 text-sm mb-0">
                    {verification
                      ? 'Your documents have been submitted and are awaiting admin review.'
                      : 'Upload your business license and government ID to verify your owner account.'}
                  </p>
                </>
              )}
            </div>

            {!(user?.is_verified || verification?.status === 'approved') && (
              <form onSubmit={handleVerificationSubmit} className="space-y-4 max-w-lg mx-auto border-t border-gray-200 pt-6">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">Business License</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setVerificationFiles((p) => ({ ...p, business_license: e.target.files?.[0] || null }))}
                    className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">Government ID Document</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setVerificationFiles((p) => ({ ...p, id_document: e.target.files?.[0] || null }))}
                    className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">Additional Documents (Optional)</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setVerificationFiles((p) => ({ ...p, additional_documents: e.target.files?.[0] || null }))}
                    className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
                <Button type="submit" fullWidth loading={submittingVerification} leftIcon={<Upload className="w-4 h-4" />}>
                  {verification ? 'Resubmit Documents' : 'Submit for Verification'}
                </Button>
              </form>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}
