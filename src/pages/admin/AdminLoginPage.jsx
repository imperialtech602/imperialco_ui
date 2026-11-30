import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { loginAdmin } from '@/api/auth'
import {
  authFailed,
  authStarted,
  authSucceeded,
} from '@/features/admin/authSlice'
import AdminAuthLayout from '@/components/admin/AdminAuthLayout'
import Button from '@/components/ui/Button'
import { fieldClass, labelClass } from '@/components/admin/adminUi'

export default function AdminLoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { token, status, error } = useSelector((state) => state.adminAuth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)

  if (token) {
    return <Navigate to={location.state?.from?.pathname || '/admin'} replace />
  }

  const onChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    dispatch(authStarted())
    try {
      const data = await loginAdmin(form.email, form.password)
      dispatch(authSucceeded(data))
      navigate('/admin', { replace: true })
    } catch (err) {
      dispatch(authFailed(err.message || 'Login failed'))
    }
  }

  return (
    <AdminAuthLayout eyebrow="Sign in" title="Welcome back">
      <form onSubmit={onSubmit} className="mt-7">
        <label className="block">
          <span className={labelClass}>Email</span>
          <input
            required
            type="email"
            name="email"
            value={form.email}
            onChange={onChange}
            className={fieldClass}
            autoComplete="email"
          />
        </label>

        <label className="mt-4 block">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-soft">
              Password
            </span>
            <Link
              to="/admin/forgot-password"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              required
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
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
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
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
          {status === 'loading' ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AdminAuthLayout>
  )
}
