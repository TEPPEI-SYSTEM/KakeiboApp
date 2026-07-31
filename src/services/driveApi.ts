import { googleApiFetch } from './http'

export async function uploadReceiptImage(
  folderId: string,
  accessToken: string,
  file: Blob,
  filename: string,
): Promise<string> {
  const boundary = `kakeibo-${Math.random().toString(36).slice(2)}`
  const metadata = { name: filename, parents: [folderId] }
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`,
    `--${boundary}\r\nContent-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`,
    file,
    `\r\n--${boundary}--`,
  ])

  const response = await googleApiFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    },
  )
  const data = (await response.json()) as { id: string }
  return data.id
}

export function receiptViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`
}
