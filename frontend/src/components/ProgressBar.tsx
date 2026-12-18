/** Barra de progresso: `label` já vem traduzido (ex.: "3 de 5 no carrinho"). */
export function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="progress">
      <div className="progress-text"><span>{label}</span><strong>{percent}%</strong></div>
      <div className="progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
