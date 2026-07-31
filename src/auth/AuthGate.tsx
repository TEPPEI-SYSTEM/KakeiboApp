import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
import SignInScreen from './SignInScreen'
import AccessDeniedScreen from './AccessDeniedScreen'

export default function AuthGate({ children }: { children: ReactNode }) {
  const { status, signIn } = useAuth()

  switch (status) {
    case 'initializing':
    case 'checking-access':
      return (
        <div className="page" style={{ textAlign: 'center', paddingTop: 48 }}>
          <p className="placeholder-note">読み込み中…</p>
        </div>
      )
    case 'signed-out':
    case 'authenticating':
      return <SignInScreen />
    case 'access-denied':
      return <AccessDeniedScreen />
    case 'error':
      return (
        <div className="page" style={{ textAlign: 'center', paddingTop: 48 }}>
          <p style={{ color: 'var(--expense)' }}>エラーが発生しました。もう一度お試しください。</p>
          <button type="button" onClick={signIn}>
            再試行
          </button>
        </div>
      )
    case 'authorized':
      return <>{children}</>
    default:
      return null
  }
}
