import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import { Check, RefreshCw, Plus, Users, Package, FileText, ScrollText } from 'lucide-react'
import {
  useCreateZohoContactMutation,
  useCreateZohoInvoiceMutation,
  useGetZohoStatusQuery,
  useGetZohoContactMetaQuery,
  useGetZohoContactsQuery,
  useGetZohoInvoicesQuery,
  useGetZohoItemsQuery,
  useGetZohoQuotesQuery,
  useRetryZohoContactSyncMutation,
  useRetryZohoInvoiceSyncMutation,
  useRetryZohoItemSyncMutation,
  useSyncZohoItemMutation,
  useCreateZohoBooksItemMutation,
} from '@/features/admin/adminApi'
import Button from '@/components/ui/Button'
import {
  EmptyState,
  PageHero,
  Panel,
  Pagination,
  StatusPill,
  ZohoBooksPanelHeader,
  fieldClass,
  labelClass,
} from '@/components/admin/adminUi'

const TABS = [
  { id: 'items', label: 'Items', icon: Package },
  { id: 'contacts', label: 'Customers', icon: Users },
  { id: 'quotes', label: 'Quotes', icon: ScrollText },
  { id: 'invoices', label: 'Invoices', icon: FileText },
]

const ZOHO_EMPTY = {
  items: {
    title: 'No items in Zoho',
    description:
      'Create items in Zoho Books → Items, then refresh. Confirm ZOHO_ORGANIZATION_ID matches your Books org.',
  },
  contacts: {
    title: 'No customers in Zoho',
    description: 'Add customers in Zoho Books → Customers, or sync from an order under Local sync records.',
  },
  quotes: {
    title: 'No quotes in Zoho',
    description: 'Customer quotes live in Zoho Books → Quotes (Estimates). Create them there, then refresh.',
  },
  invoices: {
    title: 'No invoices in Zoho',
    description: 'Invoices are listed from Zoho Books → Invoices. Use Create invoice to push a new one from the app.',
  },
}

const emptyAddress = {
  attention: '',
  address: '',
  street2: '',
  city: '',
  state: '',
  zip: '',
  country: '',
}

const CUSTOMER_LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'en_gb', label: 'English (UK)' },
  { value: 'de', label: 'Deutsch' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'it', label: 'Italiano' },
  { value: 'ja', label: '日本語' },
  { value: 'nl', label: 'Nederlands' },
  { value: 'pt', label: 'Português' },
  { value: 'pt_br', label: 'Português (Brasil)' },
  { value: 'sv', label: 'Svenska' },
  { value: 'zh', label: '中文' },
]

const SALUTATIONS = ['', 'Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.']

const emptyContact = {
  contactName: '',
  companyName: '',
  email: '',
  phone: '',
  mobile: '',
  website: '',
  languageCode: 'en',
  customerSubType: 'business',
  contactType: 'customer',
  primaryContact: {
    salutation: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    mobile: '',
    designation: '',
    department: '',
  },
  billingAddress: { ...emptyAddress },
  shippingAddress: { ...emptyAddress },
  companyId: '',
  taxId: '',
  currencyId: '',
  accountsReceivableId: '',
  openingBalance: '',
  paymentTermPresetId: 'due_on_receipt',
  isPortalEnabled: false,
}

const CONTACT_FORM_STEPS = [
  { id: 'general', label: 'Customer' },
  { id: 'other', label: 'Other details' },
  { id: 'address', label: 'Address' },
]

function ContactFormStepper({ steps, currentStep, onStepClick }) {
  return (
    <ol className="mt-5 flex w-full items-center" aria-label="Progress">
      {steps.map((step, index) => {
        const done = index < currentStep
        const active = index === currentStep
        const reachable = index <= currentStep
        return (
          <li
            key={step.id}
            className={`flex items-center ${index < steps.length - 1 ? 'flex-1' : ''}`}
          >
            <button
              type="button"
              disabled={!reachable}
              onClick={() => reachable && onStepClick(index)}
              className={`group flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2 sm:text-left ${
                reachable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                  done
                    ? 'bg-brand text-white'
                    : active
                      ? 'bg-brand text-white ring-4 ring-brand/20'
                      : 'bg-brand-muted/80 text-slate-soft'
                }`}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`max-w-[5.5rem] truncate text-[11px] font-semibold leading-tight sm:max-w-none sm:text-xs ${
                  active ? 'text-brand' : done ? 'text-ink' : 'text-slate-soft'
                }`}
              >
                {step.label}
              </span>
            </button>
            {index < steps.length - 1 ? (
              <p
                className={`mx-2 hidden h-0.5 flex-1 rounded-full sm:block ${
                  index < currentStep ? 'bg-brand' : 'bg-brand/15'
                }`}
                aria-hidden
              />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

const emptyZohoItem = {
  name: '',
  sku: '',
  unit: '',
  rate: '',
  purchaseRate: '',
  itemType: 'inventory',
  description: '',
  hsnOrSac: '',
  isTaxable: true,
}

function ZohoFormSection({ title, children }) {
  return (
    <section className="rounded-2xl border border-brand/10 bg-brand-muted/30 p-4">
      <h4 className="text-xs font-bold uppercase tracking-wide text-brand">{title}</h4>
      <div className="mt-3 grid gap-3">{children}</div>
    </section>
  )
}

const emptyInvoiceLine = {
  zohoItemId: '',
  name: '',
  quantity: 1,
  rate: 0,
}

function syncAlert(title, success, detail) {
  return Swal.fire({
    icon: success ? 'success' : 'error',
    title,
    text: detail || '',
    confirmButtonColor: '#282a74',
  })
}

export default function AdminZohoBooksPage() {
  const [tab, setTab] = useState('items')
  const [contactPage, setContactPage] = useState(1)
  const [itemPage, setItemPage] = useState(1)
  const [quotePage, setQuotePage] = useState(1)
  const [invoicePage, setInvoicePage] = useState(1)
  const [itemSource, setItemSource] = useState('zoho')
  const [contactSource, setContactSource] = useState('zoho')
  const [invoiceSource, setInvoiceSource] = useState('zoho')

  const [contactFormOpen, setContactFormOpen] = useState(false)
  const [contactForm, setContactForm] = useState(emptyContact)
  const [itemFormOpen, setItemFormOpen] = useState(false)
  const [itemForm, setItemForm] = useState(emptyZohoItem)
  const [shippingSameAsBilling, setShippingSameAsBilling] = useState(true)
  const [contactFormStep, setContactFormStep] = useState(0)
  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false)
  const [invoiceForm, setInvoiceForm] = useState({
    zohoContactId: '',
    reference: '',
    notes: '',
    lineItems: [{ ...emptyInvoiceLine }],
  })

  const { data: zohoStatus } = useGetZohoStatusQuery()
  const { data: contactMeta, isLoading: contactMetaLoading } = useGetZohoContactMetaQuery(undefined, {
    skip: !contactFormOpen,
  })

  const contactsQuery = useGetZohoContactsQuery({
    page: contactPage,
    limit: 15,
    source: contactSource,
  })
  const itemsQuery = useGetZohoItemsQuery({
    page: itemPage,
    limit: 15,
    source: itemSource,
    ...(itemSource === 'local' ? { syncStatus: 'all' } : {}),
  })
  const zohoItemsForInvoice = useGetZohoItemsQuery(
    { page: 1, limit: 200, source: 'zoho' },
    { skip: tab !== 'invoices' && !invoiceFormOpen },
  )
  const quotesQuery = useGetZohoQuotesQuery({ page: quotePage, limit: 15, source: 'zoho' })
  const invoicesQuery = useGetZohoInvoicesQuery({
    page: invoicePage,
    limit: 15,
    source: invoiceSource,
  })
  const zohoCustomersForInvoice = useGetZohoContactsQuery(
    { page: 1, limit: 200, source: 'zoho' },
    { skip: tab !== 'invoices' && !invoiceFormOpen },
  )

  const [createContact, { isLoading: creatingContact }] = useCreateZohoContactMutation()
  const [retryContact] = useRetryZohoContactSyncMutation()
  const [syncItem, { isLoading: syncingItem }] = useSyncZohoItemMutation()
  const [createZohoItem, { isLoading: creatingZohoItem }] = useCreateZohoBooksItemMutation()
  const [retryItem] = useRetryZohoItemSyncMutation()
  const [createInvoice, { isLoading: creatingInvoice }] = useCreateZohoInvoiceMutation()
  const [retryInvoice] = useRetryZohoInvoiceSyncMutation()

  const contacts = contactsQuery.data?.items || []
  const contactPagination = contactsQuery.data?.pagination || { page: 1, pages: 1 }
  const items = itemsQuery.data?.items || []
  const zohoBookItems = zohoItemsForInvoice.data?.items || []
  const itemPagination = itemsQuery.data?.pagination || { page: 1, pages: 1 }
  const quotes = quotesQuery.data?.items || []
  const quotePagination = quotesQuery.data?.pagination || { page: 1, pages: 1 }
  const invoices = invoicesQuery.data?.items || []
  const invoicePagination = invoicesQuery.data?.pagination || { page: 1, pages: 1 }
  const zohoCustomers = zohoCustomersForInvoice.data?.items || []

  useEffect(() => {
    document.title = 'Zoho Books | Admin | Imperial Co'
  }, [])

  useEffect(() => {
    if (!contactFormOpen || !contactMeta?.defaultCurrencyId) return
    setContactForm((p) =>
      p.currencyId ? p : { ...p, currencyId: contactMeta.defaultCurrencyId },
    )
  }, [contactFormOpen, contactMeta?.defaultCurrencyId])

  const openContactForm = () => {
    setContactFormStep(0)
    setContactForm(emptyContact)
    setShippingSameAsBilling(true)
    setContactFormOpen(true)
  }

  const closeContactForm = () => {
    setContactFormOpen(false)
    setShippingSameAsBilling(true)
    setContactFormStep(0)
  }

  const validateContactStep = (stepIndex) => {
    if (stepIndex === 0 && !contactForm.contactName.trim()) {
      syncAlert('Display name is required', false, 'Enter a display name on the Customer step.')
      return false
    }
    return true
  }

  const goContactNext = () => {
    if (!validateContactStep(contactFormStep)) return
    setContactFormStep((s) => Math.min(s + 1, CONTACT_FORM_STEPS.length - 1))
  }

  const goContactBack = () => {
    setContactFormStep((s) => Math.max(s - 1, 0))
  }

  const onCreateContact = async (event) => {
    event.preventDefault()
    if (contactFormStep < CONTACT_FORM_STEPS.length - 1) {
      goContactNext()
      return
    }
    if (!validateContactStep(0)) {
      setContactFormStep(0)
      return
    }
    try {
      const result = await createContact({
        ...contactForm,
        openingBalance:
          contactForm.openingBalance === '' ? 0 : Number(contactForm.openingBalance) || 0,
        shippingAddress: shippingSameAsBilling
          ? { ...contactForm.billingAddress }
          : contactForm.shippingAddress,
        syncToZoho: true,
      }).unwrap()
      await syncAlert(
        result.syncStatus === 'synced' || result.zohoContactId
          ? 'Customer created in Zoho Books'
          : 'Customer saved',
        result.syncStatus !== 'failed',
        result.syncError || '',
      )
      if (contactSource === 'zoho') contactsQuery.refetch()
      setContactFormOpen(false)
      setContactForm(emptyContact)
      setShippingSameAsBilling(true)
      setContactFormStep(0)
    } catch (err) {
      await syncAlert('Could not save contact', false, err?.data?.message || err?.error)
    }
  }

  const onRetryContact = async (id) => {
    try {
      await retryContact(id).unwrap()
      await syncAlert('Contact sync succeeded', true)
    } catch (err) {
      await syncAlert('Contact sync failed', false, err?.data?.message || err?.error)
    }
  }

  const onCreateZohoItem = async (event) => {
    event.preventDefault()
    try {
      await createZohoItem({
        name: itemForm.name,
        sku: itemForm.sku,
        unit: itemForm.unit,
        rate: Number(itemForm.rate) || 0,
        purchaseRate:
          itemForm.purchaseRate === '' ? undefined : Number(itemForm.purchaseRate) || 0,
        itemType: itemForm.itemType,
        description: itemForm.description,
        hsnOrSac: itemForm.hsnOrSac,
        isTaxable: itemForm.isTaxable,
      }).unwrap()
      await syncAlert('Item created in Zoho Books', true)
      setItemFormOpen(false)
      setItemForm(emptyZohoItem)
      itemsQuery.refetch()
    } catch (err) {
      await syncAlert('Could not create item', false, err?.data?.message || err?.error)
    }
  }

  const onSyncItem = async (productId) => {
    try {
      await syncItem({ productId }).unwrap()
      await syncAlert('Item synced to Zoho', true)
    } catch (err) {
      await syncAlert('Item sync failed', false, err?.data?.message || err?.error)
    }
  }

  const onRetryItem = async (id) => {
    try {
      await retryItem(id).unwrap()
      await syncAlert('Item sync succeeded', true)
    } catch (err) {
      await syncAlert('Item sync failed', false, err?.data?.message || err?.error)
    }
  }

  const onCreateInvoice = async (event) => {
    event.preventDefault()
    try {
      const body = {
        ...invoiceForm,
        lineItems: invoiceForm.lineItems.map((line) => ({
          ...line,
          quantity: Number(line.quantity) || 1,
          rate: Number(line.rate) || 0,
        })),
        syncToZoho: true,
      }
      const result = await createInvoice(body).unwrap()
      await syncAlert(
        result.syncStatus === 'synced' ? 'Invoice synced' : 'Invoice saved',
        result.syncStatus !== 'failed',
        '',
      )
      setInvoiceFormOpen(false)
      setInvoiceForm({
        zohoContactId: '',
        reference: '',
        notes: '',
        lineItems: [{ ...emptyInvoiceLine }],
      })
    } catch (err) {
      await syncAlert('Could not create invoice', false, err?.data?.message || err?.error)
    }
  }

  const onRetryInvoice = async (id) => {
    try {
      await retryInvoice(id).unwrap()
      await syncAlert('Invoice sync succeeded', true)
    } catch (err) {
      await syncAlert('Invoice sync failed', false, err?.data?.message || err?.error)
    }
  }

  const tabError = (() => {
    const pick = (q) => {
      const d = q?.error?.data
      if (!d) return q?.error?.error || ''
      return [d.message, d.hint].filter(Boolean).join(' ')
    }
    if (tab === 'contacts') return pick(contactsQuery)
    if (tab === 'items') return pick(itemsQuery)
    if (tab === 'quotes') return pick(quotesQuery)
    if (tab === 'invoices') return pick(invoicesQuery)
    return ''
  })()

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Integrations"
        title="Zoho Books"
        description="View Items, Customers, Quotes, and Invoices from Zoho Books—same data as your Zoho org. Local sync tracks orders and app-created records."
        actions={
          tab === 'contacts' && contactSource === 'zoho' ? (
            <Button type="button" onClick={openContactForm}>
              <Plus className="mr-2 h-4 w-4" />
              New customer
            </Button>
          ) : tab === 'items' && itemSource === 'zoho' ? (
            <Button type="button" onClick={() => setItemFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New item
            </Button>
          ) : tab === 'contacts' && contactSource === 'local' ? (
            <Button type="button" onClick={openContactForm}>
              <Plus className="mr-2 h-4 w-4" />
              New contact
            </Button>
          ) : tab === 'invoices' ? (
            <Button type="button" onClick={() => setInvoiceFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New invoice
            </Button>
          ) : null
        }
      />

      {zohoStatus && !zohoStatus.configured ? (
        <Panel className="border border-amber-200 bg-amber-50 text-sm text-amber-950">
          <p className="font-bold">Zoho Books is not connected on this API server.</p>
          <p className="mt-2">
            Add <code className="rounded bg-white/80 px-1">ZOHO_CLIENT_ID</code>,{' '}
            <code className="rounded bg-white/80 px-1">ZOHO_CLIENT_SECRET</code>,{' '}
            <code className="rounded bg-white/80 px-1">ZOHO_REFRESH_TOKEN</code>, and{' '}
            <code className="rounded bg-white/80 px-1">ZOHO_ORGANIZATION_ID</code> to{' '}
            <code className="rounded bg-white/80 px-1">server/.env</code>, then restart the API (
            <code className="rounded bg-white/80 px-1">npm start</code>). Customers you create in
            the Zoho website will appear here after that.
          </p>
          {zohoStatus.missing?.length ? (
            <p className="mt-2 text-xs">Missing: {zohoStatus.missing.join(', ')}</p>
          ) : null}
        </Panel>
      ) : null}

      {tabError ? (
        <Panel className="border border-red-200 bg-red-50 text-sm text-red-800">{tabError}</Panel>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={[
              'inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition',
              tab === id ? 'bg-brand text-white shadow-md' : 'bg-white text-brand ring-1 ring-brand/15',
            ].join(' ')}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'contacts' ? (
        <Panel>
          <ZohoBooksPanelHeader
            title="Customers"
            description={
              contactSource === 'zoho'
                ? 'Live from Zoho Books → Customers'
                : 'Local records (orders, manual) with sync status'
            }
            source={contactSource}
            onSourceChange={(value) => {
              setContactSource(value)
              setContactPage(1)
            }}
            localOptionLabel="Local sync records"
            onRefresh={() => contactsQuery.refetch()}
            onCreate={
              contactSource === 'zoho' ? openContactForm : undefined
            }
            createLabel="New customer"
          />
          {contactsQuery.isLoading ? (
            <p className="text-sm text-slate-body">Loading customers…</p>
          ) : contacts.length === 0 ? (
            <EmptyState title={ZOHO_EMPTY.contacts.title} description={ZOHO_EMPTY.contacts.description} />
          ) : contactSource === 'zoho' ? (
            <ul className="divide-y divide-brand/8">
              {contacts.map((c) => (
                <li
                  key={c.zohoContactId}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">{c.contactName}</p>
                    <p className="text-sm text-slate-body">
                      {[c.companyName, c.email, c.phone].filter(Boolean).join(' · ')}
                    </p>
                    <p className="mt-1 text-xs text-slate-soft">Zoho ID {c.zohoContactId}</p>
                  </div>
                  {c.status ? (
                    <StatusPill value={c.status === 'active' ? 'active' : 'inactive'} size="sm" />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-brand/8">
              {contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">{contact.contactName}</p>
                    <p className="text-sm text-slate-body">
                      {[contact.companyName, contact.email].filter(Boolean).join(' · ')}
                    </p>
                    {contact.zohoContactId ? (
                      <p className="mt-1 text-xs text-slate-soft">Zoho ID {contact.zohoContactId}</p>
                    ) : null}
                    {contact.syncError ? (
                      <p className="mt-1 text-xs text-red-600">{contact.syncError}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill value={contact.syncStatus} size="sm" />
                    {contact.syncStatus === 'failed' ? (
                      <Button type="button" variant="outline" size="sm" onClick={() => onRetryContact(contact.id)}>
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        Retry
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={contactPagination.page}
            pages={contactPagination.pages}
            onChange={setContactPage}
          />
        </Panel>
      ) : null}

      {tab === 'items' ? (
        <Panel>
          <ZohoBooksPanelHeader
            title="Items"
            description={
              itemSource === 'zoho'
                ? 'Live from Zoho Books → Items'
                : 'Push Imperial catalog products into Zoho'
            }
            source={itemSource}
            onSourceChange={(value) => {
              setItemSource(value)
              setItemPage(1)
            }}
            localOptionLabel="Push local catalog"
            onRefresh={() => itemsQuery.refetch()}
            onCreate={itemSource === 'zoho' ? () => setItemFormOpen(true) : undefined}
            createLabel="New item"
          />
          {itemsQuery.isLoading ? (
            <p className="text-sm text-slate-body">Loading items…</p>
          ) : items.length === 0 ? (
            <EmptyState
              title={itemSource === 'zoho' ? ZOHO_EMPTY.items.title : 'No catalog products'}
              description={
                itemSource === 'zoho'
                  ? ZOHO_EMPTY.items.description
                  : 'Add products under Admin → Products, then sync them here.'
              }
            />
          ) : itemSource === 'zoho' ? (
            <ul className="divide-y divide-brand/8">
              {items.map((item) => (
                <li
                  key={item.zohoItemId}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">{item.name}</p>
                    <p className="text-sm text-slate-body">
                      {item.sku ? `SKU ${item.sku} · ` : ''}
                      Rate {item.rate}
                      {item.itemType ? ` · ${item.itemType}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-soft">Zoho ID {item.zohoItemId}</p>
                  </div>
                  {item.status ? <StatusPill value={item.status === 'active' ? 'active' : 'inactive'} size="sm" /> : null}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-brand/8">
              {items.map((product) => {
                const syncStatus = product.zohoSyncStatus || 'unsynced'
                return (
                  <li
                    key={product.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-bold text-brand">{product.itemName}</p>
                      <p className="text-sm text-slate-body">
                        SKU {product.itemId}
                        {product.zohoItemId ? ` · Zoho ${product.zohoItemId}` : ''}
                      </p>
                      {product.zohoSyncError ? (
                        <p className="mt-1 text-xs text-red-600">{product.zohoSyncError}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill value={syncStatus === 'unsynced' ? 'pending' : syncStatus} size="sm" />
                      {!product.zohoItemId || syncStatus === 'failed' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={syncingItem}
                          onClick={() =>
                            product.zohoItemId ? onRetryItem(product.id) : onSyncItem(product.id)
                          }
                        >
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                          {product.zohoItemId ? 'Retry' : 'Sync'}
                        </Button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <Pagination page={itemPagination.page} pages={itemPagination.pages} onChange={setItemPage} />
        </Panel>
      ) : null}

      {tab === 'quotes' ? (
        <Panel>
          <ZohoBooksPanelHeader
            title="Quotes"
            description="Customer quotes from Zoho Books → Quotes (Estimates). Requires OAuth scope ZohoBooks.estimates.READ."
            showSourceToggle={false}
            onRefresh={() => quotesQuery.refetch()}
          />
          {quotesQuery.isLoading ? (
            <p className="text-sm text-slate-body">Loading quotes…</p>
          ) : quotes.length === 0 ? (
            <EmptyState title={ZOHO_EMPTY.quotes.title} description={ZOHO_EMPTY.quotes.description} />
          ) : (
            <ul className="divide-y divide-brand/8">
              {quotes.map((quote) => (
                <li
                  key={quote.zohoEstimateId}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">
                      {quote.number || `Quote ${quote.zohoEstimateId}`}
                    </p>
                    <p className="text-sm text-slate-body">
                      {quote.customerName || 'Customer'}
                      {quote.date ? ` · ${quote.date}` : ''}
                      {quote.total != null ? ` · Total ${quote.total}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-soft">Zoho ID {quote.zohoEstimateId}</p>
                  </div>
                  {quote.status ? <StatusPill value={quote.status} size="sm" /> : null}
                </li>
              ))}
            </ul>
          )}
          <Pagination page={quotePagination.page} pages={quotePagination.pages} onChange={setQuotePage} />
        </Panel>
      ) : null}

      {tab === 'invoices' ? (
        <Panel>
          <ZohoBooksPanelHeader
            title="Invoices"
            description={
              invoiceSource === 'zoho'
                ? 'Live from Zoho Books → Invoices'
                : 'Invoices created in this app with sync status'
            }
            source={invoiceSource}
            onSourceChange={(value) => {
              setInvoiceSource(value)
              setInvoicePage(1)
            }}
            localOptionLabel="Created in app"
            onRefresh={() => invoicesQuery.refetch()}
          />
          {invoicesQuery.isLoading ? (
            <p className="text-sm text-slate-body">Loading invoices…</p>
          ) : invoices.length === 0 ? (
            <EmptyState title={ZOHO_EMPTY.invoices.title} description={ZOHO_EMPTY.invoices.description} />
          ) : invoiceSource === 'zoho' ? (
            <ul className="divide-y divide-brand/8">
              {invoices.map((inv) => (
                <li
                  key={inv.zohoInvoiceId}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">{inv.number || `Invoice ${inv.zohoInvoiceId}`}</p>
                    <p className="text-sm text-slate-body">
                      {inv.customerName || 'Customer'}
                      {inv.date ? ` · ${inv.date}` : ''}
                      {inv.total != null ? ` · Total ${inv.total}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-soft">Zoho ID {inv.zohoInvoiceId}</p>
                  </div>
                  {inv.status ? <StatusPill value={inv.status} size="sm" /> : null}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-brand/8">
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-brand">
                      {invoice.reference || `Invoice ${invoice.id.slice(-6)}`}
                    </p>
                    <p className="text-sm text-slate-body">
                      {invoice.lineItems?.length || 0} line(s)
                      {invoice.zohoInvoiceId ? ` · Zoho ${invoice.zohoInvoiceId}` : ''}
                    </p>
                    {invoice.syncError ? (
                      <p className="mt-1 text-xs text-red-600">{invoice.syncError}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill value={invoice.syncStatus} size="sm" />
                    {invoice.syncStatus === 'failed' ? (
                      <Button type="button" variant="outline" size="sm" onClick={() => onRetryInvoice(invoice.id)}>
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        Retry
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={invoicePagination.page}
            pages={invoicePagination.pages}
            onChange={setInvoicePage}
          />
        </Panel>
      ) : null}

      {contactFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center">
          <form
            onSubmit={onCreateContact}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-[28px] bg-white shadow-2xl"
          >
            <div className="shrink-0 border-b border-brand/10 px-5 pb-4 pt-5 sm:px-7 sm:pt-7">
              <h3 className="text-xl font-extrabold text-brand">New customer</h3>
              <p className="mt-1 text-sm text-slate-body">
                Step {contactFormStep + 1} of {CONTACT_FORM_STEPS.length} —{' '}
                {CONTACT_FORM_STEPS[contactFormStep].label}
              </p>
              <ContactFormStepper
                steps={CONTACT_FORM_STEPS}
                currentStep={contactFormStep}
                onStepClick={(index) => {
                  if (index < contactFormStep) setContactFormStep(index)
                }}
              />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7">
            {contactMeta?.warnings?.length && contactFormStep === 1 ? (
              <p className="mb-4 text-xs text-amber-800">
                Some Zoho lists could not be loaded ({contactMeta.warnings.join('; ')}). Add scopes{' '}
                <code className="text-[11px]">ZohoBooks.settings.READ</code> and{' '}
                <code className="text-[11px]">ZohoBooks.accountants.READ</code> on your refresh token
                if dropdowns are empty.
              </p>
            ) : null}
            <div className="grid gap-4">
              {contactFormStep === 0 ? (
                <>
              <fieldset className="flex flex-wrap gap-4">
                <legend className={labelClass}>Customer type</legend>
                {[
                  { value: 'business', label: 'Business' },
                  { value: 'individual', label: 'Individual' },
                ].map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                    <input
                      type="radio"
                      name="customerSubType"
                      checked={contactForm.customerSubType === opt.value}
                      onChange={() => setContactForm((p) => ({ ...p, customerSubType: opt.value }))}
                    />
                    {opt.label}
                  </label>
                ))}
              </fieldset>

              <ZohoFormSection title="Primary contact">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label>
                    <span className={labelClass}>Salutation</span>
                    <select
                      className={fieldClass}
                      value={contactForm.primaryContact.salutation}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          primaryContact: { ...p.primaryContact, salutation: e.target.value },
                        }))
                      }
                    >
                      {SALUTATIONS.map((s) => (
                        <option key={s || 'none'} value={s}>
                          {s || '—'}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>First name</span>
                    <input
                      className={fieldClass}
                      value={contactForm.primaryContact.firstName}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          primaryContact: { ...p.primaryContact, firstName: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Last name</span>
                    <input
                      className={fieldClass}
                      value={contactForm.primaryContact.lastName}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          primaryContact: { ...p.primaryContact, lastName: e.target.value },
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>Designation</span>
                    <input
                      className={fieldClass}
                      value={contactForm.primaryContact.designation}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          primaryContact: { ...p.primaryContact, designation: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Department</span>
                    <input
                      className={fieldClass}
                      value={contactForm.primaryContact.department}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          primaryContact: { ...p.primaryContact, department: e.target.value },
                        }))
                      }
                    />
                  </label>
                </div>
              </ZohoFormSection>

              <ZohoFormSection title="Customer details">
                <label>
                  <span className={labelClass}>Display name (required)</span>
                  <input
                    className={fieldClass}
                    value={contactForm.contactName}
                    onChange={(e) => setContactForm((p) => ({ ...p, contactName: e.target.value }))}
                    aria-required
                  />
                </label>
                <label>
                  <span className={labelClass}>Company name</span>
                  <input
                    className={fieldClass}
                    value={contactForm.companyName}
                    onChange={(e) => setContactForm((p) => ({ ...p, companyName: e.target.value }))}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>Email</span>
                    <input
                      type="email"
                      className={fieldClass}
                      value={contactForm.email}
                      onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Customer language</span>
                    <select
                      className={fieldClass}
                      value={contactForm.languageCode}
                      onChange={(e) => setContactForm((p) => ({ ...p, languageCode: e.target.value }))}
                    >
                      {CUSTOMER_LANGUAGES.map((lang) => (
                        <option key={lang.value} value={lang.value}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>Work phone</span>
                    <input
                      className={fieldClass}
                      value={contactForm.phone}
                      onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+92 …"
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Mobile</span>
                    <input
                      className={fieldClass}
                      value={contactForm.mobile}
                      onChange={(e) => setContactForm((p) => ({ ...p, mobile: e.target.value }))}
                      placeholder="+92 …"
                    />
                  </label>
                </div>
                <label>
                  <span className={labelClass}>Website</span>
                  <input
                    type="url"
                    className={fieldClass}
                    value={contactForm.website}
                    onChange={(e) => setContactForm((p) => ({ ...p, website: e.target.value }))}
                    placeholder="https://"
                  />
                </label>
              </ZohoFormSection>
                </>
              ) : null}

              {contactFormStep === 1 ? (
                <ZohoFormSection title="Other details">
                  <label>
                    <span className={labelClass}>Tax rate</span>
                    <select
                      className={fieldClass}
                      value={contactForm.taxId}
                      onChange={(e) => setContactForm((p) => ({ ...p, taxId: e.target.value }))}
                      disabled={contactMetaLoading}
                    >
                      <option value="">Select a tax</option>
                      {(contactMeta?.taxes || []).map((tax) => (
                        <option key={tax.id} value={tax.id}>
                          {tax.name}
                          {tax.percentage != null ? ` (${tax.percentage}%)` : ''}
                        </option>
                      ))}
                    </select>
                    <span className="mt-1 block text-xs text-slate-soft">
                      To use more than one tax, create a tax group in Zoho Settings.
                    </span>
                  </label>
                  <label>
                    <span className={labelClass}>Company ID</span>
                    <input
                      className={fieldClass}
                      value={contactForm.companyId}
                      onChange={(e) => setContactForm((p) => ({ ...p, companyId: e.target.value }))}
                      placeholder="Internal / registration ID"
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Currency</span>
                    <select
                      className={fieldClass}
                      value={contactForm.currencyId}
                      onChange={(e) => setContactForm((p) => ({ ...p, currencyId: e.target.value }))}
                      disabled={contactMetaLoading}
                    >
                      <option value="">Organization default</option>
                      {(contactMeta?.currencies || []).map((cur) => (
                        <option key={cur.id} value={cur.id}>
                          {cur.code} — {cur.name}
                          {cur.isBase ? ' (base)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Accounts receivable</span>
                    <select
                      className={fieldClass}
                      value={contactForm.accountsReceivableId}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, accountsReceivableId: e.target.value }))
                      }
                      disabled={contactMetaLoading}
                    >
                      <option value="">Select an account</option>
                      {(contactMeta?.receivableAccounts || []).map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name}
                          {acc.code ? ` (${acc.code})` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Opening balance</span>
                    <div className="flex overflow-hidden rounded-xl border border-brand/10 bg-white">
                      <span className="flex items-center bg-brand-muted/50 px-3 text-sm font-semibold text-brand">
                        {(contactMeta?.currencies || []).find((c) => c.id === contactForm.currencyId)
                          ?.code || 'PKR'}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="h-11 min-w-0 flex-1 border-0 px-3 text-sm outline-none"
                        value={contactForm.openingBalance}
                        onChange={(e) =>
                          setContactForm((p) => ({ ...p, openingBalance: e.target.value }))
                        }
                      />
                    </div>
                  </label>
                  <label>
                    <span className={labelClass}>Payment terms</span>
                    <select
                      className={fieldClass}
                      value={contactForm.paymentTermPresetId}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, paymentTermPresetId: e.target.value }))
                      }
                    >
                      {(contactMeta?.paymentTerms || [{ id: 'due_on_receipt', paymentTermsLabel: 'Due on Receipt' }]).map(
                        (term) => (
                          <option key={term.id} value={term.id}>
                            {term.paymentTermsLabel}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label className="flex items-start gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={contactForm.isPortalEnabled}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, isPortalEnabled: e.target.checked }))
                      }
                    />
                    <span>
                      <span className="font-semibold">Enable portal</span>
                      <span className="mt-0.5 block text-xs text-slate-soft">
                        Allow portal access for this customer (primary contact person).
                      </span>
                    </span>
                  </label>
                  <p className="text-xs text-slate-soft">
                    Documents: upload files in Zoho Books on the customer record after save.
                  </p>
                </ZohoFormSection>
              ) : null}

              {contactFormStep === 2 ? (
                <>
              <ZohoFormSection title="Billing address">
                {['attention', 'address', 'street2', 'city', 'state', 'zip', 'country'].map((key) => (
                  <label key={key}>
                    <span className={labelClass}>
                      {key === 'street2'
                        ? 'Street 2'
                        : key.charAt(0).toUpperCase() + key.slice(1)}
                    </span>
                    <input
                      className={fieldClass}
                      value={contactForm.billingAddress[key]}
                      onChange={(e) =>
                        setContactForm((p) => ({
                          ...p,
                          billingAddress: { ...p.billingAddress, [key]: e.target.value },
                        }))
                      }
                    />
                  </label>
                ))}
              </ZohoFormSection>

              <ZohoFormSection title="Shipping address">
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={shippingSameAsBilling}
                    onChange={(e) => setShippingSameAsBilling(e.target.checked)}
                  />
                  Same as billing address
                </label>
                {!shippingSameAsBilling
                  ? ['attention', 'address', 'street2', 'city', 'state', 'zip', 'country'].map(
                      (key) => (
                        <label key={key}>
                          <span className={labelClass}>
                            {key === 'street2'
                              ? 'Street 2'
                              : key.charAt(0).toUpperCase() + key.slice(1)}
                          </span>
                          <input
                            className={fieldClass}
                            value={contactForm.shippingAddress[key]}
                            onChange={(e) =>
                              setContactForm((p) => ({
                                ...p,
                                shippingAddress: { ...p.shippingAddress, [key]: e.target.value },
                              }))
                            }
                          />
                        </label>
                      ),
                    )
                  : null}
              </ZohoFormSection>
                </>
              ) : null}
            </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-brand/10 px-5 py-4 sm:px-7">
              <Button type="button" variant="outline" onClick={closeContactForm}>
                Cancel
              </Button>
              <div className="flex flex-wrap gap-2">
                {contactFormStep > 0 ? (
                  <Button type="button" variant="outline" onClick={goContactBack}>
                    Back
                  </Button>
                ) : null}
                {contactFormStep < CONTACT_FORM_STEPS.length - 1 ? (
                  <Button type="button" onClick={goContactNext}>
                    Next
                  </Button>
                ) : (
                  <Button type="submit" disabled={creatingContact}>
                    {creatingContact ? 'Saving…' : 'Save to Zoho'}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </div>
      ) : null}

      {itemFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center">
          <form
            onSubmit={onCreateZohoItem}
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-7"
          >
            <h3 className="text-xl font-extrabold text-brand">New item</h3>
            <p className="mt-1 text-sm text-slate-body">Same core fields as Zoho Books → Items → New item.</p>
            <div className="mt-5 grid gap-4">
              <ZohoFormSection title="Item details">
                <label>
                  <span className={labelClass}>Item name (required)</span>
                  <input
                    required
                    className={fieldClass}
                    value={itemForm.name}
                    onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>SKU</span>
                    <input
                      className={fieldClass}
                      value={itemForm.sku}
                      onChange={(e) => setItemForm((p) => ({ ...p, sku: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Unit</span>
                    <input
                      className={fieldClass}
                      value={itemForm.unit}
                      onChange={(e) => setItemForm((p) => ({ ...p, unit: e.target.value }))}
                      placeholder="e.g. pcs, kg, box"
                    />
                  </label>
                </div>
                <label>
                  <span className={labelClass}>Type</span>
                  <select
                    className={fieldClass}
                    value={itemForm.itemType}
                    onChange={(e) => setItemForm((p) => ({ ...p, itemType: e.target.value }))}
                  >
                    <option value="inventory">Goods (inventory)</option>
                    <option value="service">Service</option>
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Description</span>
                  <textarea
                    className={`${fieldClass} min-h-[80px] py-2`}
                    value={itemForm.description}
                    onChange={(e) => setItemForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </label>
              </ZohoFormSection>

              <ZohoFormSection title="Pricing & tax">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>Selling rate</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className={fieldClass}
                      value={itemForm.rate}
                      onChange={(e) => setItemForm((p) => ({ ...p, rate: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Purchase rate</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className={fieldClass}
                      value={itemForm.purchaseRate}
                      onChange={(e) => setItemForm((p) => ({ ...p, purchaseRate: e.target.value }))}
                    />
                  </label>
                </div>
                <label>
                  <span className={labelClass}>HSN / SAC</span>
                  <input
                    className={fieldClass}
                    value={itemForm.hsnOrSac}
                    onChange={(e) => setItemForm((p) => ({ ...p, hsnOrSac: e.target.value }))}
                    placeholder="If your org uses tax codes"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={itemForm.isTaxable}
                    onChange={(e) => setItemForm((p) => ({ ...p, isTaxable: e.target.checked }))}
                  />
                  This item is taxable
                </label>
              </ZohoFormSection>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setItemFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingZohoItem}>
                {creatingZohoItem ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {invoiceFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center">
          <form
            onSubmit={onCreateInvoice}
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-7"
          >
            <h3 className="text-xl font-extrabold text-brand">New invoice</h3>
            <div className="mt-5 grid gap-4">
              <label>
                <span className={labelClass}>Contact</span>
                <select
                  required
                  className={fieldClass}
                  value={invoiceForm.zohoContactId}
                  onChange={(e) =>
                    setInvoiceForm((p) => ({ ...p, zohoContactId: e.target.value }))
                  }
                >
                  <option value="">Select Zoho customer</option>
                  {zohoCustomers.map((c) => (
                    <option key={c.zohoContactId} value={c.zohoContactId}>
                      {c.contactName}
                      {c.companyName ? ` (${c.companyName})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Reference</span>
                <input
                  className={fieldClass}
                  value={invoiceForm.reference}
                  onChange={(e) => setInvoiceForm((p) => ({ ...p, reference: e.target.value }))}
                />
              </label>
              {invoiceForm.lineItems.map((line, index) => (
                <div key={index} className="rounded-2xl bg-brand-muted/50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-soft">Line {index + 1}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label className="sm:col-span-2">
                      <span className={labelClass}>Zoho item</span>
                      <select
                        required
                        className={fieldClass}
                        value={line.zohoItemId}
                        onChange={(e) => {
                          const zohoItemId = e.target.value
                          const item = zohoBookItems.find((p) => p.zohoItemId === zohoItemId)
                          setInvoiceForm((prev) => {
                            const next = [...prev.lineItems]
                            next[index] = {
                              ...next[index],
                              zohoItemId,
                              name: item?.name || next[index].name,
                              rate: item?.rate ?? next[index].rate,
                            }
                            return { ...prev, lineItems: next }
                          })
                        }}
                      >
                        <option value="">Select Zoho item</option>
                        {zohoBookItems.map((item) => (
                          <option key={item.zohoItemId} value={item.zohoItemId}>
                            {item.name}
                            {item.sku ? ` (${item.sku})` : ''} — rate {item.rate}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className={labelClass}>Qty</span>
                      <input
                        type="number"
                        min="0.0001"
                        step="any"
                        required
                        className={fieldClass}
                        value={line.quantity}
                        onChange={(e) => {
                          const value = e.target.value
                          setInvoiceForm((prev) => {
                            const next = [...prev.lineItems]
                            next[index] = { ...next[index], quantity: value }
                            return { ...prev, lineItems: next }
                          })
                        }}
                      />
                    </label>
                    <label>
                      <span className={labelClass}>Rate</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        className={fieldClass}
                        value={line.rate}
                        onChange={(e) => {
                          const value = e.target.value
                          setInvoiceForm((prev) => {
                            const next = [...prev.lineItems]
                            next[index] = { ...next[index], rate: value }
                            return { ...prev, lineItems: next }
                          })
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setInvoiceFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingInvoice}>
                {creatingInvoice ? 'Creating…' : 'Create & sync'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}