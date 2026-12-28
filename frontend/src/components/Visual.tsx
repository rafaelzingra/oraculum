import { useId } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`button button--${variant} ${className}`} {...props} />
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; errorAlert?: boolean }

export function Field({ label, error, errorAlert = false, ...props }: FieldProps) {
  const errorId = useId()
  if (!error) {
    return (
      <label className="field">
        <span>{label}</span>
        <input {...props} />
      </label>
    )
  }
  return (
    <div className="field-with-error">
      <label className="field">
        <span>{label}</span>
        <input {...props} aria-invalid="true" aria-describedby={errorId} />
      </label>
      <span className="field-error" id={errorId} role={errorAlert ? 'alert' : undefined}>{error}</span>
    </div>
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

type LoadErrorProps = { message: string; onRetry: () => void; busy?: boolean; canRetry?: boolean }

export function LoadError({ message, onRetry, busy = false, canRetry = true }: LoadErrorProps) {
  const { t } = useI18n()
  return (
    <div className="load-error">
      <Message tone="error">{message}</Message>
      {canRetry && <Button variant="secondary" type="button" onClick={onRetry} disabled={busy}>{t('common.try_again')}</Button>}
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
