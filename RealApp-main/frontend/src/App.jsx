import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'
import HomePage from './pages/public/HomePage'
import PropertiesPage from './pages/public/PropertiesPage'
import PropertyDetailPage from './pages/public/PropertyDetailPage'
import AboutPage from './pages/public/AboutPage'
import ContactPage from './pages/public/ContactPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import CustomerEnquiries from './pages/customer/MyEnquiries'
import CustomerProfile from './pages/customer/Profile'
import OwnerDashboard from './pages/owner/Dashboard'
import OwnerSubmitProperty from './pages/owner/SubmitProperty'
import OwnerMyProperties from './pages/owner/MyProperties'
import OwnerSubmissionStatus from './pages/owner/SubmissionStatus'
import OwnerProfile from './pages/owner/Profile'
import AdminDashboard from './pages/admin/Dashboard'
import AdminProperties from './pages/admin/Properties'
import AdminPendingApprovals from './pages/admin/PendingApprovals'
import AdminPublishedProperties from './pages/admin/PublishedProperties'
import AdminEnquiries from './pages/admin/Enquiries'
import AdminUsers from './pages/admin/Users'

function PublicRoute({ children }) {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated) return children
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />
  if (user?.role === 'owner') return <Navigate to="/owner/dashboard" replace />
  return <Navigate to="/" replace />
}

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner spinner-lg" role="status" aria-label="Loading..." />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/properties/:id" element={<PropertyDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Authenticated Customer Routes */}
        <Route
          path="/customer/enquiries"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerEnquiries />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['customer', 'owner', 'admin']}>
              <CustomerProfile />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Owner Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/owner/dashboard" element={<OwnerDashboard />} />
        <Route path="/owner/submit-property" element={<OwnerSubmitProperty />} />
        <Route path="/owner/edit-property/:id" element={<OwnerSubmitProperty />} />
        <Route path="/owner/my-properties" element={<OwnerMyProperties />} />
        <Route path="/owner/submission-status" element={<OwnerSubmissionStatus />} />
        <Route path="/owner/profile" element={<OwnerProfile />} />
      </Route>

      {/* Admin Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/properties" element={<AdminProperties />} />
        <Route path="/admin/pending" element={<AdminPendingApprovals />} />
        <Route path="/admin/published" element={<AdminPublishedProperties />} />
        <Route path="/admin/enquiries" element={<AdminEnquiries />} />
        <Route path="/admin/users" element={<AdminUsers />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
