import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Eye, EyeOff } from 'lucide-react'
import { changePassword } from '@/api/auth'
import { authSucceeded } from '@/features/admin/authSlice'
import Button from '@/components/ui/Button'
import { fieldClass, labelClass } from '@/components/admin/adminUi'

export default function AdminChangePasswordPage() {
  const dispatch = useDispatch()
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirm: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const onChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters')
      return
    }
    if (form.newPassword !== form.confirm) {
      setError('New passwords do not match')
      return
    }
    if (form.currentPassword === form.newPassword) {
      setError('New password must be different from the current password')
      return
    }

    setStatus('loading')
    try {
      const data = await changePassword(form.currentPassword, form.newPassword)
      dispatch(authSucceeded(data))
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
      setMessage('Password changed successfully.')
      setStatus('idle')
    } catch (err) {
      setError(err.message || 'Unable to change password')
      setStatus('error')
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-soft">
        Account
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-brand sm:text-3xl">
        Change password
      </h1>
      <p className="mt-2 text-sm text-slate-soft">
        Works for super admin and all other admin users. You will stay signed in after
        updating.
      </p>

      <form
        onSubmit={onSubmit}
        className="mt-7 rounded-[24px] border border-brand/8 bg-white p-5 shadow-sm shadow-brand/5 sm:p-7"
      >
        <label className="block">
          <span className={labelClass}>Current password</span>
          <div className="relative">
            <input
              required
              type={showPassword ? 'text' : 'password'}
              name="currentPassword"
              value={form.currentPassword}
              onChange={onChange}
              className={`${fieldClass} pr-11`}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-soft transition hover:bg-brand-muted hover:text-brand"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </label>

        <label className="mt-4 block">
          <span className={labelClass}>New password</span>
          <input
            required
            type={showPassword ? 'text' : 'password'}
            name="newPassword"
            value={form.newPassword}
            onChange={onChange}
            className={fieldClass}
            autoComplete="new-password"
            minLength={6}
          />
        </label>

        <label className="mt-4 block">
          <span className={labelClass}>Confirm new password</span>
          <input
            required
            type={showPassword ? 'text' : 'password'}
            name="confirm"
            value={form.confirm}
            onChange={onChange}
            className={fieldClass}
            autoComplete="new-password"
            minLength={6}
          />
        </label>

        {error ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {message ? (
          <p className="mt-4 rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-6 w-full sm:w-auto"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Saving…' : 'Update password'}
        </Button>
      </form>
    </div>
  )
}