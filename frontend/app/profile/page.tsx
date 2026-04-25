'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Cloud,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  TreePine,
  User,
} from 'lucide-react'
import { fetchWithAuth } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

type UserProfile = {
  _id: string
  email: string
  role: string
  badges: string[]
  createdAt: string
  totalFields?: number
  activeFields?: number
  atRiskFields?: number
  completedFields?: number
}

type FieldSummary = {
  _id: string
  name?: string
  cropType?: string
  currentStage?: string
  computedStatus?: string
  plantingDate?: string
  updatedAt?: string
}

export default function ProfilePage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [fields, setFields] = useState<FieldSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
      return
    }

    if (!user) return

    const loadProfile = async () => {
      setLoading(true)
      setMessage(null)
      try {
        const [profileData, fieldsData] = await Promise.all([
          fetchWithAuth('/auth/me'),
          fetchWithAuth('/fields/my'),
        ])

        const safeFields = Array.isArray(fieldsData) ? fieldsData : []
        const activeFields = safeFields.filter((field: FieldSummary) => field.computedStatus === 'Active').length
        const atRiskFields = safeFields.filter((field: FieldSummary) => field.computedStatus === 'At Risk').length
        const completedFields = safeFields.filter((field: FieldSummary) => field.computedStatus === 'Completed').length

        setProfile({
          ...profileData,
          totalFields: safeFields.length,
          activeFields,
          atRiskFields,
          completedFields,
        })
        setFields(safeFields)
      } catch (err: any) {
        setMessage({ type: 'error', text: err.message || 'Unable to load your profile' })
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [isLoading, user, router])

  const backHref = user?.role === 'admin' ? '/coordinator' : '/field-agent'
  const displayName = useMemo(() => {
    return profile?.email?.split('@')[0] || user?.email?.split('@')[0] || 'User'
  }, [profile?.email, user?.email])

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage({ type: 'error', text: 'Please fill out all password fields.' })
      return
    }

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters.' })
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' })
      return
    }

    setSaving(true)
    try {
      await fetchWithAuth('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      })

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage({ type: 'success', text: 'Password updated successfully.' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Unable to update password' })
    } finally {
      setSaving(false)
    }
  }

  if (isLoading || loading || !user) {
    return (
      <div className="min-h-screen bg-[#0f110e] flex items-center justify-center px-4">
        <Loader2 className="animate-spin text-[#52b788] text-4xl" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0f110e] text-[#e8eae7] overflow-hidden">
      <div className="absolute inset-0 pointer-events-none opacity-70">
        <div className="absolute top-0 left-1/4 w-[32rem] h-[32rem] bg-[#52b788]/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-[#2d6a4f]/10 blur-[140px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1c19] border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#52b788] hover:border-[#52b788]/50 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold">Account</p>
              <h1 className="text-2xl md:text-3xl font-bold text-[#e8eae7]">Profile Settings</h1>
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1c19] border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#ff6b6b] hover:border-[#ff6b6b]/40 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>

        {message && (
          <div
            className={`mb-6 rounded-2xl px-5 py-4 border text-sm flex items-center gap-3 ${
              message.type === 'success'
                ? 'bg-[#2d6a4f]/20 border-[#52b788]/30 text-[#d8ffe9]'
                : 'bg-red-950/50 border-red-700/30 text-red-200'
            }`}
          >
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="glass-card rounded-3xl border border-[#49513b]/40 p-6 md:p-8 bg-[#1a1c19]/90 backdrop-blur-xl">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] flex items-center justify-center shadow-2xl shadow-[#52b788]/20">
                    <User className="w-9 h-9 text-white" />
                  </div>
                  <div>
                    <p className="text-[#52b788] text-xs uppercase tracking-[0.3em] font-bold mb-2">{profile?.role || user.role} Member</p>
                    <h2 className="text-3xl font-bold text-[#e8eae7]">{displayName}</h2>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#b8bfb1]">
                      <span className="inline-flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#52b788]" />
                        {profile?.email || user.email}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays className="w-4 h-4 text-[#52b788]" />
                        Member since {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
                  <div className="rounded-2xl bg-[#121411] border border-[#49513b]/40 p-4 min-w-[120px]">
                    <p className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-2">Fields</p>
                    <p className="text-2xl font-bold text-[#52b788]">{profile?.totalFields || 0}</p>
                  </div>
                  <div className="rounded-2xl bg-[#121411] border border-[#49513b]/40 p-4 min-w-[120px]">
                    <p className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-2">At Risk</p>
                    <p className="text-2xl font-bold text-[#52b788]">{profile?.atRiskFields || 0}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-3xl border border-[#49513b]/40 bg-[#121411]/80 p-5">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Total Fields</p>
                <p className="text-3xl font-bold text-[#e8eae7]">{profile?.totalFields || 0}</p>
              </div>
              <div className="rounded-3xl border border-[#49513b]/40 bg-[#121411]/80 p-5">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Active Fields</p>
                <p className="text-3xl font-bold text-[#e8eae7]">{profile?.activeFields || 0}</p>
              </div>
              <div className="rounded-3xl border border-[#49513b]/40 bg-[#121411]/80 p-5">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Completed Fields</p>
                <p className="text-3xl font-bold text-[#e8eae7]">{profile?.completedFields || 0}</p>
              </div>
            </section>

            <section className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-6 md:p-8">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold mb-2">Recognition</p>
                  <h3 className="text-2xl font-bold text-[#e8eae7]">Badges Earned</h3>
                </div>
                <BadgeCheck className="w-6 h-6 text-[#52b788]" />
              </div>

              {profile?.badges?.length ? (
                <div className="flex flex-wrap gap-3">
                  {profile.badges.map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#52b788]/15 border border-[#52b788]/30 text-[#52b788] text-sm font-semibold"
                    >
                      <Sparkles className="w-4 h-4" />
                      {badge}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[#b8bfb1] text-sm">No badges yet. Keep updating your assigned fields to unlock them.</p>
              )}
            </section>

            <section className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-6 md:p-8">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold mb-2">Recent Activity</p>
                  <h3 className="text-2xl font-bold text-[#e8eae7]">Recent Fields</h3>
                </div>
                <TreePine className="w-6 h-6 text-[#52b788]" />
              </div>

              <div className="space-y-4">
                {fields.length > 0 ? (
                  fields.slice(0, 4).map((field) => (
                    <div key={field._id} className="rounded-2xl border border-[#49513b]/30 bg-[#121411] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#e8eae7]">{field.name || 'Unnamed Field'}</p>
                        <p className="text-sm text-[#b8bfb1] mt-1">
                          {field.cropType || 'Mixed Crop'}
                          {field.currentStage ? ` · ${field.currentStage}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-bold ${field.computedStatus === 'At Risk' ? 'bg-[#e2c140]/20 text-[#e2c140] border border-[#e2c140]/30' : 'bg-[#52b788]/20 text-[#52b788] border border-[#52b788]/30'}`}>
                          {field.computedStatus || 'Active'}
                        </span>
                        <span className="text-xs text-[#b8bfb1]">
                          {new Date(field.updatedAt || field.plantingDate || new Date()).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#49513b]/40 bg-[#121411]/70 p-8 text-center">
                    <Cloud className="w-10 h-10 text-[#49513b] mx-auto mb-3" />
                    <p className="text-[#e8eae7] font-semibold mb-2">No field activity yet</p>
                    <p className="text-[#b8bfb1] text-sm">Assigned fields and updates will appear here once tracking starts.</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <LockKeyhole className="w-6 h-6 text-[#52b788]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold">Security</p>
                  <h3 className="text-xl font-bold text-[#e8eae7]">Change Password</h3>
                </div>
              </div>

              <form className="space-y-4" onSubmit={handleChangePassword}>
                <div>
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all"
                    placeholder="Enter current password"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all"
                    placeholder="At least 6 characters"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all"
                    placeholder="Repeat new password"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#52b788]/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="animate-spin text-base" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <LockKeyhole className="text-base" />
                      Update Password
                    </>
                  )}
                </button>
              </form>

              <p className="mt-4 text-xs text-[#b8bfb1] leading-relaxed">
                Forgot your current password?{' '}
                <Link href="/forgot-password" className="text-[#52b788] font-semibold hover:underline">
                  Use the reset link
                </Link>
                .
              </p>
            </section>

            <section className="rounded-3xl border border-[#49513b]/40 bg-[#121411]/80 p-6 md:p-8">
              <div className="flex items-center gap-3 mb-5">
                <Shield className="w-5 h-5 text-[#52b788]" />
                <h3 className="text-xl font-bold text-[#e8eae7]">Account Details</h3>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#b8bfb1]">Role</span>
                  <span className="font-semibold text-[#e8eae7] capitalize">{profile?.role || user.role}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#b8bfb1]">Email</span>
                  <span className="font-semibold text-[#e8eae7] text-right break-all">{profile?.email || user.email}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#b8bfb1]">Member Since</span>
                  <span className="font-semibold text-[#e8eae7]">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#b8bfb1]">Saved Badges</span>
                  <span className="font-semibold text-[#e8eae7]">{profile?.badges?.length || 0}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
