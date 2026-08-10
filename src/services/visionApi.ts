import { VISION_API_KEY } from '../lib/config'

interface VisionResponse {
  responses?: {
    fullTextAnnotation?: { text: string }
    textAnnotations?: { description: string }[]
    error?: { message: string }
  }[]
}

export async function detectText(base64Image: string): Promise<string> {
  const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${VISION_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: [
        {
          image: { content: base64Image },
          features: [{ type: 'TEXT_DETECTION' }],
          imageContext: { languageHints: ['ja'] },
        },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Vision APIエラー (${response.status}): ${body}`)
  }

  const data = (await response.json()) as VisionResponse
  const result = data.responses?.[0]
  if (result?.error) throw new Error(result.error.message)
  return result?.fullTextAnnotation?.text ?? result?.textAnnotations?.[0]?.description ?? ''
}
