import { apiRequest, getStoredToken, setStoredToken } from '../apiClient'

const REFRESH_TOKEN_KEY = 'codyssey.auth.refresh.v1'

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
const SUPABASE_URL = (env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '')
const SUPABASE_ANON_KEY = (env.VITE_SUPABASE_ANON_KEY || '').trim()

export interface UserPublic {
  id: string
  username: string
  email: string
  full_name: string
  avatar_initials: string
  role: string
  level: number
  xp: number
  streak_days: number
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: UserPublic
  confirmation_required?: boolean | undefined
}

function setRefreshToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token)
    else localStorage.removeItem(REFRESH_TOKEN_KEY)
  } catch {
    /* ignore storage errors */
  }
}

async function supabaseAuthFetch<T>(
  path: string,
  body?: Record<string, unknown>,
  accessToken?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  const resp = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method: 'POST',
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>
  if (!resp.ok) {
    const msg =
      (typeof data.msg === 'string' && data.msg) ||
      (typeof data.error_description === 'string' && data.error_description) ||
      (typeof data.message === 'string' && data.message) ||
      `Supabase authentication failed (${resp.status})`
    throw new Error(msg)
  }
  return data as T
}

export const authService = {
  isSupabaseAuthEnabled: () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY),

  hasToken: () => Boolean(getStoredToken()),

  me: () => apiRequest<UserPublic>('/auth/me'),

  async login(email: string, password: string): Promise<TokenResponse> {
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      try {
        const supa = await supabaseAuthFetch<{
          access_token?: string
          refresh_token?: string
          token_type?: string
        }>('/token?grant_type=password', { email, password })

        if (supa.access_token) {
          setStoredToken(supa.access_token)
          setRefreshToken(supa.refresh_token ?? null)
          const user = await apiRequest<UserPublic>('/auth/me')
          return {
            access_token: supa.access_token,
            token_type: supa.token_type || 'bearer',
            user,
          }
        }
      } catch (supaErr) {
        // Preserve seamless login for seeded/legacy Codyssey PostgreSQL accounts (e.g. demo accounts)
        try {
          const fallback = await apiRequest<TokenResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          })
          setStoredToken(fallback.access_token)
          setRefreshToken(null)
          return fallback
        } catch {
          throw supaErr
        }
      }
    }

    const res = await apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(res.access_token)
    return res
  },

  async register(payload: {
    username: string
    email: string
    full_name: string
    password: string
  }): Promise<TokenResponse> {
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      try {
        const supa = await supabaseAuthFetch<{
          access_token?: string
          refresh_token?: string
          token_type?: string
          user?: { id?: string; email?: string }
        }>('/signup', {
          email: payload.email,
          password: payload.password,
          data: {
            username: payload.username,
            full_name: payload.full_name,
          },
        })

        if (supa.access_token) {
          setStoredToken(supa.access_token)
          setRefreshToken(supa.refresh_token ?? null)
          const user = await apiRequest<UserPublic>('/auth/me')
          return {
            access_token: supa.access_token,
            token_type: supa.token_type || 'bearer',
            user,
          }
        }

        // Email confirmation enabled on Supabase project
        return {
          access_token: '',
          token_type: 'bearer',
          confirmation_required: true,
          user: {
            id: supa.user?.id || 'pending',
            username: payload.username,
            email: payload.email,
            full_name: payload.full_name,
            avatar_initials: payload.full_name.slice(0, 2).toUpperCase() || 'CL',
            role: 'student',
            level: 1,
            xp: 0,
            streak_days: 1,
          },
        }
      } catch (supaErr) {
        // Fall back to direct Codyssey PostgreSQL signup if Supabase Free Tier email rate limit triggers
        const msg = supaErr instanceof Error ? supaErr.message.toLowerCase() : ''
        if (msg.includes('rate limit') || msg.includes('429') || msg.includes('email')) {
          const fallback = await apiRequest<TokenResponse>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
          })
          setStoredToken(fallback.access_token)
          setRefreshToken(null)
          return fallback
        }
        throw supaErr
      }
    }

    const res = await apiRequest<TokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setStoredToken(res.access_token)
    return res
  },

  async recoverPassword(email: string): Promise<void> {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error('Password recovery requires Supabase Auth to be configured.')
    }
    await supabaseAuthFetch('/recover', {
      email,
      redirect_to: `${window.location.origin}/dashboard`,
    })
  },

  logout() {
    const token = getStoredToken()
    if (SUPABASE_URL && SUPABASE_ANON_KEY && token) {
      void supabaseAuthFetch('/logout', undefined, token).catch(() => {
        /* ignore network logout errors */
      })
    }
    setStoredToken(null)
    setRefreshToken(null)
  },
}
