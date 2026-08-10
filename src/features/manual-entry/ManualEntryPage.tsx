import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { appendTransaction } from '../../services/sheetsApi'
import { SPREADSHEET_ID } from '../../lib/config'
import { getDeviceLabel } from '../../lib/device'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../lib/categories'
import type { Transaction, TransactionType } from '../../types/transaction'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function ManualEntryPage() {
  const { accessToken } = useAuth()
  const [type, setType] = useState<TransactionType>('expense')
  const [date, setDate] = useState(today())
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0])
  const [amount, setAmount] = useState('')
  const [storeName, setStoreName] = useState('')
  const [memo, setMemo] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType)
    setCategory(nextType === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0])
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!accessToken) return
    const amountNumber = Number(amount)
    if (!amountNumber || amountNumber <= 0) {
      setStatus('error')
      setErrorMessage('金額を正しく入力してください')
      return
    }

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      date,
      type,
      category,
      amount: amountNumber,
      memo,
      storeName,
      receiptDriveFileId: null,
      createdAt: new Date().toISOString(),
      device: getDeviceLabel(),
    }

    setStatus('saving')
    try {
      await appendTransaction(SPREADSHEET_ID, accessToken, transaction)
      setStatus('saved')
      setAmount('')
      setStoreName('')
      setMemo('')
    } catch (err) {
      setStatus('error')
      setErrorMessage(err instanceof Error ? err.message : '保存に失敗しました')
    }
  }

  return (
    <div className="page">
      <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>手入力</h2>

        <div className="segmented">
          <button
            type="button"
            className={type === 'expense' ? 'active' : ''}
            onClick={() => handleTypeChange('expense')}
          >
            支出
          </button>
          <button
            type="button"
            className={type === 'income' ? 'active' : ''}
            onClick={() => handleTypeChange('income')}
          >
            収入
          </button>
        </div>

        <label className="form-field">
          日付
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>

        <label className="form-field">
          分類
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          金額(円)
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label className="form-field">
          店舗名(任意)
          <input type="text" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
        </label>

        <label className="form-field">
          メモ(任意)
          <input type="text" value={memo} onChange={(e) => setMemo(e.target.value)} />
        </label>

        <button type="submit" className="btn-primary" disabled={status === 'saving'}>
          {status === 'saving' ? '保存中…' : '保存'}
        </button>

        {status === 'saved' && <p style={{ color: 'var(--accent)' }}>保存しました</p>}
        {status === 'error' && <p style={{ color: 'var(--expense)' }}>{errorMessage}</p>}
      </form>
    </div>
  )
}
