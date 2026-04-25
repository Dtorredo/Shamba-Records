'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Loader2, Mail, CheckCircle2, ArrowLeft } from 'lucide-react'
import { fetchWithAuth } from '../../lib/api'


export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await fetchWithAuth('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })

      setSuccess(true)
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email')
    } finally {
      setLoading(false)
    }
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
          <p className="text-[#b8bfb1] text-sm mt-2">Reset your password</p>
        </div>

        <div className="bg-[#1a1c19] border border-[#49513b]/40 rounded-3xl p-8 shadow-2xl">
          {!success ? (
            <>
              <h1 className="text-2xl font-bold text-[#e8eae7] mb-2">Forgot password?</h1>
              <p className="text-[#b8bfb1] text-sm mb-6">
                No worries! Enter your email address and we&apos;ll send you a link to reset your password.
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
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#52b788]/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin text-base" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="text-base" />
                      Send Reset Link
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-[#52b788]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="text-[#52b788] text-8xl" />
              </div>
              <h2 className="text-xl font-bold text-[#e8eae7] mb-2">Check your email</h2>
              <p className="text-[#b8bfb1] text-sm mb-6">
                We&apos;ve sent a password reset link to <strong className="text-[#52b788]">{email}</strong>
              </p>
              <p className="text-[#49513b] text-xs mb-6">
                Didn&apos;t receive the email? Check your spam folder or try another email address.
              </p>
              <button
                onClick={() => setSuccess(false)}
                className="text-[#52b788] font-semibold text-sm hover:underline flex items-center justify-center gap-2 mx-auto"
              >
                <ArrowLeft className="text-base" />
                Try another email
              </button>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-[#49513b]/30 text-center">
            <Link href="/login" className="text-[#b8bfb1] text-sm hover:text-[#52b788] transition-colors flex items-center justify-center gap-2">
              <ArrowLeft className="text-base" />
              Back to login
            </Link>
          </div>
        </div>

        <p className="text-center text-[#49513b] text-xs mt-8">
          © 2026 Shamba Records Environmental Solutions
        </p>
      </div>
    </div>
  )
}
