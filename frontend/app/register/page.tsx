'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { fetchWithAuth } from '../../lib/api'
import { auth, googleProvider } from '../../lib/firebase'
import { createUserWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'


export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const { login } = useAuth()

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const credential = await createUserWithEmailAndPassword(auth, form.email, form.password)
      if (form.name.trim()) {
        await updateProfile(credential.user, { displayName: form.name.trim() })
      }
      const idToken = await credential.user.getIdToken(true)

      const data = await fetchWithAuth('/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      })
      
      // Pass user + token to context
      login({
        _id: data._id,
        email: data.email,
        role: data.role,
        token: data.token,
      })

      // Redirect to homepage after registration
      window.location.href = '/'
    } catch (err: any) {
      setError(err.message || 'Registration failed')
      setLoading(false)
    }
  }

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true)
    setError('')

    try {
      const credential = await signInWithPopup(auth, googleProvider)
      const idToken = await credential.user.getIdToken()

      const data = await fetchWithAuth('/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      })

      login({
        _id: data._id,
        email: data.email,
        role: data.role,
        token: data.token,
      })

      window.location.href = '/'
    } catch (err: any) {
      setError(err.message || 'Google sign-up failed')
      setGoogleLoading(false)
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
          <p className="text-[#b8bfb1] text-sm mt-2">Join Shamba Records to manage fields and teams</p>
        </div>

        <div className="bg-[#1a1c19] border border-[#49513b]/40 rounded-3xl p-8 shadow-2xl">
          <h1 className="text-2xl font-bold text-[#e8eae7] mb-6">Create your account</h1>

          {error && (
            <div className="bg-red-900/30 border border-red-700/40 text-red-400 text-sm rounded-xl px-4 py-3 mb-6 flex items-center gap-2">
              <AlertCircle className="text-base" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="Min 8 characters"
                className="w-full px-4 py-3.5 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 focus:border-[#52b788]/40 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#52b788]/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin text-base" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#49513b]/30" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest text-[#b8bfb1]">
                <span className="bg-[#1a1c19] px-3">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={loading || googleLoading}
              className="w-full py-3.5 rounded-xl bg-[#121411] border border-[#49513b]/60 text-[#e8eae7] font-semibold text-sm hover:border-[#52b788]/40 hover:text-[#52b788] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {googleLoading ? (
                <>
                  <Loader2 className="animate-spin text-base" />
                  Connecting Google...
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M21.35 11.1h-9.18v2.98h5.28c-.23 1.5-1.66 4.4-5.28 4.4-3.18 0-5.77-2.63-5.77-5.88s2.59-5.88 5.77-5.88c1.81 0 3.03.77 3.72 1.43l2.54-2.46C16.82 4.17 14.7 3.2 12.17 3.2 7.05 3.2 2.9 7.37 2.9 12.5s4.15 9.3 9.27 9.3c5.35 0 8.9-3.76 8.9-9.06 0-.61-.07-1.07-.15-1.54z" />
                  </svg>
                  Sign up with Google
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#49513b]/30 text-center">
            <p className="text-[#b8bfb1] text-sm">
              Already have an account?{' '}
              <Link href="/login" className="text-[#52b788] font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-[#49513b] text-xs mt-8">
          © 2026 Shamba Records Environmental Solutions
        </p>
      </div>
    </div>
  )
}
