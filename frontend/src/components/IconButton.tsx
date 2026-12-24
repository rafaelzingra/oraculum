import type { ButtonHTMLAttributes } from 'react'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'title'> & {
  icon: 'edit' | 'close' | 'trash' | 'more'
  /** Nome acessível, repetido no `title` (dica ao passar o mouse). */
  label: string
  variant?: 'neutral' | 'danger'
}

const paths = {
  edit: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
}

/** Botão só com ícone: área de toque de 44 px e ícone de 18 px. */
export function IconButton({ icon, label, variant = 'neutral', className = '', type = 'button', ...props }: Props) {
  return (
    <button type={type} className={`icon-button icon-button--${variant} ${className}`.trim()} aria-label={label} title={label} {...props}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {paths[icon]}
      </svg>
    </button>
  )
}
