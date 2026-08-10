interface CategoryRule {
  keywords: string[]
  category: string
}

const STORE_CATEGORY_RULES: CategoryRule[] = [
  {
    category: '食費',
    keywords: [
      'セブンイレブン', 'ファミリーマート', 'ローソン', 'イオン', '西友', 'ライフ',
      'まいばすけっと', '業務スーパー', '成城石井', 'マルエツ', '生協', 'コープ',
      'ヤオコー', 'サミット', 'スーパー',
    ],
  },
  {
    category: '日用品',
    keywords: ['ドン・キホーテ', 'ドンキホーテ', 'マツモトキヨシ', 'ウエルシア', 'ツルハ', 'サンドラッグ', '無印良品', 'ニトリ', 'ドラッグ'],
  },
  {
    category: '遊び・娯楽',
    keywords: ['カラオケ', '映画', 'シネマ', 'ラウンドワン', 'ゲームセンター'],
  },
  {
    category: '医療',
    keywords: ['薬局', 'クリニック', '病院', '歯科', '医院'],
  },
  {
    category: '衣服・美容',
    keywords: ['ユニクロ', 'GU', 'しまむら', '美容室', '理容'],
  },
  {
    category: '交通',
    keywords: ['ENEOS', '出光', 'タクシー', 'ガソリン'],
  },
  {
    category: '通信費',
    keywords: ['ソフトバンク', 'ドコモ', 'NTT'],
  },
]

export function guessCategory(storeName: string | null): string | null {
  if (!storeName) return null
  for (const rule of STORE_CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => storeName.includes(keyword))) return rule.category
  }
  return null
}
