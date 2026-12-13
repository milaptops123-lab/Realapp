import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Clock, Send, Building2 } from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Input, Textarea, Select, Checkbox } from '../../components/common/Input'
import Button from '../../components/common/Button'
import toast from 'react-hot-toast'

const contactInfo = [
  { icon: MapPin, title: 'Head Office', details: '123 Commercial Street, Business District, Mumbai 400001, Maharashtra' },
  { icon: MapPin, title: 'Branch Office', details: '456 Business Park, Delhi NCR 110001, New Delhi' },
  { icon: Phone, title: 'Phone', details: '+91 22 1234 5678 (Mon-Fri, 9AM-6PM)' },
  { icon: Mail, title: 'Email', details: 'info@primecommercial.com\nsupport@primecommercial.com' },
  { icon: Clock, title: 'Business Hours', details: 'Monday - Friday: 9:00 AM - 6:00 PM\nSaturday: 10:00 AM - 2:00 PM\nSunday: Closed' },
]

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    property_type: '',
    agree_terms: false,
  })
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.agree_terms) {
      toast.error('Please agree to the terms and conditions')
      return
    }
    setSubmitting(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 600))
      toast.success("Message sent successfully! We'll get back to you within 24 hours.")
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
        property_type: '',
        agree_terms: false,
      })
    } catch (error) {
      toast.error('Failed to send message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold mb-4 text-white">Contact Us</h1>
          <p className="text-lg sm:text-xl text-gray-200 max-w-2xl mx-auto mb-0">
            Have questions? We&apos;d love to hear from you. Send us a message and we&apos;ll respond as soon as possible.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Contact Info */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Get in Touch</h2>
              <div className="space-y-5">
                {contactInfo.map((item, index) => (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="w-11 h-11 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-gray-900">{item.title}</h3>
                      <p className="text-sm text-gray-600 whitespace-pre-line mt-1 mb-0">{item.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Quick Links */}
            <Card className="p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link to="/properties" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Building2 className="w-5 h-5 text-primary-600" />
                  <span className="text-gray-700">Browse Properties</span>
                </Link>
                <Link to="/register" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Building2 className="w-5 h-5 text-primary-600" />
                  <span className="text-gray-700">List Your Property</span>
                </Link>
                <Link to="/about" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Building2 className="w-5 h-5 text-primary-600" />
                  <span className="text-gray-700">About Us</span>
                </Link>
              </div>
            </Card>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Send us a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <Input
                    label="Full Name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    required
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-5">
                  <Input
                    label="Phone Number"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                  />
                  <Select
                    label="Subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    options={[
                      { value: '', label: 'Select a subject' },
                      { value: 'general', label: 'General Inquiry' },
                      { value: 'property', label: 'Property Inquiry' },
                      { value: 'listing', label: 'List My Property' },
                      { value: 'partnership', label: 'Partnership' },
                      { value: 'support', label: 'Technical Support' },
                      { value: 'other', label: 'Other' },
                    ]}
                    required
                  />
                </div>
                <Select
                  label="Property Type (if applicable)"
                  name="property_type"
                  value={formData.property_type}
                  onChange={handleChange}
                  options={[
                    { value: '', label: 'Not applicable' },
                    { value: 'commercial_shop', label: 'Commercial Shop' },
                    { value: 'office_space', label: 'Office Space' },
                    { value: 'warehouse', label: 'Warehouse' },
                    { value: 'industrial', label: 'Industrial Property' },
                    { value: 'showroom', label: 'Showroom' },
                    { value: 'commercial_building', label: 'Commercial Building' },
                    { value: 'commercial_land', label: 'Commercial Land' },
                  ]}
                />
                <Textarea
                  label="Message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Tell us how we can help you..."
                  rows={5}
                  required
                />
                <Checkbox
                  label="I agree to the Terms of Service and Privacy Policy"
                  name="agree_terms"
                  checked={formData.agree_terms}
                  onChange={handleChange}
                  required
                />
                <Button type="submit" fullWidth size="lg" loading={submitting} leftIcon={<Send className="w-5 h-5" />}>
                  Send Message
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
