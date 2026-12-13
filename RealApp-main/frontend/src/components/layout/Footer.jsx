import React from 'react'
import { Link } from 'react-router-dom'
import { Building2, Mail, Phone, MapPin, Facebook, Twitter, Linkedin, Instagram, ArrowUp } from 'lucide-react'

const footerLinks = {
  marketplace: [
    { name: 'All Properties', href: '/properties' },
    { name: 'Office Spaces', href: '/properties?category=office_space' },
    { name: 'Commercial Shops', href: '/properties?category=commercial_shop' },
    { name: 'Warehouses', href: '/properties?category=warehouse' },
  ],
  company: [
    { name: 'About Us', href: '/about' },
    { name: 'Contact Us', href: '/contact' },
    { name: 'List Your Property', href: '/register' },
    { name: 'Sign In', href: '/login' },
  ],
}

const socialLinks = [
  { name: 'Facebook', href: 'https://facebook.com', icon: Facebook },
  { name: 'Twitter', href: 'https://twitter.com', icon: Twitter },
  { name: 'LinkedIn', href: 'https://linkedin.com', icon: Linkedin },
  { name: 'Instagram', href: 'https://instagram.com', icon: Instagram },
]

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="bg-primary-900 text-gray-300" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-2">
            <Link to="/" className="inline-flex items-center space-x-2 mb-4" aria-label="PrimeCommercial Home">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold text-white">PrimeCommercial</span>
            </Link>
            <p className="text-sm text-gray-300 mb-6 max-w-md">
              Your trusted partner in commercial real estate. Connecting property owners with serious buyers and tenants since 2020.
            </p>
            <div className="flex space-x-3">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary-800 flex items-center justify-center text-gray-300 hover:bg-amber-600 hover:text-white transition-colors"
                  aria-label={social.name}
                >
                  <social.icon className="w-5 h-5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Marketplace */}
          <div>
            <h3 className="text-base text-white font-semibold mb-4">Marketplace</h3>
            <ul className="space-y-3 pl-0 list-none" role="list">
              {footerLinks.marketplace.map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="text-sm text-gray-300 hover:text-white transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-base text-white font-semibold mb-4">Company</h3>
            <ul className="space-y-3 pl-0 list-none" role="list">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="text-sm text-gray-300 hover:text-white transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10 pt-8 border-t border-primary-800">
          <div className="flex items-start space-x-3">
            <MapPin className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div>
              <h4 className="text-sm text-white font-medium mb-1">Visit Us</h4>
              <p className="text-sm text-gray-300 mb-0">123 Commercial Street, Business District, Mumbai 400001</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <Phone className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div>
              <h4 className="text-sm text-white font-medium mb-1">Call Us</h4>
              <a href="tel:+912212345678" className="text-sm text-gray-300 hover:text-white transition-colors">+91 22 1234 5678</a>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <Mail className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div>
              <h4 className="text-sm text-white font-medium mb-1">Email Us</h4>
              <a href="mailto:info@primecommercial.com" className="text-sm text-gray-300 hover:text-white transition-colors">info@primecommercial.com</a>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <MapPin className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div>
              <h4 className="text-sm text-white font-medium mb-1">Branch Office</h4>
              <p className="text-sm text-gray-300 mb-0">456 Business Park, Delhi NCR 110001</p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-primary-800">
          <p className="text-sm text-gray-400 mb-0">
            &copy; {new Date().getFullYear()} PrimeCommercial. All rights reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="w-10 h-10 rounded-full bg-primary-800 flex items-center justify-center text-gray-300 hover:bg-amber-600 hover:text-white transition-colors"
            aria-label="Back to top"
          >
            <ArrowUp className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  )
}
