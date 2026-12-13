import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Eye, EyeOff, User, Building, Mail, Phone } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Card } from '../../components/common/Card'
import { Input, Checkbox } from '../../components/common/Input'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const roleOptions = [
  { value: 'customer', label: 'Customer - Browse and enquire about properties' },
  { value: 'owner', label: 'Property Owner - List and manage commercial properties' },
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    password_confirm: '',
    first_name: '',
    last_name: '',
    phone: '',
    role: 'customer',
    company_name: '',
    address: '',
    city: '',
    state: '',
    agree_terms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.password !== formData.password_confirm) {
      toast.error('Passwords do not match')
      return
    }

    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    if (!formData.agree_terms) {
      toast.error('Please agree to the terms and conditions')
      return
    }

    setLoading(true)
    try {
      const { agree_terms, ...submitData } = formData
      const result = await register(submitData)
      if (result.success) {
        if (result.user?.role === 'owner') {
          navigate('/owner/dashboard', { replace: true })
        } else {
          navigate('/properties', { replace: true })
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const showOwnerFields = formData.role === 'owner'

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center space-x-2 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-primary-900">PrimeCommercial</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Create your account</h1>
          <p className="mt-2 text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 hover:text-primary-500 font-medium">
              Sign in
            </Link>
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">I want to</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roleOptions.map((role) => {
                  const selected = formData.role === role.value
                  return (
                    <label
                      key={role.value}
                      className={`relative cursor-pointer p-4 rounded-xl border-2 transition-all ${
                        selected
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={role.value}
                        checked={selected}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      <div className="flex items-start space-x-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            selected ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {role.value === 'owner' ? (
                            <Building className="w-5 h-5" />
                          ) : (
                            <User className="w-5 h-5" />
                          )}
                        </div>
                        <span className="text-sm font-medium text-gray-800">{role.label}</span>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Personal Info */}
            <div className="grid sm:grid-cols-2 gap-5">
              <Input
                label="First Name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="John"
                required
                leftIcon={<User className="w-5 h-5" />}
              />
              <Input
                label="Last Name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Doe"
                required
                leftIcon={<User className="w-5 h-5" />}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <Input
                label="Username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="johndoe"
                required
                leftIcon={<User className="w-5 h-5" />}
                hint="Unique username for your account"
              />
              <Input
                label="Phone Number"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                leftIcon={<Phone className="w-5 h-5" />}
              />
            </div>

            <Input
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="john@example.com"
              required
              leftIcon={<Mail className="w-5 h-5" />}
            />

            {/* Password Fields */}
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  hint="At least 8 characters"
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="relative">
                <Input
                  label="Confirm Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="password_confirm"
                  value={formData.password_confirm}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Owner Fields */}
            {showOwnerFields && (
              <div className="border-t border-gray-200 pt-6 space-y-5">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                  <Building className="w-5 h-5 text-primary-600" />
                  <span>Company & Location Information</span>
                </h3>
                <Input
                  label="Company Name"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleChange}
                  placeholder="ABC Real Estate Pvt Ltd"
                  required
                  leftIcon={<Building className="w-5 h-5" />}
                />
                <Input
                  label="Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="123 Business Street"
                  leftIcon={<Building2 className="w-5 h-5" />}
                />
                <div className="grid sm:grid-cols-2 gap-5">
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
                </div>
              </div>
            )}

            <Checkbox
              label="I agree to the Terms of Service and Privacy Policy"
              name="agree_terms"
              checked={formData.agree_terms}
              onChange={handleChange}
              required
            />

            <Button type="submit" fullWidth size="lg" loading={loading}>
              Create Account
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-gray-500">
          By creating an account, you agree to our{' '}
          <Link to="/about" className="text-primary-600 hover:text-primary-500">platform guidelines</Link>
          {' '}and{' '}
          <Link to="/contact" className="text-primary-600 hover:text-primary-500">support policy</Link>.
        </p>
      </div>
    </div>
  )
}
