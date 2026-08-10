export interface ParsedReceipt {
  amount: number | null
  date: string | null // YYYY-MM-DD
  storeName: string | null
}

const TOTAL_KEYWORDS = ['合計金額', 'ご請求額', 'お会計', '合計', '計']

function extractAmount(lines: string[], fullText: string): number | null {
  for (const keyword of TOTAL_KEYWORDS) {
    for (const line of lines) {
      if (!line.includes(keyword)) continue
      const matches = line.match(/[0-9][0-9,]*/g)
      if (!matches) continue
      const numbers = matches.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n) && n > 0)
      if (numbers.length > 0) return numbers[numbers.length - 1]
    }
  }

  // フォールバック: 合計等のキーワードが見つからない場合、レシート上の最大の金額らしき数値を採用
  const matches = fullText.match(/[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,6}/g)
  if (matches) {
    const numbers = matches.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n))
    if (numbers.length > 0) return Math.max(...numbers)
  }
  return null
}

function extractDate(text: string): string | null {
  const match = text.match(/(20\d{2})[/\-年](\d{1,2})[/\-月](\d{1,2})/)
  if (!match) return null
  const [, year, month, day] = match
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

function extractStoreName(lines: string[]): string | null {
  return lines.find((line) => line.length >= 2) ?? null
}

export function parseReceiptText(text: string): ParsedReceipt {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return {
    amount: extractAmount(lines, text),
    date: extractDate(text),
    storeName: extractStoreName(lines),
  }
}
