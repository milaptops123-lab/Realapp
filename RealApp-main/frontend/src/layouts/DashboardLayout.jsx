import React, { useState } from 'react'
import { Link, Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Building2, Home, User, LogOut,
  Menu, ChevronLeft, ChevronRight, Mail, ClipboardCheck, Globe, Users as UsersIcon
} from 'lucide-react'

const ownerNavItems = [
  { name: 'Overview', href: '/owner/dashboard', icon: LayoutDashboard },
  { name: 'Submit Property', href: '/owner/submit-property', icon: Building2 },
  { name: 'My Properties', href: '/owner/my-properties', icon: Home },
  { name: 'Submission Status', href: '/owner/submission-status', icon: ClipboardCheck },
  { name: 'Profile', href: '/owner/profile', icon: User },
]

const adminNavItems = [
  { name: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'All Properties', href: '/admin/properties', icon: Building2 },
  { name: 'Pending Approvals', href: '/admin/pending', icon: ClipboardCheck },
  { name: 'Published Listings', href: '/admin/published', icon: Globe },
  { name: 'Enquiries & Visits', href: '/admin/enquiries', icon: Mail },
  { name: 'Users & Verifications', href: '/admin/users', icon: UsersIcon },
]

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const navItems = isAdmin ? adminNavItems : ownerNavItems

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const currentTitle =
    navItems.find((item) => item.href === location.pathname)?.name ||
    (location.pathname.startsWith('/owner/edit-property') ? 'Edit Property' : 'Dashboard')

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Dashboard navigation"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200 flex-shrink-0">
          {!sidebarCollapsed && (
            <Link to={isAdmin ? '/admin/dashboard' : '/owner/dashboard'} className="flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="font-bold text-primary-900 truncate">PrimeCommercial</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`hidden lg:inline-flex p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors ${
              sidebarCollapsed ? 'mx-auto' : ''
            }`}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
          >
            {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" role="navigation">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={({ isActive: linkActive }) => `
                  flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    linkActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-primary-700'
                  }
                  ${sidebarCollapsed ? 'justify-center' : ''}
                `}
                title={sidebarCollapsed ? item.name : undefined}
                onClick={() => setSidebarOpen(false)}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
              </NavLink>
            )
          })}

          <div className="pt-4 mt-4 border-t border-gray-100">
            <Link
              to="/properties"
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-primary-700 transition-all ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
              title={sidebarCollapsed ? 'Marketplace' : undefined}
            >
              <Globe className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span>Marketplace</span>}
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-gray-200 flex-shrink-0">
          <div className="flex items-center space-x-3 px-2 py-2">
            {!sidebarCollapsed && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate mb-0">
                  {user?.first_name || user?.username}
                </p>
                <p className="text-xs text-gray-500 capitalize mb-0">{user?.role}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className={`p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-600 transition-colors ${
                sidebarCollapsed ? 'mx-auto' : 'ml-auto'
              }`}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`min-h-screen flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" aria-hidden="true" />
              </button>
              <h1 className="text-lg font-semibold text-gray-900">
                {currentTitle}
              </h1>
            </div>

            <div className="flex items-center space-x-3">
              <Link
                to="/"
                className="text-sm font-medium text-gray-600 hover:text-primary-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Public Site
              </Link>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
