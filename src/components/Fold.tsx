import { useId, type ReactNode } from 'react'

interface Props {
  open: boolean
  onToggle: (next: boolean) => void
  /** 折叠时露出的引子（一两行，带渐隐） */
  preview?: ReactNode
  /** 展开后的完整内容 */
  children: ReactNode
  expandLabel?: string
  collapseLabel?: string
  className?: string
}

/** 可折叠内容：没展开时先露一段引子，点按钮展开全文；展开了再点收起 */
export default function Fold({
  open,
  onToggle,
  preview,
  children,
  expandLabel = '展开全文',
  collapseLabel = '收起',
  className = '',
}: Props) {
  const id = useId()
  return (
    <div className={`fold ${open ? 'open' : ''} ${className}`}>
      {!open && preview != null && (
        <div className="fold-preview" aria-hidden="true">
          {preview}
        </div>
      )}
      <div id={id} className="fold-body" hidden={!open}>
        <div className="fold-inner">{children}</div>
      </div>
      <button
        type="button"
        className={`fold-toggle ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => onToggle(!open)}
      >
        <span>{open ? collapseLabel : expandLabel}</span>
        <i className="fold-arrow" aria-hidden="true">
          ▾
        </i>
      </button>
    </div>
  )
}
