import { useEffect, useMemo, useState } from 'react'
import { ScrollText } from 'lucide-react'
import { useGetActivityLogsQuery } from '@/features/admin/adminApi'
import useDebouncedValue from '@/hooks/useDebouncedValue'
import {
  EmptyState,
  FilterSelect,
  PageHero,
  Pagination,
  Panel,
  SearchField,
} from '@/components/admin/adminUi'

const ACTION_OPTIONS = [
  'all',
  'auth',
  'products',
  'orders',
  'knowledge',
  'users',
]

const ACTION_LABELS = {
  'auth.login': 'Logged in',
  'auth.password_change': 'Changed password',
  'auth.password_reset_request': 'Requested password reset',
  'auth.password_reset': 'Reset password',
  'products.create': 'Created product',
  'products.update': 'Updated product',
  'products.delete': 'Deleted product',
  'products.import': 'Imported products',
  'products.sync': 'Synced products from Sheets',
  'orders.update': 'Updated order',
  'orders.delete': 'Deleted order',
  'knowledge.create': 'Created knowledge post',
  'knowledge.update': 'Updated knowledge post',
  'knowledge.duplicate': 'Duplicated knowledge post',
  'knowledge.delete': 'Deleted knowledge post',
  'users.create': 'Created user',
  'users.update': 'Updated user',
  'users.delete': 'Deleted user',
}

function formatAction(action) {
  return ACTION_LABELS[action] || action
}

function formatWhen(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

export default function AdminActivityLogsPage() {
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput, 400)
  const [filters, setFilters] = useState({
    q: '',
    action: 'all',
    page: 1,
  })

  const queryArgs = useMemo(
    () => ({ ...filters, limit: 50 }),
    [filters],
  )

  const { data, error, isLoading, isFetching, isSuccess } =
    useGetActivityLogsQuery(queryArgs)

  const items = data?.items || []
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 }
  const errorMessage = error?.data?.message || error?.error || ''

  useEffect(() => {
    document.title = 'Activity | Admin | Imperial Co'
  }, [])

  useEffect(() => {
    setFilters((prev) =>
      prev.q === debouncedSearch && prev.page === 1
        ? prev
        : { ...prev, q: debouncedSearch, page: 1 },
    )
  }, [debouncedSearch])

  const showLoading = isLoading && !isSuccess && !data

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Audit trail"
        title="Activity"
        description="What admins did in the panel — logins, product and order changes, knowledge edits, and user management."
      />

      <Panel>
        <div className="grid gap-3 lg:grid-cols-[1.4fr_220px_auto]">
          <SearchField
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={(q) => {
              setSearchInput(q)
              setFilters((prev) => ({ ...prev, q, page: 1 }))
            }}
            placeholder="Search actor, action, resource, IP…"
          />
          <FilterSelect
            label="Category"
            value={filters.action}
            options={ACTION_OPTIONS}
            onChange={(action) =>
              setFilters((prev) => ({ ...prev, action, page: 1 }))
            }
          />
          {isFetching && data ? (
            <span className="self-end pb-2 text-xs font-semibold text-slate-soft">
              Refreshing…
            </span>
          ) : null}
        </div>
      </Panel>

      {errorMessage ? (
        <Panel>
          <p className="text-sm font-semibold text-red-600">{errorMessage}</p>
        </Panel>
      ) : null}

      {showLoading ? (
        <Panel>
          <p className="text-sm text-slate-soft">Loading activity…</p>
        </Panel>
      ) : null}

      {!showLoading && !errorMessage && items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No activity yet"
          description="Admin actions will appear here as people use the panel."
        />
      ) : null}

      {!showLoading && items.length > 0 ? (
        <Panel padded={false} className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-brand/10 bg-brand-muted/40 text-xs uppercase tracking-wide text-slate-soft">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Resource</th>
                <th className="px-4 py-3 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-brand/5 last:border-0 hover:bg-brand-muted/20"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-slate-body">
                    {formatWhen(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">
                      {row.actorName || '—'}
                    </div>
                    <div className="text-xs text-slate-soft">
                      {row.actorEmail || 'Unknown'}
                      {row.actorRole ? ` · ${row.actorRole}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-brand">
                      {formatAction(row.action)}
                    </div>
                    <div className="text-xs text-slate-soft">{row.action}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">
                      {row.resourceLabel || '—'}
                    </div>
                    <div className="text-xs text-slate-soft">
                      {[row.resourceType, row.resourceId]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-soft">
                    {row.ip || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}

      <Pagination
        page={pagination.page}
        pages={pagination.pages}
        total={pagination.total}
        onChange={(page) => setFilters((prev) => ({ ...prev, page }))}
      />
    </div>
  )
}
