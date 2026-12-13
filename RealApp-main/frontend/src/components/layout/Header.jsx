import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  Menu, X, Home, Building2, User, LogOut, LayoutDashboard,
  ChevronDown, Search, Mail, Info
} from 'lucide-react'

const navigation = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Properties', href: '/properties', icon: Building2 },
  { name: 'About Us', href: '/about', icon: Info },
  { name: 'Contact', href: '/contact', icon: Mail },
]

const ownerNavigation = [
  { name: 'Browse', href: '/properties', icon: Building2 },
  { name: 'Dashboard', href: '/owner/dashboard', icon: LayoutDashboard },
  { name: 'Submit Property', href: '/owner/submit-property', icon: Building2 },
  { name: 'My Properties', href: '/owner/my-properties', icon: Home },
]

const adminNavigation = [
  { name: 'Browse', href: '/properties', icon: Building2 },
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Pending Approvals', href: '/admin/pending', icon: Building2 },
  { name: 'Enquiries', href: '/admin/enquiries', icon: Mail },
]

export default function Header() {
  const { user, isAuthenticated, isAdmin, isOwner, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const userMenuRef = useRef(null)

  useEffect(() => {
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    navigate(trimmed ? `/properties?search=${encodeURIComponent(trimmed)}` : '/properties')
    setMobileMenuOpen(false)
  }

  const handleLogout = async () => {
    setUserMenuOpen(false)
    setMobileMenuOpen(false)
    await logout()
    navigate('/')
  }

  const getNavigation = () => {
    if (isAdmin) return adminNavigation
    if (isOwner) return ownerNavigation
    return navigation
  }

  const navItems = getNavigation()
  const dashboardHref = isAdmin ? '/admin/dashboard' : isOwner ? '/owner/dashboard' : '/customer/enquiries'
  const profileHref = isOwner ? '/owner/profile' : isAdmin ? '/admin/users' : '/profile'

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center space-x-2" aria-label="Go to homepage">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <span className="text-lg sm:text-xl font-bold text-primary-900">
                PrimeCommercial
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:space-x-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  location.pathname === item.href
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-primary-700'
                }`}
              >
                <item.icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>

          {/* Search & Actions (visible from md upward for auth, xl for search bar) */}
          <div className="hidden md:flex md:items-center md:space-x-3">
            <form onSubmit={handleSearch} className="relative hidden xl:block" role="search">
              <label htmlFor="header-search" className="sr-only">Search properties</label>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
              <input
                id="header-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search properties..."
                className="w-56 pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                aria-label="Search properties"
              />
            </form>

            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                    <User className="w-4 h-4 text-white" aria-hidden="true" />
                  </div>
                  <span className="hidden lg:block max-w-[120px] truncate">{user?.first_name || user?.username}</span>
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-lg shadow-lg border border-gray-100 py-1 animate-slide-down z-50" role="menu">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900 truncate mb-0">{user?.full_name || user?.username}</p>
                      <p className="text-xs text-gray-500 capitalize mb-0">{user?.role}</p>
                    </div>
                    <Link
                      to={dashboardHref}
                      className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                      <span>{isAdmin || isOwner ? 'Dashboard' : 'My Enquiries'}</span>
                    </Link>
                    <Link
                      to={profileHref}
                      className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <User className="w-4 h-4" aria-hidden="true" />
                      <span>{isAdmin ? 'Manage Users' : 'Profile'}</span>
                    </Link>
                    <hr className="my-1 border-gray-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-50 text-left"
                      role="menuitem"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary px-4 py-2 text-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-gray-100 animate-slide-down bg-white">
            <form onSubmit={handleSearch} className="mb-4" role="search">
              <label htmlFor="mobile-search" className="sr-only">Search properties</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="mobile-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search properties..."
                  className="w-full pl-10 pr-4 py-2.5 text-base bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </form>

            <div className="space-y-1 mb-4">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-base font-medium ${
                    location.pathname === item.href
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <item.icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.name}</span>
                </Link>
              ))}
            </div>

            {!isAuthenticated ? (
              <div className="space-y-2 pt-4 border-t border-gray-100">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-full btn-ghost justify-center border border-gray-200"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-full btn-primary justify-center"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="pt-4 border-t border-gray-100 space-y-1">
                <div className="flex items-center space-x-3 px-3 py-2.5 bg-gray-50 rounded-lg mb-2">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate mb-0">{user?.first_name || user?.username}</p>
                    <p className="text-xs text-gray-500 capitalize mb-0">{user?.role}</p>
                  </div>
                </div>
                <Link
                  to={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-full btn-ghost justify-start"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  <span>{isAdmin || isOwner ? 'Dashboard' : 'My Enquiries'}</span>
                </Link>
                <Link
                  to={profileHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-full btn-ghost justify-start"
                >
                  <User className="w-5 h-5" />
                  <span>{isAdmin ? 'Manage Users' : 'Profile'}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-full btn-ghost justify-start text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  )
}
