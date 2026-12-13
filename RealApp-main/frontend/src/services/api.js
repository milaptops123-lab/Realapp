import axios from 'axios'

const API_BASE_URL = '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Extract human-readable error message from standardized API error responses
export function extractErrorMessage(error, fallback = 'An error occurred. Please try again.') {
  const errObj = error?.response?.data?.error
  if (!errObj) {
    return error?.response?.data?.message || error?.message || fallback
  }

  const details = errObj.details
  if (typeof details === 'string') {
    return details
  }
  if (Array.isArray(details) && details.length > 0) {
    return details[0]
  }
  if (details && typeof details === 'object') {
    const messages = []
    for (const [field, val] of Object.entries(details)) {
      const text = Array.isArray(val) ? val.join(', ') : String(val)
      if (field === 'non_field_errors' || field === 'detail') {
        messages.push(text)
      } else {
        const label = field.replace(/_/g, ' ')
        messages.push(`${label}: ${text}`)
      }
    }
    if (messages.length > 0) {
      return messages.join(' | ')
    }
  }

  return errObj.message || fallback
}

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem('access_token')
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const url = originalRequest?.url || ''
    const isAuthEndpoint =
      url.includes('/auth/login/') ||
      url.includes('/auth/register/') ||
      url.includes('/auth/refresh/')

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
            refresh: refreshToken,
          })

          const { access, refresh } = response.data.data
          localStorage.setItem('access_token', access)
          if (refresh) {
            localStorage.setItem('refresh_token', refresh)
          }
          originalRequest.headers.Authorization = `Bearer ${access}`

          return api(originalRequest)
        }
      } catch (refreshError) {
        // Refresh failed, clear tokens
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        localStorage.removeItem('user')

        const isMeCheck = url.includes('/auth/me/')
        if (!isMeCheck && window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

function buildPropertyFormData(data) {
  const formData = new FormData()
  Object.keys(data).forEach((key) => {
    const val = data[key]
    if (val === undefined || val === null || val === '') {
      return
    }
    if (key === 'images') {
      const files = val instanceof FileList ? Array.from(val) : Array.isArray(val) ? val : []
      files.forEach((file) => {
        if (file instanceof File || file instanceof Blob) {
          formData.append('images', file)
        }
      })
    } else if (['amenities', 'amenity_names', 'delete_images'].includes(key) && Array.isArray(val)) {
      val.forEach((item) => formData.append(key, item))
    } else {
      formData.append(key, val)
    }
  })
  return formData
}

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  logout: (refreshToken) => api.post('/auth/logout/', { refresh: refreshToken }),
  me: () => api.get('/auth/me/'),
  refreshToken: (refreshToken) => api.post('/auth/refresh/', { refresh: refreshToken }),
  changePassword: (data) => api.post('/users/change_password/', data),
  updateProfile: (data) => api.patch('/users/profile/', data),
}

// User API
export const userAPI = {
  list: (params) => api.get('/users/', { params }),
  get: (id) => api.get(`/users/${id}/`),
  update: (id, data) => api.patch(`/users/${id}/`, data),
  delete: (id) => api.delete(`/users/${id}/`),
  toggleActive: (id) => api.post(`/users/${id}/toggle_active/`),
  verifications: (params) => api.get('/verifications/', { params }),
  verification: (id) => api.get(`/verifications/${id}/`),
  submitVerification: (data) => {
    const formData = new FormData()
    Object.entries(data).forEach(([key, val]) => {
      if (val instanceof File || val instanceof Blob) {
        formData.append(key, val)
      }
    })
    return api.post('/verifications/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  reviewVerification: (id, data) => api.patch(`/verifications/${id}/`, data),
}

// Property API
export const propertyAPI = {
  list: (params) => api.get('/properties/', { params }),
  get: (id) => api.get(`/properties/${id}/`),
  create: (data) => {
    const formData = buildPropertyFormData(data)
    return api.post('/properties/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  update: (id, data) => {
    const formData = buildPropertyFormData(data)
    return api.patch(`/properties/${id}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  delete: (id) => api.delete(`/properties/${id}/`),
  adminAction: (id, data) => api.post(`/properties/${id}/admin_action/`, data),
  pendingApprovals: (params) => api.get('/properties/pending_approvals/', { params }),
  approvedProperties: (params) => api.get('/properties/approved_properties/', { params }),
  publishedProperties: (params) => api.get('/properties/published_properties/', { params }),
  statistics: () => api.get('/properties/statistics/'),
  incrementEnquiry: (id) => api.post(`/properties/${id}/increment_enquiry/`),
  images: (propertyId, params) => api.get('/properties/images/', { params: { ...params, property: propertyId } }),
  uploadImage: (propertyId, file, isPrimary = false) => {
    const formData = new FormData()
    formData.append('property', propertyId)
    formData.append('image', file)
    formData.append('is_primary', isPrimary)
    return api.post('/properties/images/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  deleteImage: (id) => api.delete(`/properties/images/${id}/`),
  amenities: () => api.get('/properties/amenities/'),
}

// Enquiry API
export const enquiryAPI = {
  list: (params) => api.get('/enquiries/', { params }),
  get: (id) => api.get(`/enquiries/${id}/`),
  create: (data) => api.post('/enquiries/', data),
  update: (id, data) => api.patch(`/enquiries/${id}/`, data),
  assign: (id, adminId) => api.post(`/enquiries/${id}/assign/`, { admin_id: adminId }),
  bulkUpdateStatus: (enquiryIds, status) => api.post('/enquiries/bulk_update_status/', { enquiry_ids: enquiryIds, status }),
  addNote: (id, note) => api.post(`/enquiries/${id}/notes/`, { note }),
  statistics: () => api.get('/enquiries/statistics/'),
  visits: (params) => api.get('/enquiries/visits/', { params }),
  createVisit: (data) => api.post('/enquiries/visits/', data),
  updateVisit: (id, data) => api.patch(`/enquiries/visits/${id}/`, data),
  confirmVisit: (id) => api.post(`/enquiries/visits/${id}/confirm/`),
  cancelVisit: (id, reason) => api.post(`/enquiries/visits/${id}/cancel/`, { reason }),
  completeVisit: (id, data) => api.post(`/enquiries/visits/${id}/complete/`, data),
  visitNotes: (enquiryId) => api.get(`/enquiries/${enquiryId}/notes/`),
  addVisitNote: (enquiryId, note) => api.post(`/enquiries/${enquiryId}/notes/`, { note, is_internal: true }),
}

export default api
