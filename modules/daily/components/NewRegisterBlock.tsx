'use client'

import { formatFt } from '../lib/calculations'
import { NEW_REGISTER } from '../lib/registers'
import { FtInput, Row } from './shared/PgBlockHelpers'

interface Props {
  reg_27: number
  reg_18: number
  reg_5: number
  reg_am: number
  reg_tam: number
  reg_atk: number
  reg_pg_cash: number
  reg_pg_card: number
  total: number
  onChange: (patch: {
    reg_27?: number
    reg_18?: number
    reg_5?: number
    reg_am?: number
    reg_tam?: number
    reg_atk?: number
    reg_pg_cash?: number
    reg_pg_card?: number
  }) => void
}

export function NewRegisterBlock({ reg_27, reg_18, reg_5, reg_am, reg_tam, reg_atk, reg_pg_cash, reg_pg_card, total, onChange }: Props) {
  const pgDiff = total - (reg_pg_cash + reg_pg_card)
  const paymentFilled = reg_pg_cash > 0 || reg_pg_card > 0

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
        🧾 {NEW_REGISTER.name}
        <span className="font-normal text-slate-400 normal-case tracking-normal text-xs">AP {NEW_REGISTER.ap}</span>
      </h3>

      {/* Adónem bontás */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Adónem bontás</p>
      <div className="space-y-2 mb-4">
        <Row label="A: 5% (4,76%)">
          <FtInput value={reg_5} onChange={(v) => onChange({ reg_5: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="B: 18% (15,25%)">
          <FtInput value={reg_18} onChange={(v) => onChange({ reg_18: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="C: 27% (21,26%)">
          <FtInput value={reg_27} onChange={(v) => onChange({ reg_27: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="D: AJT">
          <FtInput value={reg_am} onChange={(v) => onChange({ reg_am: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="E: TAM">
          <FtInput value={reg_tam} onChange={(v) => onChange({ reg_tam: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="E: ÁTK">
          <FtInput value={reg_atk} onChange={(v) => onChange({ reg_atk: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <div className="flex justify-between text-xs text-slate-400">
          <span>E gyűjtő együtt (a zárással egyeztethető)</span>
          <span className="font-mono">{formatFt(reg_tam + reg_atk)}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">PG összesen</span>
        <span className="font-mono font-bold text-slate-800">{formatFt(total)}</span>
      </div>

      {/* Fizetési mód bontás */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Fizetési mód (PG szerint)</p>
      <div className="space-y-2">
        <Row label="Készpénz (KP)">
          <FtInput value={reg_pg_cash} onChange={(v) => onChange({ reg_pg_cash: v })} colorClass="focus:ring-emerald-400" />
        </Row>
        <Row label="Bankkártya (BK)">
          <FtInput value={reg_pg_card} onChange={(v) => onChange({ reg_pg_card: v })} colorClass="focus:ring-purple-400" />
        </Row>
      </div>

      {/* Egyezés ellenőrzés */}
      {paymentFilled && pgDiff !== 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 flex items-center justify-between">
          <span className="text-xs font-bold text-amber-700">⚠ KP+BK ≠ PG összesen</span>
          <span className="text-xs font-mono font-bold text-amber-700">
            {pgDiff > 0 ? `+${formatFt(pgDiff)}` : formatFt(pgDiff)} eltérés
          </span>
        </div>
      )}
      {paymentFilled && pgDiff === 0 && (
        <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
          <span className="text-xs font-bold text-emerald-700">✓ KP+BK egyezik a PG összeggel</span>
        </div>
      )}
    </div>
  )
}
