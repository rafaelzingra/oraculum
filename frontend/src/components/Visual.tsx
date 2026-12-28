import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`button button--${variant} ${className}`} {...props} />
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string }

export function Field({ label, ...props }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  )
}

export function Panel({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <section className={`panel ${className}`} id={id}>{children}</section>
}

export type MessageTone = 'info' | 'success' | 'error' | 'warning'

export function Message({ children, tone = 'info' }: { children: ReactNode; tone?: MessageTone }) {
  return (
    <div className={`message message--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

/** Feature 083: `action` é o botão do próximo passo, dentro do mesmo quadro tracejado. */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="empty-state" role="status">{children}{action && <div className="empty-state-action">{action}</div>}</div>
}

export function List({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <ul className={`list ${className}`.trim()} id={id}>{children}</ul>
}

export function ListItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <li className={`list-item ${className}`.trim()}>{children}</li>
}

export function BinaryControl(props: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...inputProps } = props
  return <label className="binary-control"><input type="checkbox" {...inputProps} /><span>{label}</span></label>
}
