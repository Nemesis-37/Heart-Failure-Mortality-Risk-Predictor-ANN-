/**
 * swrCache.js
 * ===========
 * Lightweight stale-while-revalidate client cache for non-mutation analytics
 * and directory reads. Strictly scoped per signed-in clinician identifier so
 * records never cross accounts, and cleared completely on sign-out or 401.
 *
 * NOTE: Never used for /predict or OTP submissions.
 */

const _memoryCache = new Map()

const FRESH_TTL_MS = 25 * 1000
const STALE_TTL_MS = 5 * 60 * 1000

export function getDoctorCacheScope(doctorUser) {
  const raw = doctorUser?.doctorId || doctorUser?.email || 'anon'
  return String(raw).toLowerCase().trim()
}

export function buildSwrKey(scope, resource) {
  return `np_swr:${scope}:${resource}`
}

export function readSwrCache(key) {
  const now = Date.now()
  let entry = _memoryCache.get(key)

  if (!entry && typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        entry = JSON.parse(raw)
        _memoryCache.set(key, entry)
      }
    } catch {
      // Ignore storage parse failure
    }
  }

  if (!entry || typeof entry.ts !== 'number') {
    return { hit: false, isFresh: false, data: null }
  }

  const age = now - entry.ts
  if (age > STALE_TTL_MS) {
    _memoryCache.delete(key)
    return { hit: false, isFresh: false, data: null }
  }

  return {
    hit: true,
    isFresh: age <= FRESH_TTL_MS,
    data: entry.data,
    updatedAt: entry.ts,
  }
}

export function writeSwrCache(key, data) {
  const entry = { ts: Date.now(), data }
  _memoryCache.set(key, entry)
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(key, JSON.stringify(entry))
    } catch {
      // Ignore quota exceeded
    }
  }
  return entry
}

export function invalidateSwrResource(scope, resourcePrefix = '') {
  const prefix = `np_swr:${scope}:${resourcePrefix}`
  for (const k of _memoryCache.keys()) {
    if (k.startsWith(prefix)) _memoryCache.delete(k)
  }
  if (typeof sessionStorage !== 'undefined') {
    try {
      const toRemove = []
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i)
        if (k && k.startsWith(prefix)) toRemove.push(k)
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k))
    } catch {
      // Ignore storage error
    }
  }
}

export function clearAllSwrCache() {
  _memoryCache.clear()
  if (typeof sessionStorage !== 'undefined') {
    try {
      const toRemove = []
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i)
        if (k && k.startsWith('np_swr:')) toRemove.push(k)
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k))
    } catch {
      // Ignore storage error
    }
  }
}
