import React, { useState, useRef } from 'react'
import { Camera, CheckCircle2, Upload } from 'lucide-react'
import { apiUrl, getAuthCandidateUrls } from '../apiConfig.js'
import {
  ModalCloseButton,
  ModalDialog,
  PrimaryButton,
  SecondaryButton,
} from './ui/index.js'

export default function DoctorProfilePhotoModal({
  isOpen,
  onClose,
  doctorUser,
  currentPhotoUrl: propPhotoUrl,
  onPhotoUpdated,
}) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [base64Data, setBase64Data] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const fileInputRef = useRef(null)

  const cleanName = doctorUser?.name || 'Doctor'
  const cleanRole = doctorUser?.role || 'Attending Physician'
  const initials =
    doctorUser?.avatarInitials ||
    cleanName.replace(/^Dr\.\s*/i, '').trim().slice(0, 2).toUpperCase() ||
    'DR'

  const rawPhoto =
    propPhotoUrl ||
    doctorUser?.profilePhotoUrl ||
    doctorUser?.profile_photo_url ||
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem('cardiopredict_doctor_profile_photo') ||
      localStorage.getItem('cardiopredict_doctor_profile_photo_base64') ||
      (doctorUser?.email ? localStorage.getItem(`cardiopredict_photo_${doctorUser.email}`) : null)
      : null)

  const currentPhotoUrl = rawPhoto
    ? rawPhoto.startsWith('http') || rawPhoto.startsWith('data:')
      ? rawPhoto
      : apiUrl(rawPhoto)
    : null

  const handleClose = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setErrorMessage('')
    setSuccessMessage('')
    onClose()
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    setErrorMessage('')
    setSuccessMessage('')
    if (!file) return

    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type.toLowerCase())) {
      setErrorMessage('Please select a valid image file (JPEG, PNG, or WebP).')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size exceeds the 5 MB limit. Please choose a smaller photo.')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))

    const reader = new FileReader()
    reader.onload = () => setBase64Data(reader.result)
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!selectedFile) {
      setErrorMessage('Please select an image file to upload.')
      return
    }

    setIsUploading(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      let b64 = base64Data
      if (!b64) {
        b64 = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => reject(new Error('Unable to read selected photo file.'))
          reader.readAsDataURL(selectedFile)
        })
      }

      if (!b64) {
        throw new Error('Unable to process the selected photo. Please select another image.')
      }

      let finalPhotoUrl = b64
      let uploadedToBackend = false

      try {
        const token =
          localStorage.getItem('cardiopredict_access_token') ||
          sessionStorage.getItem('cardiopredict_access_token') ||
          'demo-access-token-carter-2026'

        const formData = new FormData()
        formData.append('file', selectedFile)

        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 6000)

        const uniqueUrls = getAuthCandidateUrls('/auth/profile-photo')
        let res = null

        for (const url of uniqueUrls) {
          try {
            const attempt = await fetch(url, {
              method: 'POST',
              headers: token ? { Authorization: `Bearer ${token}` } : {},
              body: formData,
              signal: controller.signal,
            })
            if (attempt.ok) {
              res = attempt
              break
            } else if (attempt.status === 400 || attempt.status === 422) {
              const errJson = await attempt.json().catch(() => ({}))
              throw new Error(errJson.detail || 'Invalid image file provided.')
            }
          } catch (innerErr) {
            if (innerErr.message && (innerErr.message.includes('Invalid') || innerErr.message.includes('limit') || innerErr.message.includes('format'))) {
              throw innerErr
            }
          }
        }
        clearTimeout(timeoutId)

        if (res && res.ok) {
          const data = await res.json()
          if (data?.profile_photo_url) {
            finalPhotoUrl = data.profile_photo_url
            uploadedToBackend = true
          }
        }
      } catch (uploadErr) {
        if (uploadErr.message && (uploadErr.message.includes('Invalid') || uploadErr.message.includes('limit') || uploadErr.message.includes('format'))) {
          throw uploadErr
        }
      }

      try {
        localStorage.setItem('cardiopredict_doctor_profile_photo', finalPhotoUrl)
        localStorage.setItem('cardiopredict_doctor_profile_photo_base64', b64)
        if (doctorUser?.email) {
          localStorage.setItem(`cardiopredict_photo_${doctorUser.email}`, finalPhotoUrl)
          localStorage.setItem(`cardiopredict_photo_base64_${doctorUser.email}`, b64)
        }
        const authKeys = ['hf_predictor_doctor_auth_v1', 'cardiopredict_current_doctor']
        authKeys.forEach((key) => {
          ;[localStorage, sessionStorage].forEach((storage) => {
            const raw = storage.getItem(key)
            if (raw) {
              try {
                const parsed = JSON.parse(raw)
                parsed.profile_photo_url = finalPhotoUrl
                parsed.profilePhotoUrl = finalPhotoUrl
                parsed.profile_photo_base64 = b64
                storage.setItem(key, JSON.stringify(parsed))
              } catch {
                // Storage parse skipped
              }
            }
          })
        })
      } catch {
        // Storage unavailable
      }

      setSuccessMessage(
        uploadedToBackend
          ? 'Profile photo synchronized with your physician account.'
          : 'Profile photo saved locally for this browser session.'
      )

      if (onPhotoUpdated) onPhotoUpdated(finalPhotoUrl)

      setTimeout(() => {
        handleClose()
      }, 650)
    } catch (err) {
      setErrorMessage(err.message || 'An error occurred during photo upload.')
    } finally {
      setIsUploading(false)
    }
  }

  const displayImage = previewUrl || currentPhotoUrl

  return (
    <ModalDialog open={isOpen} onClose={handleClose} titleId="profile-modal-title" maxWidth="440px">
      <div className="np-modal-header">
        <div>
          <span className="np-modal-kicker">Physician Settings</span>
          <h3 id="profile-modal-title" className="np-modal-title">
            Profile Photo
          </h3>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {cleanName} &bull; {cleanRole}
          </div>
        </div>
        <ModalCloseButton onClick={handleClose} label="Close profile settings" />
      </div>

      <div className="np-modal-body" style={{ textAlign: 'center' }}>
        <div
          style={{
            width: '108px',
            height: '108px',
            borderRadius: '50%',
            margin: '0.25rem auto',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-violet))',
            border: '2px solid var(--border-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.85rem',
            fontWeight: 700,
            color: '#FFFFFF',
          }}
        >
          {displayImage ? (
            <img src={displayImage} alt={cleanName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <div>
          <SecondaryButton onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
            <Camera size={16} aria-hidden="true" />
            <span>{selectedFile ? 'Choose Another Image' : 'Select Image (JPEG / PNG / WebP)'}</span>
          </SecondaryButton>
          {selectedFile && (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
              Selected: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(0)} KB)
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="alert-banner error" role="alert" style={{ textAlign: 'left' }}>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.7rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--risk-low-bg)',
              border: '1px solid var(--risk-low-border)',
              color: 'var(--risk-low)',
              fontSize: '0.83rem',
              textAlign: 'left',
            }}
          >
            <CheckCircle2 size={16} />
            <span>{successMessage}</span>
          </div>
        )}
      </div>

      <div className="np-modal-footer">
        <SecondaryButton onClick={handleClose} disabled={isUploading}>Cancel</SecondaryButton>
        <PrimaryButton onClick={handleSave} loading={isUploading} disabled={!selectedFile || isUploading}>
          {!isUploading && <Upload size={15} aria-hidden="true" />}
          <span>{isUploading ? 'Saving...' : 'Save Photo'}</span>
        </PrimaryButton>
      </div>
    </ModalDialog>
  )
}
