import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../lib/categories'

export default function SettingsPage() {
  return (
    <div className="page">
      <div className="card">
        <h2>アカウント</h2>
        <p className="placeholder-note">Googleサインインをここに実装します。</p>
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
