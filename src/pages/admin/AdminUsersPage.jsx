import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import { Plus, Pencil, Trash2, Users, KeyRound } from 'lucide-react'
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} from '@/features/admin/adminApi'
import Button from '@/components/ui/Button'
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  fieldClass,
  labelClass,
} from '@/components/admin/adminUi'

const EMPTY = {
  name: '',
  email: '',
  password: '',
  role: 'admin',
  isActive: true,
  permissions: {
    products: false,
    orders: false,
    knowledgeHub: false,
    zohoBooks: false,
  },
}

const EMPTY_PASSWORD = {
  password: '',
  confirmPassword: '',
}

export default function AdminUsersPage() {
  const { data, error, isLoading, isFetching, isSuccess } = useGetUsersQuery()
  const [createUser] = useCreateUserMutation()
  const [updateUser] = useUpdateUserMutation()
  const [deleteUser] = useDeleteUserMutation()

  const users = data || []
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [passwordUser, setPasswordUser] = useState(null)
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    document.title = 'Users | Admin | Imperial Co'
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY)
    setEditorOpen(true)
  }

  const openEdit = (user) => {
    setEditingId(user.id)
    setForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role || 'admin',
      isActive: user.isActive !== false,
      permissions: {
        products: Boolean(user.permissions?.products),
        orders: Boolean(user.permissions?.orders),
        knowledgeHub: Boolean(user.permissions?.knowledgeHub),
        zohoBooks: Boolean(user.permissions?.zohoBooks),
      },
    })
    setEditorOpen(true)
  }

  const onChange = (event) => {
    const { name, value, type, checked } = event.target
    if (name.startsWith('perm.')) {
      const key = name.replace('perm.', '')
      setForm((prev) => ({
        ...prev,
        permissions: { ...prev.permissions, [key]: checked },
      }))
      return
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const onSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        role: form.role,
        isActive: form.isActive,
        permissions: form.permissions,
      }
      if (form.password) payload.password = form.password
      if (!editingId) {
        if (!form.password) throw new Error('Password is required for new users')
        payload.password = form.password
        await createUser(payload).unwrap()
      } else {
        await updateUser({ id: editingId, ...payload }).unwrap()
      }
      setEditorOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingId ? 'User updated' : 'User created',
        confirmButtonColor: '#282a74',
        timer: 1400,
        showConfirmButton: false,
      })
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Save failed',
        text: err.data?.message || err.message || 'Save failed',
        confirmButtonColor: '#282a74',
      })
    } finally {
      setSaving(false)
    }
  }

  const openChangePassword = (user) => {
    setPasswordUser(user)
    setPasswordForm(EMPTY_PASSWORD)
  }

  const closeChangePassword = () => {
    setPasswordUser(null)
    setPasswordForm(EMPTY_PASSWORD)
  }

  const onChangePassword = async (event) => {
    event.preventDefault()
    if (!passwordUser) return

    const password = passwordForm.password.trim()
    const confirmPassword = passwordForm.confirmPassword.trim()
    if (password.length < 6) {
      await Swal.fire({
        icon: 'error',
        title: 'Invalid password',
        text: 'Password must be at least 6 characters.',
        confirmButtonColor: '#282a74',
      })
      return
    }
    if (password !== confirmPassword) {
      await Swal.fire({
        icon: 'error',
        title: 'Passwords do not match',
        text: 'Enter the same password in both fields.',
        confirmButtonColor: '#282a74',
      })
      return
    }

    setSavingPassword(true)
    try {
      await updateUser({ id: passwordUser.id, password }).unwrap()
      closeChangePassword()
      await Swal.fire({
        icon: 'success',
        title: 'Password updated',
        text: `Password changed for ${passwordUser.name}.`,
        confirmButtonColor: '#282a74',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Password update failed',
        text: err.data?.message || err.message || 'Could not change password',
        confirmButtonColor: '#282a74',
      })
    } finally {
      setSavingPassword(false)
    }
  }

  const onDelete = async (user) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete user?',
      text: `Delete ${user.name} (${user.email})?`,
      showCancelButton: true,
      confirmButtonColor: '#282a74',
      confirmButtonText: 'Delete',
    })
    if (!result.isConfirmed) return
    try {
      await deleteUser(user.id).unwrap()
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Delete failed',
        text: err.data?.message || err.message || 'Delete failed',
        confirmButtonColor: '#282a74',
      })
    }
  }

  const showLoading = isLoading && !isSuccess && !data
  const errorMessage = error?.data?.message || error?.error || ''

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Access control"
        title="Users"
        description="Create team members and grant Products, Orders, or Knowledge Hub access."
        actions={
          <div className="flex items-center gap-3">
            {isFetching && data ? (
              <span className="text-xs font-semibold text-slate-soft">Refreshing…</span>
            ) : null}
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add user
            </Button>
          </div>
        }
      />

      {errorMessage ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      ) : null}

      {showLoading ? (
        <Panel>
          <p className="py-10 text-center text-sm text-slate-body">Loading users…</p>
        </Panel>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users yet"
          description="Add your first team member."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add user
            </Button>
          }
        />
      ) : (
        <Panel padded={false} className="overflow-hidden">
          <ul className="divide-y divide-brand/8">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-brand">{user.name}</p>
                    <StatusPill value={user.role} size="sm" />
                    {!user.isActive ? <StatusPill value="inactive" size="sm" /> : null}
                  </div>
                  <p className="mt-1 text-xs text-slate-soft">{user.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {user.permissions?.products ? (
                      <span className="rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-bold text-brand">
                        Products
                      </span>
                    ) : null}
                    {user.permissions?.orders ? (
                      <span className="rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-bold text-brand">
                        Orders
                      </span>
                    ) : null}
                    {user.permissions?.knowledgeHub ? (
                      <span className="rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-bold text-brand">
                        Knowledge Hub
                      </span>
                    ) : null}
                    {user.permissions?.zohoBooks ? (
                      <span className="rounded-full bg-brand-muted px-2.5 py-1 text-[11px] font-bold text-brand">
                        Zoho Books
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-muted text-brand"
                    onClick={() => openEdit(user)}
                    aria-label="Edit user"
                    title="Edit user"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-muted text-brand"
                    onClick={() => openChangePassword(user)}
                    aria-label="Change password"
                    title="Change password"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600"
                    onClick={() => onDelete(user)}
                    aria-label="Delete user"
                    title="Delete user"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {passwordUser ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center">
          <form
            onSubmit={onChangePassword}
            className="w-full max-w-md rounded-[28px] bg-white p-5 shadow-2xl sm:p-7"
          >
            <h3 className="text-xl font-extrabold text-brand">Change password</h3>
            <p className="mt-2 text-sm text-slate-body">
              Set a new password for{' '}
              <strong className="text-brand">{passwordUser.name}</strong> (
              {passwordUser.email}).
            </p>
            <div className="mt-5 grid gap-4">
              <label>
                <span className={labelClass}>New password</span>
                <input
                  required
                  type="password"
                  name="password"
                  minLength={6}
                  autoComplete="new-password"
                  value={passwordForm.password}
                  onChange={(event) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>Confirm password</span>
                <input
                  required
                  type="password"
                  name="confirmPassword"
                  minLength={6}
                  autoComplete="new-password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirmPassword: event.target.value,
                    }))
                  }
                  className={fieldClass}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeChangePassword}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? 'Updating…' : 'Update password'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {editorOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center">
          <form
            onSubmit={onSave}
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-7"
          >
            <h3 className="text-xl font-extrabold text-brand">
              {editingId ? 'Edit user' : 'Add user'}
            </h3>
            <div className="mt-5 grid gap-4">
              <label>
                <span className={labelClass}>Name</span>
                <input
                  required
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>Email</span>
                <input
                  required
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  className={fieldClass}
                />
              </label>
              <label>
                <span className={labelClass}>
                  {editingId
                    ? 'Password (optional — leave blank to keep current)'
                    : 'Password'}
                </span>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={onChange}
                  className={fieldClass}
                  required={!editingId}
                  minLength={editingId ? undefined : 6}
                  autoComplete="new-password"
                  placeholder={editingId ? 'Enter a new password to change it' : ''}
                />
              </label>
              <label>
                <span className={labelClass}>Role</span>
                <select
                  name="role"
                  value={form.role}
                  onChange={onChange}
                  className={fieldClass}
                >
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super admin</option>
                </select>
              </label>

              {form.role !== 'superadmin' ? (
                <div>
                  <p className={labelClass}>Permissions</p>
                  <div className="mt-2 space-y-2 rounded-2xl bg-brand-muted/60 p-4">
                    {[
                      ['products', 'Products'],
                      ['orders', 'Orders'],
                      ['knowledgeHub', 'Knowledge Hub'],
                      ['zohoBooks', 'Zoho Books'],
                    ].map(([key, label]) => (
                      <label key={key} className="flex items-center gap-3 text-sm font-semibold text-brand">
                        <input
                          type="checkbox"
                          name={`perm.${key}`}
                          checked={Boolean(form.permissions[key])}
                          onChange={onChange}
                          className="h-4 w-4 accent-brand"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-brand-muted px-4 py-3 text-sm text-slate-body">
                  Super admins automatically have full access.
                </p>
              )}

              <label className="flex items-center gap-3 text-sm font-semibold text-brand">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={onChange}
                  className="h-4 w-4 accent-brand"
                />
                Active account
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save user'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
