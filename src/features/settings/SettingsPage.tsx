import { useAuth } from '../../auth/AuthContext'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../lib/categories'

export default function SettingsPage() {
  const { profile, signOut } = useAuth()

  return (
    <div className="page">
      <div className="card">
        <h2>アカウント</h2>
        {profile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <img src={profile.picture} alt="" width={40} height={40} style={{ borderRadius: '50%' }} />
            <div>
              <div>{profile.name}</div>
              <div className="placeholder-note">{profile.email}</div>
            </div>
          </div>
        )}
        <button type="button" onClick={signOut}>
          サインアウト
        </button>
      </div>
      <div className="card">
        <h2>支出カテゴリ</h2>
        <p className="placeholder-note">{EXPENSE_CATEGORIES.join(' / ')}</p>
      </div>
      <div className="card">
        <h2>収入カテゴリ</h2>
        <p className="placeholder-note">{INCOME_CATEGORIES.join(' / ')}</p>
      </div>
    </div>
  )
}
