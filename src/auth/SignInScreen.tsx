import { useAuth } from './AuthContext'

export default function SignInScreen() {
  const { status, signIn, errorMessage } = useAuth()

  return (
    <div className="page" style={{ textAlign: 'center', paddingTop: 48 }}>
      <h2>家計簿アプリ</h2>
      <p className="placeholder-note">
        許可されたGoogleアカウントでサインインすると、共有された家計簿データにアクセスできます。
      </p>
      <button
        type="button"
        onClick={signIn}
        disabled={status === 'authenticating' || status === 'initializing'}
      >
        {status === 'authenticating' ? 'サインイン中…' : 'Googleでサインイン'}
      </button>
      {errorMessage && <p style={{ color: 'var(--expense)' }}>{errorMessage}</p>}
    </div>
  )
}
