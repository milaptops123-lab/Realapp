import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, MapPin } from 'lucide-react'

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`
        bg-white border border-gray-200 rounded-xl overflow-hidden
        ${hover ? 'hover:shadow-lg hover:border-gray-300 transition-all duration-300' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={`px-6 py-4 border-b border-gray-100 bg-gray-50 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardBody({ children, className = '', ...props }) {
  return (
    <div className={`p-6 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ children, className = '', ...props }) {
  return (
    <div className={`px-6 py-4 border-t border-gray-100 bg-gray-50 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function formatIndianPrice(price) {
  const num = Number(price)
  if (!price || Number.isNaN(num)) return 'N/A'
  if (num >= 1e7) return `₹${(num / 1e7).toFixed(2)} Cr`
  if (num >= 1e5) return `₹${(num / 1e5).toFixed(2)} L`
  return `₹${num.toLocaleString('en-IN')}`
}

export function formatAreaSqft(area) {
  const num = Number(area)
  if (!area || Number.isNaN(num)) return 'N/A'
  return `${num.toLocaleString('en-IN')} sq ft`
}

export function PropertyCard({ property, onClick, showActions = false, actions, showStatus = false }) {
  const navigate = useNavigate()
  const primaryImage = property.images?.[0]?.image_url || property.primary_image

  const statusColors = {
    published: 'bg-green-100 text-green-800',
    approved: 'bg-blue-100 text-blue-800',
    pending: 'bg-yellow-100 text-yellow-800',
    rejected: 'bg-red-100 text-red-800',
    draft: 'bg-gray-100 text-gray-800',
    unpublished: 'bg-gray-100 text-gray-800',
  }

  const handleCardClick = () => {
    if (onClick) {
      onClick(property)
    } else if (property?.id) {
      navigate(`/properties/${property.id}`)
    }
  }

  return (
    <Card hover onClick={handleCardClick} className="group cursor-pointer flex flex-col h-full">
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
            <Building2 className="w-12 h-12 text-gray-400" aria-hidden="true" />
          </div>
        )}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-start gap-2">
          {showStatus ? (
            <span className={`badge ${statusColors[property.status] || 'bg-gray-100 text-gray-800'}`}>
              {property.status?.replace('_', ' ')}
            </span>
          ) : property.is_verified ? (
            <span className="badge bg-green-100 text-green-800">Verified</span>
          ) : (
            <span />
          )}
          {property.is_featured && (
            <span className="badge bg-amber-100 text-amber-800">Featured</span>
          )}
        </div>
        {property.property_type === 'rent' && (
          <div className="absolute bottom-3 left-3">
            <span className="badge bg-primary-100 text-primary-800">For Rent</span>
          </div>
        )}
        {property.property_type === 'sale' && (
          <div className="absolute bottom-3 left-3">
            <span className="badge bg-secondary-100 text-secondary-800">For Sale</span>
          </div>
        )}
      </div>

      <CardBody className="pb-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-base font-semibold text-gray-900 line-clamp-1 group-hover:text-primary-600 transition-colors">
            {property.title}
          </h3>
          <span className="text-base font-bold text-primary-600 whitespace-nowrap">
            {formatIndianPrice(property.expected_price)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mb-3">
          <span className="flex items-center space-x-1">
            <MapPin className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{property.city}, {property.state}</span>
          </span>
          <span className="flex items-center space-x-1">
            <Building2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{formatAreaSqft(property.built_up_area)}</span>
          </span>
        </div>

        <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1">{property.description}</p>

        {property.amenities && property.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {property.amenities.slice(0, 3).map((amenity) => (
              <span key={amenity.id} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                {amenity.name}
              </span>
            ))}
            {property.amenities.length > 3 && (
              <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-500 rounded-full">
                +{property.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        {showActions && actions && (
          <div className="flex items-center space-x-2 pt-3 border-t border-gray-100 mt-auto">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  action.onClick()
                }}
                className={`flex-1 ${action.variant === 'primary' ? 'btn-primary' : 'btn-outline'} text-sm py-2`}
              >
                {action.icon && <action.icon className="w-4 h-4" />}
                {action.label}
              </button>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  )
}
