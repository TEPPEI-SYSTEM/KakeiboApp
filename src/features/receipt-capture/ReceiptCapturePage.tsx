import { useState, type ChangeEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { appendTransactions } from '../../services/sheetsApi'
import { uploadReceiptImage } from '../../services/driveApi'
import { detectText } from '../../services/visionApi'
import { SPREADSHEET_ID, DRIVE_FOLDER_ID } from '../../lib/config'
import { getDeviceLabel } from '../../lib/device'
import { localToday } from '../../lib/date'
import { EXPENSE_CATEGORIES } from '../../lib/categories'
import { guessCategory } from '../../lib/categoryRules'
import { resizeImage } from './imageUtils'
import { parseReceiptText } from './receiptParser'
import type { Transaction } from '../../types/transaction'

type Step = 'idle' | 'processing' | 'review' | 'saving' | 'saved'

interface ItemRow {
  id: string
  name: string
  amount: string
  category: string
}

function newItemRow(category: string, name = '', amount = ''): ItemRow {
  return { id: crypto.randomUUID(), name, amount, category }
}

export default function ReceiptCapturePage() {
  const { accessToken } = useAuth()
  const [step, setStep] = useState<Step>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [imageBlob, setImageBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [date, setDate] = useState(localToday())
  const [storeName, setStoreName] = useState('')
  const [ocrTotal, setOcrTotal] = useState<number | null>(null)
  const [items, setItems] = useState<ItemRow[]>([newItemRow(EXPENSE_CATEGORIES[0])])

  const itemsTotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)

  function resetForm() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setStep('idle')
    setImageBlob(null)
    setPreviewUrl(null)
    setDate(localToday())
    setStoreName('')
    setOcrTotal(null)
    setItems([newItemRow(EXPENSE_CATEGORIES[0])])
    setErrorMessage('')
  }

  function updateItem(id: string, patch: Partial<ItemRow>) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function addItem() {
    setItems((prev) => [...prev, newItemRow(prev[prev.length - 1]?.category ?? EXPENSE_CATEGORIES[0])])
  }

  function removeItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev))
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setStep('processing')
    setErrorMessage('')

    let resized: { blob: Blob; base64: string }
    try {
      resized = await resizeImage(file)
    } catch {
      setErrorMessage('画像の読み込みに失敗しました')
      setStep('idle')
      return
    }

    setImageBlob(resized.blob)
    setPreviewUrl(URL.createObjectURL(resized.blob))

    try {
      const text = await detectText(resized.base64)
      const parsed = parseReceiptText(text)
      if (parsed.date) setDate(parsed.date)
      if (parsed.storeName) setStoreName(parsed.storeName)
      setOcrTotal(parsed.amount)

      const storeCategory = guessCategory(parsed.storeName) ?? EXPENSE_CATEGORIES[0]
      if (parsed.items.length > 0) {
        setItems(
          parsed.items.map((item) =>
            newItemRow(guessCategory(item.name) ?? storeCategory, item.name, String(item.amount)),
          ),
        )
      } else {
        setItems([newItemRow(storeCategory, '', parsed.amount ? String(parsed.amount) : '')])
      }
    } catch (err) {
      setErrorMessage(
        `文字の読み取りに失敗しました(${err instanceof Error ? err.message : '不明なエラー'})。金額などを手動で入力してください。`,
      )
    }
    setStep('review')
  }

  async function handleSave() {
    if (!accessToken || !imageBlob) return
    if (items.some((item) => !(Number(item.amount) > 0))) {
      setErrorMessage('すべての明細に金額を正しく入力してください')
      return
    }

    setStep('saving')
    setErrorMessage('')
    try {
      const fileId = await uploadReceiptImage(DRIVE_FOLDER_ID, accessToken, imageBlob, `receipt-${Date.now()}.jpg`)
      const createdAt = new Date().toISOString()
      const device = getDeviceLabel()
      const transactions: Transaction[] = items.map((item) => ({
        id: crypto.randomUUID(),
        date,
        type: 'expense',
        category: item.category,
        amount: Number(item.amount),
        memo: item.name,
        storeName,
        receiptDriveFileId: fileId,
        createdAt,
        device,
      }))
      await appendTransactions(SPREADSHEET_ID, accessToken, transactions)
      setStep('saved')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '保存に失敗しました')
      setStep('review')
    }
  }

  if (step === 'idle' || step === 'processing') {
    return (
      <div className="page">
        <div className="card" style={{ textAlign: 'center' }}>
          <h2>レシート撮影</h2>
          <p className="placeholder-note">
            カメラでレシートを撮影すると、金額・日付・店舗名を自動で読み取ります。
          </p>
          <label className="btn-primary" style={{ display: 'inline-block', marginTop: 12, cursor: 'pointer' }}>
            {step === 'processing' ? '解析中…' : '撮影する'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              disabled={step === 'processing'}
              style={{ display: 'none' }}
            />
          </label>
          {errorMessage && <p style={{ color: 'var(--expense)' }}>{errorMessage}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>内容を確認</h2>
        {previewUrl && (
          <img
            src={previewUrl}
            alt="レシート"
            style={{ maxWidth: '100%', borderRadius: 8, border: '1px solid var(--border)' }}
          />
        )}

        <label className="form-field">
          日付
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>

        <label className="form-field">
          店舗名(任意)
          <input type="text" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
        </label>

        <div>
          <div className="placeholder-note" style={{ marginBottom: 8 }}>
            明細(商品ごとに金額・分類を入力できます)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {items.map((item) => (
              <div className="item-row" key={item.id}>
                <input
                  type="text"
                  placeholder="品目"
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="金額"
                  value={item.amount}
                  onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                />
                <select value={item.category} onChange={(e) => updateItem(item.id, { category: e.target.value })}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="item-remove"
                  onClick={() => removeItem(item.id)}
                  disabled={items.length === 1}
                  aria-label="この明細を削除"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addItem} style={{ marginTop: 8 }}>
            + 明細を追加
          </button>
        </div>

        <p className="placeholder-note">
          明細合計: {itemsTotal.toLocaleString()}円
          {ocrTotal !== null && ocrTotal !== itemsTotal && ` (レシート読み取りの合計: ${ocrTotal.toLocaleString()}円)`}
        </p>

        {errorMessage && <p style={{ color: 'var(--expense)' }}>{errorMessage}</p>}

        {step === 'saved' ? (
          <>
            <p style={{ color: 'var(--accent)' }}>保存しました</p>
            <button type="button" className="btn-primary" onClick={resetForm}>
              続けて撮影する
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={resetForm} disabled={step === 'saving'}>
              撮り直す
            </button>
            <button type="button" className="btn-primary" onClick={handleSave} disabled={step === 'saving'}>
              {step === 'saving' ? '保存中…' : '保存'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
