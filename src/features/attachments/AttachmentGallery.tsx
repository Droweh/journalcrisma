import type { AttachmentRecord } from './attachmentsApi'

type AttachmentGalleryProps = {
  attachments: AttachmentRecord[]
  urls: Record<string, string>
}

export function AttachmentGallery({ attachments, urls }: AttachmentGalleryProps) {
  if (attachments.length === 0) return null

  return (
    <section className="entry-gallery" aria-label="Fotos adjuntas">
      <h2>Fotos</h2>
      <ul className="entry-gallery-list">
        {attachments.map((attachment, index) => {
          const url = urls[attachment.storage_path]
          if (!url) return null
          return (
            <li key={attachment.id}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <img
                  src={url}
                  alt={`Foto adjunta ${index + 1}`}
                  loading="lazy"
                  width={attachment.width ?? undefined}
                  height={attachment.height ?? undefined}
                />
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
