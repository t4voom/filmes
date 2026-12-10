import { toBlob } from 'html-to-image'

/**
 * Transforma o story atual em PNG (formato 9:16) e compartilha (Web Share com arquivo)
 * ou baixa. Retorna o que aconteceu.
 */
export async function saveSlide(node: HTMLElement, filename: string, share: boolean): Promise<'shared' | 'downloaded' | 'cancelled'> {
  await document.fonts?.ready
  const opts = {
    pixelRatio: Math.min(3, Math.max(2, window.devicePixelRatio || 2)),
    cacheBust: true,
    // pôsteres que falharem viram um quadro escuro em vez de quebrar a imagem toda
    imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAIAAABgYHAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==',
  }
  let blob: Blob | null
  try {
    blob = await toBlob(node, opts)
  } catch {
    // alguma imagem bloqueou a captura (CORS): gera de novo sem as fotos
    blob = await toBlob(node, { ...opts, filter: (n) => !(n instanceof HTMLImageElement) }).catch(() => null)
  }
  if (!blob) throw new Error('Não foi possível gerar a imagem. Tente de novo.')
  const file = new File([blob], filename, { type: 'image/png' })

  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Minha Retrospectiva no Pipoca 🍿' })
      return 'shared'
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled'
      throw e
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return 'downloaded'
}
