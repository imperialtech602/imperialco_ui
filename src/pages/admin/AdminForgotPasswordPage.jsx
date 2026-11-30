import { useState } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '@/api/auth'
import AdminAuthLayout from '@/components/admin/AdminAuthLayout'
import Button from '@/components/ui/Button'
import { fieldClass, labelClass } from '@/components/admin/adminUi'

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const onSubmit = async (event) => {
    event.preventDefault()
    setStatus('loading')
    setError('')
    setMessage('')
    try {
      const result = await requestPasswordReset(email)
      setMessage(
        result?.message ||
          'If an account exists for that email, a reset link has been sent.',
      )
      setStatus('sent')
    } catch (err) {
      setError(err.message || 'Unable to send reset email')
      setStatus('error')
    }
  }

  return (
    <AdminAuthLayout
      eyebrow="Account recovery"
      title="Forgot password"
      footer={
        <p className="mt-5 text-center text-sm text-slate-soft">
          <Link to="/admin/login" className="font-semibold text-brand hover:underline">
            ← Back to sign in
          </Link>
        </p>
      }
    >
      <p className="mt-2 text-sm text-slate-soft">
        Enter your admin email and we will send a reset link if an account exists.
      </p>

      <form onSubmit={onSubmit} className="mt-7">
        <label className="block">
          <span className={labelClass}>Email</span>
          <input
            required
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={fieldClass}
            autoComplete="email"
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
          className="mt-6 w-full"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
    </AdminAuthLayout>
  )
}
