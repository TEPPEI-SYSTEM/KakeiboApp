export type TransactionType = 'expense' | 'income'

export interface Transaction {
  id: string
  date: string // YYYY-MM-DD
  type: TransactionType
  category: string
  amount: number
  memo: string
  storeName: string
  receiptDriveFileId: string | null
  createdAt: string // ISO 8601
  device: string
}
