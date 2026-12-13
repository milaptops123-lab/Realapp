import React, { useState, useEffect } from 'react'
import { User, Mail, Phone, MapPin, Shield, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Card, CardBody } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

export default function CustomerProfile() {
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
  const [showPasswords, setShowPasswords] = useState({ old: false, next: false, confirm: false })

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

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Account Settings</h1>
          <p className="text-gray-600 mt-1 mb-0">Manage your personal details and password</p>
        </div>

        <div className="border-b border-gray-200">
          <nav className="flex space-x-8" aria-label="Profile tabs">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'profile' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Profile Information
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'password' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Change Password
            </button>
          </nav>
        </div>

        {activeTab === 'profile' ? (
          <Card>
            <CardBody>
              <form onSubmit={handleProfileSave} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Input
                    label="First Name"
                    value={profileData.first_name}
                    onChange={(e) => setProfileData((p) => ({ ...p, first_name: e.target.value }))}
                    required
                    leftIcon={<User className="w-5 h-5" />}
                  />
                  <Input
                    label="Last Name"
                    value={profileData.last_name}
                    onChange={(e) => setProfileData((p) => ({ ...p, last_name: e.target.value }))}
                    required
                    leftIcon={<User className="w-5 h-5" />}
                  />
                </div>
                <Input
                  label="Email Address"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  leftIcon={<Mail className="w-5 h-5" />}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => setProfileData((p) => ({ ...p, phone: e.target.value }))}
                  leftIcon={<Phone className="w-5 h-5" />}
                />
                <Input
                  label="Address"
                  value={profileData.address}
                  onChange={(e) => setProfileData((p) => ({ ...p, address: e.target.value }))}
                  leftIcon={<MapPin className="w-5 h-5" />}
                />
                <div className="grid sm:grid-cols-2 gap-5">
                  <Input
                    label="City"
                    value={profileData.city}
                    onChange={(e) => setProfileData((p) => ({ ...p, city: e.target.value }))}
                  />
                  <Input
                    label="State"
                    value={profileData.state}
                    onChange={(e) => setProfileData((p) => ({ ...p, state: e.target.value }))}
                  />
                </div>
                <Button type="submit" loading={saving}>Save Changes</Button>
              </form>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardBody>
              <form onSubmit={handlePasswordSave} className="space-y-5 max-w-md">
                <div className="relative">
                  <Input
                    label="Current Password"
                    type={showPasswords.old ? 'text' : 'password'}
                    value={passwordData.old_password}
                    onChange={(e) => setPasswordData((p) => ({ ...p, old_password: e.target.value }))}
                    required
                    leftIcon={<Shield className="w-5 h-5" />}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, old: !p.old }))}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                    aria-label="Toggle current password"
                  >
                    {showPasswords.old ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    label="New Password"
                    type={showPasswords.next ? 'text' : 'password'}
                    value={passwordData.new_password}
                    onChange={(e) => setPasswordData((p) => ({ ...p, new_password: e.target.value }))}
                    required
                    leftIcon={<Shield className="w-5 h-5" />}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, next: !p.next }))}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                    aria-label="Toggle new password"
                  >
                    {showPasswords.next ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    label="Confirm New Password"
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={passwordData.new_password_confirm}
                    onChange={(e) => setPasswordData((p) => ({ ...p, new_password_confirm: e.target.value }))}
                    required
                    leftIcon={<Shield className="w-5 h-5" />}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                    aria-label="Toggle confirm password"
                  >
                    {showPasswords.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <Button type="submit" loading={saving}>Update Password</Button>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  )
}
