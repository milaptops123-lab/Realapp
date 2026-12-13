import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI, extractErrorMessage } from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)

  // Initialize auth state from localStorage
  useEffect(() => {
    const initAuth = async () => {
      const accessToken = localStorage.getItem('access_token')
      const savedUser = localStorage.getItem('user')

      if (accessToken && savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser)
          setUser(parsedUser)

          // Verify token is still valid
          const response = await authAPI.me()
          if (response.data.success) {
            setUser(response.data.data)
            localStorage.setItem('user', JSON.stringify(response.data.data))
          }
        } catch (error) {
          // Token invalid, clear storage
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          localStorage.removeItem('user')
          setUser(null)
        }
      }
      setLoading(false)
      setInitialized(true)
    }

    initAuth()
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      const response = await authAPI.login({ email, password })

      if (response.data.success) {
        const { user: userData, tokens } = response.data.data

        localStorage.setItem('access_token', tokens.access)
        localStorage.setItem('refresh_token', tokens.refresh)
        localStorage.setItem('user', JSON.stringify(userData))

        setUser(userData)
        toast.success('Welcome back!')
        return { success: true, user: userData }
      }
      return { success: false, message: 'Login failed.' }
    } catch (error) {
      const message = extractErrorMessage(error, 'Login failed. Please check your credentials.')
      toast.error(message)
      return { success: false, message }
    }
  }, [])

  const register = useCallback(async (formData) => {
    try {
      const response = await authAPI.register(formData)

      if (response.data.success) {
        const { user: userData, tokens } = response.data.data

        localStorage.setItem('access_token', tokens.access)
        localStorage.setItem('refresh_token', tokens.refresh)
        localStorage.setItem('user', JSON.stringify(userData))

        setUser(userData)
        toast.success('Registration successful!')
        return { success: true, user: userData }
      }
      return { success: false, message: 'Registration failed.' }
    } catch (error) {
      const message = extractErrorMessage(error, 'Registration failed. Please try again.')
      toast.error(message)
      return { success: false, message }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        await authAPI.logout(refreshToken)
      }
    } catch (error) {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      localStorage.removeItem('user')
      setUser(null)
      toast.success('Logged out successfully')
    }
  }, [])

  const updateProfile = useCallback(async (data) => {
    try {
      const response = await authAPI.updateProfile(data)

      if (response.data.success) {
        const updatedUser = response.data.data
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))
        toast.success('Profile updated successfully')
        return { success: true, user: updatedUser }
      }
      return { success: false, message: 'Failed to update profile' }
    } catch (error) {
      const message = extractErrorMessage(error, 'Failed to update profile')
      toast.error(message)
      return { success: false, message }
    }
  }, [])

  const changePassword = useCallback(async (data) => {
    try {
      const response = await authAPI.changePassword(data)

      if (response.data.success) {
        toast.success('Password changed successfully')
        return { success: true }
      }
      return { success: false, message: 'Failed to change password' }
    } catch (error) {
      const message = extractErrorMessage(error, 'Failed to change password')
      toast.error(message)
      return { success: false, message }
    }
  }, [])

  const value = {
    user,
    loading,
    initialized,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isOwner: user?.role === 'owner',
    isCustomer: user?.role === 'customer',
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    setUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
