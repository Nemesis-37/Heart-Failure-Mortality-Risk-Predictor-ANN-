import React, { useMemo, useState } from 'react'
import { apiUrl } from '../apiConfig.js'

/**
 * DoctorAvatar Component
 *
 * Secure, resilient avatar rendering for physician profile images.
 * - Checks prop photo, localStorage base64 cache, and backend URLs.
 * - Graceful fallback hierarchy: Server URL -> Local Base64 Cache -> Initials.
 *
 * @param {{
 *   photoUrl?: string | null,
 *   initials?: string,
 *   alt?: string,
 *   className?: string,
 *   style?: import('react').CSSProperties,
 *   email?: string | null,
 * }} props
 */
export default function DoctorAvatar({
  photoUrl = null,
  initials = 'DR',
  alt = 'Physician',
  className = '',
  style = {},
  email = null,
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const [fallbackSrc, setFallbackSrc] = useState(null)

  const primarySrc = useMemo(() => {
    const candidate =
      photoUrl ||
      (typeof localStorage !== 'undefined'
        ? localStorage.getItem('cardiopredict_doctor_profile_photo') ||
          localStorage.getItem('cardiopredict_doctor_profile_photo_base64') ||
          (email ? localStorage.getItem(`cardiopredict_photo_${email}`) : null)
        : null)

    if (!candidate) return null
    if (
      candidate.startsWith('data:') ||
      candidate.startsWith('blob:') ||
      candidate.startsWith('http')
    ) {
      return candidate
    }
    return apiUrl(candidate)
  }, [photoUrl, email])

  const currentSrc = fallbackSrc && fallbackSrc.primary === primarySrc ? fallbackSrc.src : primarySrc
  const hasError = Boolean(currentSrc && failedSrc === currentSrc)

  const handleImgError = () => {
    const base64Fallback =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('cardiopredict_doctor_profile_photo_base64') ||
          (email ? localStorage.getItem(`cardiopredict_photo_base64_${email}`) : null)
        : null

    if (base64Fallback && base64Fallback.startsWith('data:') && currentSrc !== base64Fallback) {
      setFallbackSrc({ primary: primarySrc, src: base64Fallback })
      return
    }
    if (currentSrc) setFailedSrc(currentSrc)
  }

  if (currentSrc && !hasError) {
    return (
      <img
        src={currentSrc}
        alt={alt}
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 'inherit',
          display: 'block',
          ...style,
        }}
        onError={handleImgError}
      />
    )
  }

  return <span className={`avatar-initials ${className}`}>{initials}</span>
}
