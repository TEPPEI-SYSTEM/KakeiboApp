export interface ParsedReceiptItem {
  name: string
  amount: number
}

export interface ParsedReceipt {
  amount: number | null
  date: string | null // YYYY-MM-DD
  storeName: string | null
  items: ParsedReceiptItem[]
}

const TOTAL_KEYWORDS = ['合計金額', 'ご請求額', 'お会計', '合計', '小計']

const NON_STORE_LINE_PATTERN = /毎度|ありがとう|様|レシート|領収書|登録番号|お買い上げ/

const NON_ITEM_LINE_PATTERN =
  /税込|税抜|小計|合計|消費税|現金|お預り|お釣|様|領収書|レシート|登録番号|通番|TEL|電話|ポイント|カード|クレジット|担当|責任者|店番|営業|お買上|対象|定休日/

function findCommaAmount(line: string): number | null {
  const matches = line.match(/[0-9]{1,3}(?:,[0-9]{3})+/g)
  if (!matches) return null
  const numbers = matches.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n) && n > 0)
  return numbers.length > 0 ? numbers[numbers.length - 1] : null
}

function extractAmount(lines: string[], fullText: string): number | null {
  for (const keyword of TOTAL_KEYWORDS) {
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].includes(keyword)) continue
      const candidates = [lines[i], lines[i + 1], lines[i - 1]].filter((l): l is string => l !== undefined)
      for (const candidate of candidates) {
        const amount = findCommaAmount(candidate)
        if (amount !== null) return amount
      }
    }
  }

  // フォールバック: カンマ区切りの金額らしき数値のうち最大のもの
  // (電話番号・登録番号・商品コードはカンマを含まないため誤検出しにくい)
  const allComma = fullText.match(/[0-9]{1,3}(?:,[0-9]{3})+/g)
  if (allComma) {
    const numbers = allComma.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n))
    if (numbers.length > 0) return Math.max(...numbers)
  }
  return null
}

function extractDate(text: string): string | null {
  const patterns = [/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/, /(20\d{2})[/-](\d{1,2})[/-](\d{1,2})/]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const [, year, month, day] = match
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }
  }
  return null
}

function extractStoreName(lines: string[]): string | null {
  const candidates = lines.filter((line) => !NON_STORE_LINE_PATTERN.test(line))
  const withShopSuffix = candidates.find((line) => line.includes('店'))
  const target = withShopSuffix ?? candidates[0] ?? lines[0] ?? null
  if (!target) return null
  // 末尾にくっついた電話番号などを除去(例: "大丸神戸店050-1781-5000" → "大丸神戸店")
  return target.replace(/[0-9][0-9\-()（）\s]{3,}$/, '').trim() || target
}

function extractItems(lines: string[]): ParsedReceiptItem[] {
  const pattern = /^(.{2,20}?)[\s　]+¥?([0-9]{1,3}(?:,[0-9]{3})*)\s*円?$/
  const items: ParsedReceiptItem[] = []
  for (const line of lines) {
    if (NON_ITEM_LINE_PATTERN.test(line)) continue
    const match = line.match(pattern)
    if (!match) continue
    const name = match[1].trim()
    const amount = Number(match[2].replace(/,/g, ''))
    if (!name || /^[0-9\-\s]+$/.test(name)) continue
    if (!Number.isFinite(amount) || amount <= 0) continue
    items.push({ name, amount })
  }
  return items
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
    items: extractItems(lines),
  }
}
