import { Button } from './Button'

type UpdateNoticeProps = {
  open: boolean
  onUpdate: () => void
}

export function UpdateNotice({ open, onUpdate }: UpdateNoticeProps) {
  if (!open) return null
  return (
    <div className="update-notice" role="status" aria-live="polite">
      <span>Hay una versión nueva de Journal.</span>
      <Button size="compact" onClick={onUpdate}>
        Actualizar
      </Button>
    </div>
  )
}
