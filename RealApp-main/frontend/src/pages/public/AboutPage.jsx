import React from 'react'
import { Link } from 'react-router-dom'
import { Building2, Users, Shield, Target, Award, Globe } from 'lucide-react'
import { Card } from '../../components/common/Card'

const team = [
  { name: 'Rajesh Kumar', role: 'Founder & CEO', experience: '20+ years in commercial real estate' },
  { name: 'Priya Sharma', role: 'COO', experience: '15+ years in property management' },
  { name: 'Amit Patel', role: 'Head of Sales', experience: '12+ years in commercial leasing' },
  { name: 'Sneha Reddy', role: 'Head of Operations', experience: '10+ years in real estate operations' },
]

const values = [
  { icon: Shield, title: 'Trust & Transparency', description: 'We believe in building long-term relationships through honest communication and transparent dealings.' },
  { icon: Target, title: 'Client First', description: 'Every decision we make puts our clients\' needs first. Your success is our success.' },
  { icon: Award, title: 'Excellence', description: 'We strive for excellence in every interaction, from property listing to deal closure.' },
  { icon: Globe, title: 'Market Expertise', description: 'Deep local market knowledge combined with national reach to find you the perfect property.' },
]

const stats = [
  { value: '1,200+', label: 'Properties Listed' },
  { value: '5,000+', label: 'Satisfied Clients' },
  { value: '50+', label: 'Cities Covered' },
  { value: '800+', label: 'Successful Deals' },
  { value: '50+', label: 'Team Members' },
  { value: '15+', label: 'Years Experience' },
]

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold mb-6 text-white">About PrimeCommercial</h1>
          <p className="text-lg sm:text-xl text-gray-200 max-w-3xl mx-auto mb-0">
            India&apos;s leading commercial real estate marketplace, connecting property owners with serious buyers and tenants since 2020.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">Our Mission</h2>
              <div className="space-y-4 text-gray-600 text-base sm:text-lg">
                <p>To revolutionize the commercial real estate industry by providing a transparent, efficient, and technology-driven platform that connects property owners with the right buyers and tenants.</p>
                <p>We understand that commercial real estate transactions are complex and high-stakes. That&apos;s why we&apos;ve built a platform that simplifies the process while maintaining the highest standards of verification and professionalism.</p>
                <p className="mb-0">Every property on our platform goes through a rigorous verification process, ensuring that you only see genuine, high-quality listings.</p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-10 text-white">
              <Building2 className="w-14 h-14 mb-5 opacity-90" />
              <h3 className="text-2xl font-bold mb-4 text-white">Verified Listings Only</h3>
              <p className="text-gray-200 text-base sm:text-lg mb-0">Every property is manually verified by our team before publishing. No fake listings, no wasted time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Our Impact</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-0">Numbers that speak for our commitment to excellence</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center p-6 bg-white rounded-xl shadow-sm border border-gray-100">
                <p className="text-2xl sm:text-3xl font-bold text-primary-600 mb-1">{stat.value}</p>
                <p className="text-sm text-gray-600 mb-0">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Our Values</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-0">The principles that guide everything we do</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <Card key={value.title} className="p-6 hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mb-4">
                  <value.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{value.title}</h3>
                <p className="text-sm text-gray-600 mb-0">{value.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Meet Our Leadership</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-0">Experienced professionals dedicated to your success</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member) => (
              <Card key={member.name} className="p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center mx-auto mb-4">
                  <Users className="w-9 h-9 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">{member.name}</h3>
                <p className="text-primary-600 font-medium text-sm mb-2">{member.role}</p>
                <p className="text-sm text-gray-500 mb-0">{member.experience}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 text-white">Ready to Work With Us?</h2>
          <p className="text-gray-300 text-base sm:text-lg mb-8 max-w-2xl mx-auto">
            Whether you&apos;re looking to buy, sell, or lease commercial property, our team is here to help.
          </p>
          <Link to="/contact" className="btn-secondary text-base px-8 py-3">
            Get in Touch
          </Link>
        </div>
      </section>
    </div>
  )
}
