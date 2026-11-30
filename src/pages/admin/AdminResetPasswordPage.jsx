import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { Eye, EyeOff } from 'lucide-react'
import { resetPassword } from '@/api/auth'
import { authSucceeded } from '@/features/admin/authSlice'
import AdminAuthLayout from '@/components/admin/AdminAuthLayout'
import Button from '@/components/ui/Button'
import { fieldClass, labelClass } from '@/components/admin/adminUi'

export default function AdminResetPasswordPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [form, setForm] = useState({ password: '', confirm: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  if (!token) {
    return <Navigate to="/admin/forgot-password" replace />
  }

  const onChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match')
      return
    }

    setStatus('loading')
    try {
      const data = await resetPassword(token, form.password)
      dispatch(authSucceeded(data))
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to reset password')
      setStatus('error')
    }
  }

  return (
    <AdminAuthLayout
      eyebrow="Account recovery"
      title="Choose a new password"
      footer={
        <p className="mt-5 text-center text-sm text-slate-soft">
          <Link to="/admin/login" className="font-semibold text-brand hover:underline">
            ← Back to sign in
          </Link>
        </p>
      }
    >
      <p className="mt-2 text-sm text-slate-soft">
        Set a new password for your admin account. You will be signed in after saving.
      </p>

      <form onSubmit={onSubmit} className="mt-7">
        <label className="block">
          <span className={labelClass}>New password</span>
          <div className="relative">
            <input
              required
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={onChange}
              className={`${fieldClass} pr-11`}
              autoComplete="new-password"
              minLength={6}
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
          <span className={labelClass}>Confirm password</span>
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

        <Button
          type="submit"
          size="lg"
          className="mt-6 w-full"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Saving…' : 'Update password'}
        </Button>
      </form>
    </AdminAuthLayout>
  )
}
