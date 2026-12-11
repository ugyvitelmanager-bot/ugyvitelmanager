'use client'

import { formatFt } from '../lib/calculations'
import { FtInput, Row } from './shared/PgBlockHelpers'

interface Props {
  reg_terminal_card: number
  reg_pg_card: number
  onChange: (patch: { reg_terminal_card?: number }) => void
}

export function NewTerminalBlock({ reg_terminal_card, reg_pg_card, onChange }: Props) {
  const diff = reg_pg_card - reg_terminal_card
  const filled = reg_pg_card > 0 || reg_terminal_card > 0

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
        💳 Bankkártya terminál (tényleges zárás)
      </h3>

      <Row label="Terminál">
        <FtInput value={reg_terminal_card} onChange={(v) => onChange({ reg_terminal_card: v })} colorClass="focus:ring-purple-400" />
      </Row>

      {filled && diff !== 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 flex items-center justify-between">
          <span className="text-xs font-bold text-amber-700">⚠ PG BK ≠ terminál</span>
          <span className="text-xs font-mono font-bold text-amber-700">
            PG: {formatFt(reg_pg_card)} / T: {formatFt(reg_terminal_card)}
            {' '}({diff > 0 ? '+' : ''}{formatFt(diff)})
          </span>
        </div>
      )}
      {filled && diff === 0 && (
        <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
          <span className="text-xs font-bold text-emerald-700">✓ Terminál egyezik</span>
        </div>
      )}
    </div>
  )
}
