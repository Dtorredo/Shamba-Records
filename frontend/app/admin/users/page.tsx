'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/api'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Copy,
  Loader2,
  Shield,
  Users,
  UserCircle2,
  Search,
  SlidersHorizontal,
  Activity,
} from 'lucide-react'

type AdminUser = {
  _id: string
  email: string
  role: 'user' | 'admin'
  badges: string[]
  createdAt: string
  totalTrees: number
  totalAcres: number
  verifiedPlantings: number
  lastActivity: string | null
}

export default function AdminUsersPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
      return
    }

    if (!user || user.role !== 'admin') {
      if (user && user.role !== 'admin') {
        router.push('/field-agent')
      }
      return
    }

    const loadUsers = async () => {
      setLoading(true)
      try {
        const data = await fetchWithAuth('/auth/users')
        setUsers(Array.isArray(data) ? data : [])
      } catch (err: any) {
        setMessage({ type: 'error', text: err.message || 'Unable to load users' })
      } finally {
        setLoading(false)
      }
    }

    loadUsers()
  }, [isLoading, router, user])

  const filteredUsers = useMemo(() => {
    return users.filter((item) => {
      const matchesSearch =
        item.email.toLowerCase().includes(search.toLowerCase()) ||
        item.badges.some((badge) => badge.toLowerCase().includes(search.toLowerCase()))

      const matchesRole = roleFilter === 'all' || item.role === roleFilter

      return matchesSearch && matchesRole
    })
  }, [roleFilter, search, users])

  const stats = useMemo(() => {
    return {
      totalUsers: users.length,
      adminUsers: users.filter((u) => u.role === 'admin').length,
      totalTrees: users.reduce((sum, u) => sum + (u.totalTrees || 0), 0),
      verifiedPlantings: users.reduce((sum, u) => sum + (u.verifiedPlantings || 0), 0),
    }
  }, [users])

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      setMessage({ type: 'success', text: `Copied ${email} to clipboard.` })
      window.setTimeout(() => setMessage(null), 2000)
    } catch {
      setMessage({ type: 'error', text: 'Unable to copy email address.' })
    }
  }

  if (isLoading || loading || !user || user.role !== 'admin') {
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
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1c19] border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#52b788] hover:border-[#52b788]/50 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Admin
            </Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold">Admin</p>
              <h1 className="text-2xl md:text-3xl font-bold text-[#e8eae7]">Users Management</h1>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1c19] border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#52b788] hover:border-[#52b788]/50 transition-all"
          >
            <Users className="w-4 h-4" />
            Dashboard
          </Link>
        </div>

        {message && (
          <div
            className={`mb-6 rounded-2xl px-5 py-4 border text-sm flex items-center gap-3 ${
              message.type === 'success'
                ? 'bg-[#2d6a4f]/20 border-[#52b788]/30 text-[#d8ffe9]'
                : 'bg-red-950/50 border-red-700/30 text-red-200'
            }`}
          >
            {message.type === 'success' ? <BadgeCheck className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Total Users</p>
            <p className="text-3xl font-bold text-[#e8eae7]">{stats.totalUsers}</p>
          </div>
          <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Admins</p>
            <p className="text-3xl font-bold text-[#e8eae7]">{stats.adminUsers}</p>
          </div>
          <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Verified Plantings</p>
            <p className="text-3xl font-bold text-[#e8eae7]">{stats.verifiedPlantings}</p>
          </div>
          <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#b8bfb1] font-bold mb-2">Trees Logged</p>
            <p className="text-3xl font-bold text-[#e8eae7]">{stats.totalTrees.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl p-5 md:p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#49513b] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by email or badge"
                className="w-full pl-11 pr-4 py-3 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all"
              />
            </div>
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="w-4 h-4 text-[#52b788]" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | 'user' | 'admin')}
                className="px-4 py-3 bg-[#121411] border border-[#49513b]/60 rounded-xl text-[#e8eae7] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40"
              >
                <option value="all">All roles</option>
                <option value="user">Users</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#49513b]/40 bg-[#1a1c19]/90 backdrop-blur-xl overflow-hidden">
          <div className="p-5 md:p-6 border-b border-[#49513b]/30 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#52b788] font-bold mb-2">Directory</p>
              <h2 className="text-2xl font-bold text-[#e8eae7]">Project Members</h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#b8bfb1]">
              <Activity className="w-4 h-4 text-[#52b788]" />
              {filteredUsers.length} visible
            </div>
          </div>

          <div className="p-4 md:p-6">
            {filteredUsers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredUsers.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-2xl border border-[#49513b]/30 bg-[#121411]/90 p-4 shadow-lg shadow-black/10 flex flex-col gap-4 hover:border-[#52b788]/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] flex items-center justify-center shadow-lg shadow-[#52b788]/20 flex-shrink-0">
                        <UserCircle2 className="w-6 h-6 text-white" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[#e8eae7] truncate max-w-[14rem]">{item.email}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${item.role === 'admin' ? 'bg-[#52b788]/20 text-[#52b788] border border-[#52b788]/30' : 'bg-[#26291f] text-[#b8bfb1] border border-[#49513b]/30'}`}>
                            {item.role}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#b8bfb1]">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-[#52b788]" />
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-[#52b788]" />
                            {item.lastActivity ? new Date(item.lastActivity).toLocaleDateString() : 'No activity yet'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => copyEmail(item.email)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1a1c19] border border-[#49513b]/40 text-[#e8eae7] hover:text-[#52b788] hover:border-[#52b788]/40 transition-colors text-xs font-semibold"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#1a1c19] border border-[#49513b]/25 px-3 py-2">
                        <p className="text-[9px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-1">Trees</p>
                        <p className="text-base font-bold text-[#52b788]">{item.totalTrees}</p>
                      </div>
                      <div className="rounded-xl bg-[#1a1c19] border border-[#49513b]/25 px-3 py-2">
                        <p className="text-[9px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-1">Acres</p>
                        <p className="text-base font-bold text-[#52b788]">{item.totalAcres}</p>
                      </div>
                      <div className="rounded-xl bg-[#1a1c19] border border-[#49513b]/25 px-3 py-2">
                        <p className="text-[9px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-1">Verified</p>
                        <p className="text-base font-bold text-[#52b788]">{item.verifiedPlantings}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {item.badges.length > 0 ? (
                        item.badges.map((badge) => (
                          <span key={badge} className="px-2.5 py-1 rounded-full bg-[#52b788]/15 border border-[#52b788]/25 text-[#52b788] text-[9px] font-bold uppercase tracking-widest">
                            {badge}
                          </span>
                        ))
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-[#1a1c19] border border-[#49513b]/25 text-[#b8bfb1] text-[9px] font-bold uppercase tracking-widest">
                          No badges yet
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <Users className="w-12 h-12 text-[#49513b] mx-auto mb-4" />
                <p className="text-[#e8eae7] font-bold text-lg mb-2">No users found</p>
                <p className="text-[#b8bfb1] text-sm">Try adjusting the search term or role filter.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
