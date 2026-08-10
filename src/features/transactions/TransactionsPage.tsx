import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { fetchTransactions } from '../../services/sheetsApi'
import { SPREADSHEET_ID } from '../../lib/config'
import type { Transaction } from '../../types/transaction'

export default function TransactionsPage() {
  const { accessToken } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  const load = useCallback(() => {
    if (!accessToken) return
    setErrorMessage('')
    fetchTransactions(SPREADSHEET_ID, accessToken)
      .then((list) => {
        const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        setTransactions(sorted)
      })
      .catch((err: unknown) => {
        setErrorMessage(err instanceof Error ? err.message : '取得に失敗しました')
      })
  }, [accessToken])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>記録一覧</h2>
        <button type="button" onClick={load}>
          更新
        </button>
      </div>

      {errorMessage && <p style={{ color: 'var(--expense)' }}>{errorMessage}</p>}
      {transactions === null && !errorMessage && <p className="placeholder-note">読み込み中…</p>}
      {transactions?.length === 0 && <p className="placeholder-note">まだ記録がありません</p>}

      {transactions?.map((t) => (
        <div className="card" key={t.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div>
            <div>{t.category}</div>
            <div className="placeholder-note">
              {t.date}
              {t.storeName ? ` ・ ${t.storeName}` : ''}
              {t.memo ? ` ・ ${t.memo}` : ''}
            </div>
          </div>
          <div style={{ color: t.type === 'income' ? 'var(--income)' : 'var(--expense)', fontWeight: 600 }}>
            {t.type === 'income' ? '+' : '-'}
            {t.amount.toLocaleString()}円
          </div>
        </div>
      ))}
    </div>
  )
}
