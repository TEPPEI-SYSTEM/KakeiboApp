import { useAuth } from './AuthContext'

export default function AccessDeniedScreen() {
  const { profile, retryAccessCheck, signOut } = useAuth()

  return (
    <div className="page" style={{ textAlign: 'center', paddingTop: 48 }}>
      <h2>アクセス権がありません</h2>
      <p className="placeholder-note">
        {profile?.email} は家計簿データへのアクセスを許可されていません。
        <br />
        管理者にGoogleスプレッドシートとDriveフォルダの共有を依頼してください。
      </p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 }}>
        <button type="button" onClick={retryAccessCheck}>
          もう一度確認する
        </button>
        <button type="button" onClick={signOut}>
          別のアカウントでサインイン
        </button>
      </div>
    </div>
  )
}
