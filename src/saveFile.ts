/** Confie un fichier au téléphone : menu de partage s'il accepte les fichiers, sinon téléchargement. */
export async function saveFile(name: string, text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([text], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  // Laisse au navigateur le temps de lire le fichier.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  return 'downloaded'
}
