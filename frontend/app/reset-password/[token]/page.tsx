'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { AlertCircle, Loader2, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { fetchWithAuth } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'


export default function ResetPasswordPage() {
  const params = useParams()
  const router = useRouter()
  const { login } = useAuth()
  const token = params.token as string

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [validating, setValidating] = useState(true)

  useEffect(() => {
    // Validate token exists
    if (!token) {
      setError('Invalid reset link. Please request a new password reset.')
      setValidating(false)
    } else {
      setValidating(false)
    }
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    try {
      const data = await fetchWithAuth(`/auth/reset-password/${token}`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      })

      setSuccess(true)

      // Auto-login with new token
      if (data.token) {
        login({
          _id: data.user._id,
          email: data.user.email,
          role: data.user.role,
          token: data.token,
        })

        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          router.push('/dashboard')
        }, 2000)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  if (validating) {
    return (
      <div className="min-h-screen bg-[#0f110e] flex items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="animate-spin text-[#52b788] text-4xl mx-auto mb-4" />
          <p className="text-[#b8bfb1] text-sm">Validating reset link...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0f110e] flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute w-[600px] h-[600px] bg-[#52b788]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-block">
            <span className="text-3xl font-extrabold tracking-tight text-[#52b788]">Shamba Records</span>
          </Link>
          <p className="text-[#b8bfb1] text-sm mt-2">Set a new password</p>
        </div>

        <div className="bg-[#1a1c19] border border-[#49513b]/40 rounded-3xl p-8 shadow-2xl">
          {!success ? (
            <>
              <h1 className="text-2xl font-bold text-[#e8eae7] mb-2">Reset your password</h1>
              <p className="text-[#b8bfb1] text-sm mb-6">
                Enter your new password below
              </p>

              {error && (
                <div className="bg-red-900/30 border border-red-700/40 text-red-400 text-sm rounded-xl px-4 py-3 mb-6 flex items-center gap-2">
                  <AlertCircle className="text-base" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#49513b] hover:text-[#b8bfb1] transition-colors"
                    >
                      {showPassword ? <EyeOff className="text-base" /> : <Eye className="text-base" />}
                    </button>
                  </div>
                  <p className="text-[#49513b] text-xs mt-2">Must be at least 6 characters</p>
                </div>

                <div>
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#49513b] hover:text-[#b8bfb1] transition-colors"
                    >
                      {showPassword ? <EyeOff className="text-base" /> : <Eye className="text-base" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#52b788]/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin text-base" />
                      Resetting...
                    </>
                  ) : (
                    'Reset Password'
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-[#52b788]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="text-[#52b788] text-8xl" />
              </div>
              <h2 className="text-xl font-bold text-[#e8eae7] mb-2">Password reset successful!</h2>
              <p className="text-[#b8bfb1] text-sm mb-4">
                Your password has been updated. Redirecting to your dashboard...
              </p>
              <Link
                href="/dashboard"
                className="text-[#52b788] font-semibold text-sm hover:underline inline-flex items-center gap-2"
              >
                Go to dashboard now
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          )}

          {!success && (
            <div className="mt-6 pt-6 border-t border-[#49513b]/30 text-center">
              <Link href="/login" className="text-[#b8bfb1] text-sm hover:text-[#52b788] transition-colors">
                Back to login
              </Link>
            </div>
          )}
        </div>

        <p className="text-center text-[#49513b] text-xs mt-8">
          © 2026 Shamba Records Environmental Solutions
        </p>
      </div>
    </div>
  )
}
