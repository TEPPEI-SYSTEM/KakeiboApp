import { useState, type ChangeEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { appendTransaction } from '../../services/sheetsApi'
import { uploadReceiptImage } from '../../services/driveApi'
import { detectText } from '../../services/visionApi'
import { SPREADSHEET_ID, DRIVE_FOLDER_ID } from '../../lib/config'
import { getDeviceLabel } from '../../lib/device'
import { EXPENSE_CATEGORIES } from '../../lib/categories'
import { guessCategory } from '../../lib/categoryRules'
import { resizeImage } from './imageUtils'
import { parseReceiptText } from './receiptParser'
import type { Transaction } from '../../types/transaction'

type Step = 'idle' | 'processing' | 'review' | 'saving' | 'saved'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function ReceiptCapturePage() {
  const { accessToken } = useAuth()
  const [step, setStep] = useState<Step>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [imageBlob, setImageBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [date, setDate] = useState(today())
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0])
  const [amount, setAmount] = useState('')
  const [storeName, setStoreName] = useState('')
  const [memo, setMemo] = useState('')

  function resetForm() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setStep('idle')
    setImageBlob(null)
    setPreviewUrl(null)
    setDate(today())
    setCategory(EXPENSE_CATEGORIES[0])
    setAmount('')
    setStoreName('')
    setMemo('')
    setErrorMessage('')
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
      if (parsed.amount) setAmount(String(parsed.amount))
      if (parsed.storeName) setStoreName(parsed.storeName)
      const guessed = guessCategory(parsed.storeName)
      if (guessed) setCategory(guessed)
    } catch (err) {
      setErrorMessage(
        `文字の読み取りに失敗しました(${err instanceof Error ? err.message : '不明なエラー'})。金額などを手動で入力してください。`,
      )
    }
    setStep('review')
  }

  async function handleSave() {
    if (!accessToken || !imageBlob) return
    const amountNumber = Number(amount)
    if (!amountNumber || amountNumber <= 0) {
      setErrorMessage('金額を正しく入力してください')
      return
    }

    setStep('saving')
    setErrorMessage('')
    try {
      const fileId = await uploadReceiptImage(DRIVE_FOLDER_ID, accessToken, imageBlob, `receipt-${Date.now()}.jpg`)
      const transaction: Transaction = {
        id: crypto.randomUUID(),
        date,
        type: 'expense',
        category,
        amount: amountNumber,
        memo,
        storeName,
        receiptDriveFileId: fileId,
        createdAt: new Date().toISOString(),
        device: getDeviceLabel(),
      }
      await appendTransaction(SPREADSHEET_ID, accessToken, transaction)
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
          分類
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => (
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
