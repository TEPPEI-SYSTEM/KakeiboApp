import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { fetchGoogleProfile, loadGoogleIdentityScript, OAUTH_SCOPES, type GoogleProfile } from './googleAuth'
import { checkSpreadsheetAccess } from '../services/sheetsApi'
import { AccessDeniedError } from '../services/http'

const SESSION_KEY = 'kakeibo_auth_session'
const SPREADSHEET_ID = import.meta.env.VITE_SPREADSHEET_ID

type AuthStatus =
  | 'initializing'
  | 'signed-out'
  | 'authenticating'
  | 'checking-access'
  | 'authorized'
  | 'access-denied'
  | 'error'

interface StoredSession {
  accessToken: string
  expiresAt: number
  profile: GoogleProfile
}

interface AuthState {
  status: AuthStatus
  profile: GoogleProfile | null
  accessToken: string | null
  errorMessage: string | null
}

interface AuthContextValue extends AuthState {
  signIn: () => void
  signOut: () => void
  retryAccessCheck: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadSession(): StoredSession | null {
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as StoredSession
    if (parsed.expiresAt <= Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

function saveSession(session: StoredSession) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'initializing',
    profile: null,
    accessToken: null,
    errorMessage: null,
  })
  const tokenClientRef = useRef<ReturnType<NonNullable<Window['google']>['accounts']['oauth2']['initTokenClient']> | null>(null)

  const verifyAccess = useCallback(async (accessToken: string, profile: GoogleProfile) => {
    setState({ status: 'checking-access', accessToken, profile, errorMessage: null })
    try {
      await checkSpreadsheetAccess(SPREADSHEET_ID, accessToken)
      setState({ status: 'authorized', accessToken, profile, errorMessage: null })
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        setState({ status: 'access-denied', accessToken, profile, errorMessage: null })
      } else {
        setState({
          status: 'error',
          accessToken,
          profile,
          errorMessage: err instanceof Error ? err.message : 'アクセス確認に失敗しました',
        })
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google) return

        tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          scope: OAUTH_SCOPES,
          callback: (response) => {
            if (response.error || !response.access_token) {
              setState({
                status: 'error',
                accessToken: null,
                profile: null,
                errorMessage: response.error_description ?? 'サインインに失敗しました',
              })
              return
            }
            fetchGoogleProfile(response.access_token)
              .then((profile) => {
                saveSession({
                  accessToken: response.access_token,
                  expiresAt: Date.now() + response.expires_in * 1000,
                  profile,
                })
                void verifyAccess(response.access_token, profile)
              })
              .catch((err: unknown) => {
                setState({
                  status: 'error',
                  accessToken: null,
                  profile: null,
                  errorMessage: err instanceof Error ? err.message : 'プロフィールの取得に失敗しました',
                })
              })
          },
        })

        const session = loadSession()
        if (session) {
          void verifyAccess(session.accessToken, session.profile)
        } else {
          setState((prev) => ({ ...prev, status: 'signed-out' }))
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setState({
          status: 'error',
          accessToken: null,
          profile: null,
          errorMessage: err instanceof Error ? err.message : 'Google連携の初期化に失敗しました',
        })
      })

    return () => {
      cancelled = true
    }
  }, [verifyAccess])

  const signIn = useCallback(() => {
    if (!tokenClientRef.current) return
    setState((prev) => ({ ...prev, status: 'authenticating' }))
    tokenClientRef.current.requestAccessToken()
  }, [])

  const signOut = useCallback(() => {
    const token = state.accessToken
    clearSession()
    setState({ status: 'signed-out', profile: null, accessToken: null, errorMessage: null })
    if (token && window.google) {
      window.google.accounts.oauth2.revoke(token, () => {})
    }
  }, [state.accessToken])

  const retryAccessCheck = useCallback(() => {
    if (state.accessToken && state.profile) {
      void verifyAccess(state.accessToken, state.profile)
    }
  }, [state.accessToken, state.profile, verifyAccess])

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, retryAccessCheck }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
