
import { useEffect, useState } from 'react'
import { btn2, inp, type Note } from '../lib/ui'
import { money } from '../lib/order'
import { getSummary, downloadCsv, type Summary, type Range } from '../lib/report'
import BarChart from './BarChart'
import type { Restaurant } from '../lib/types'

const PRESETS: [Range['preset'], string][] = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['7d', 'Last 7 days'],
  ['30d', 'Last 30 days'],
  ['month', 'This month'],
  ['custom', 'Custom range']
]

const mins = (v: number | null) =>
  v === null || v === undefined ? '–' : `${v} min`

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white border border-line rounded-xl p-3">
      <p className="text-xs text-mute">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
    </div>
  )
}

function Rank({
  title,
  rows,
  unit
}: {
  title: string
  rows: { name: string; n: number }[]
  unit: string
}) {
  return (
    <div className="bg-white border border-line rounded-xl p-3">
      <p className="font-semibold mb-2">{title}</p>

      {rows.length === 0 ? (
        <p className="text-sm text-mute">No data</p>
      ) : (
        rows.map((x, i) => (
          <div
            key={i}
            className="flex justify-between text-sm py-0.5"
          >
            <span className="truncate pr-2">
              {i + 1}. {x.name}
            </span>
            <span className="tabular-nums text-mute">
              {x.n} {unit}
            </span>
          </div>
        ))
      )}
    </div>
  )
}

export default function AnalyticsTab({
  r,
  note
}: {
  r: Restaurant
  note: Note
}) {
  const [rg, setRg] = useState<Range>({
    preset: 'today',
    d1: '',
    d2: ''
  })

  const [s, setS] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (rg.preset === 'custom' && (!rg.d1 || !rg.d2)) {
      setLoading(false)
      setS(null)
      return
    }

    let stop = false

    setLoading(true)
    setS(null)

    getSummary(r.id, rg)
      .then(v => {
        if (!stop) {
          setS(v)
          setLoading(false)
        }
      })
      .catch(e => {
        if (!stop) {
          note('err', (e as Error).message)
          setLoading(false)
        }
      })

    return () => {
      stop = true
    }
  }, [r.id, rg])

  async function exportCsv() {
    setBusy(true)

    try {
      await downloadCsv(r.id, rg)
    } catch (e) {
      note('err', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">

      <div className="flex flex-wrap gap-2">
        <select
          className={inp + ' !w-auto'}
          value={rg.preset}
          onChange={e =>
            setRg({
              ...rg,
              preset: e.target.value as Range['preset']
            })
          }
        >
          {PRESETS.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>

        {rg.preset === 'custom' && (
          <>
            <input
              type="date"
              className={inp + ' !w-auto'}
              value={rg.d1}
              onChange={e =>
                setRg({ ...rg, d1: e.target.value })
              }
            />

            <input
              type="date"
              className={inp + ' !w-auto'}
              value={rg.d2}
              min={rg.d1 || undefined}
              onChange={e =>
                setRg({ ...rg, d2: e.target.value })
              }
            />
          </>
        )}

        <button
          className={btn2}
          disabled={busy || (rg.preset === 'custom' && (!rg.d1 || !rg.d2))}
          onClick={exportCsv}
        >
          {busy ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {loading && (
        <p className="text-sm text-mute">Loading…</p>
      )}

      {!loading && s && (
        s.placed === 0 ? (
          <p className="text-sm text-mute">
            No orders in this period.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Revenue (paid)" value={money(s.revenue)} />
              <Stat label="Paid orders" value={s.paid} />
              <Stat label="Average order" value={money(s.avg_order)} />
              <Stat label="Orders placed" value={s.placed} />
              <Stat label="Completed" value={s.completed} />
              <Stat label="Pending" value={s.pending} />
              <Stat label="Unpaid" value={s.unpaid} />
              <Stat label="Cancelled / rejected" value={s.cancelled} />
              <Stat
                label="Refunds"
                value={`${s.refunded} · ${money(s.refund_amount)}`}
              />
            </div>

            <div className="bg-white border border-line rounded-xl p-3">
              <p className="font-semibold mb-2">Revenue by day</p>
              <BarChart data={s.daily} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Stat label="Wait to start" value={mins(s.avg_wait_min)} />
              <Stat label="Preparing" value={mins(s.avg_prep_min)} />
              <Stat label="Order to ready" value={mins(s.avg_total_min)} />
            </div>

            <Rank
              title="Best selling"
              rows={s.best.map(x => ({
                name: x.name,
                n: x.qty
              }))}
              unit="sold"
            />

            <Rank
              title="Least selling (available dishes)"
              rows={s.least.map(x => ({
                name: x.name,
                n: x.qty
              }))}
              unit="sold"
            />

            <Rank
              title="Most active tables"
              rows={s.tables.map(x => ({
                name: x.name,
                n: x.orders
              }))}
              unit="orders"
            />

            <p className="text-xs text-mute">
              Revenue counts only paid orders that were not cancelled or rejected.
              Dates use {s.timezone}.
            </p>
          </>
        )
      )}
    </div>
  )
}

// end
