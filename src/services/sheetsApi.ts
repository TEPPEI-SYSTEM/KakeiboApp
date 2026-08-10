import type { Transaction } from '../types/transaction'
import { googleApiFetch } from './http'

const SHEET_NAME = 'Transactions'
const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets'

export async function checkSpreadsheetAccess(spreadsheetId: string, accessToken: string): Promise<void> {
  await googleApiFetch(`${SHEETS_BASE}/${spreadsheetId}?fields=spreadsheetId`, accessToken)
}

function rowToTransaction(row: string[]): Transaction {
  const [id, date, type, category, amount, memo, storeName, receiptDriveFileId, createdAt, device] = row
  return {
    id: id ?? '',
    date: date ?? '',
    type: type === 'income' ? 'income' : 'expense',
    category: category ?? '',
    amount: Number(amount ?? 0),
    memo: memo ?? '',
    storeName: storeName ?? '',
    receiptDriveFileId: receiptDriveFileId || null,
    createdAt: createdAt ?? '',
    device: device ?? '',
  }
}

function transactionToRow(t: Transaction): string[] {
  return [
    t.id,
    t.date,
    t.type,
    t.category,
    String(t.amount),
    t.memo,
    t.storeName,
    t.receiptDriveFileId ?? '',
    t.createdAt,
    t.device,
  ]
}

export async function fetchTransactions(spreadsheetId: string, accessToken: string): Promise<Transaction[]> {
  const range = `${SHEET_NAME}!A2:J`
  const response = await googleApiFetch(
    `${SHEETS_BASE}/${spreadsheetId}/values/${encodeURIComponent(range)}`,
    accessToken,
  )
  const data = (await response.json()) as { values?: string[][] }
  return (data.values ?? []).map(rowToTransaction)
}

export async function appendTransactions(
  spreadsheetId: string,
  accessToken: string,
  transactions: Transaction[],
): Promise<void> {
  if (transactions.length === 0) return
  const range = `${SHEET_NAME}!A:J`
  await googleApiFetch(
    `${SHEETS_BASE}/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: transactions.map(transactionToRow) }),
    },
  )
}

export async function appendTransaction(
  spreadsheetId: string,
  accessToken: string,
  transaction: Transaction,
): Promise<void> {
  await appendTransactions(spreadsheetId, accessToken, [transaction])
}
