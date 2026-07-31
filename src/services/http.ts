export class AccessDeniedError extends Error {
  constructor(message = 'このGoogleアカウントには共有されていません') {
    super(message)
    this.name = 'AccessDeniedError'
  }
}

export async function googleApiFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (response.status === 403 || response.status === 404) {
    throw new AccessDeniedError()
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Google API error (${response.status}): ${body}`)
  }
  return response
}
