'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/api'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { BarChart3, Box, Check, Clock3, Cloud, ExternalLink, Globe, HelpCircle, LayoutDashboard, Leaf, Loader2, LogOut, Map, MapPin, Settings, Trash2, TreePine, UserRound, Users, X, TrendingUp } from 'lucide-react'
import type { CommunityPost } from '@/components/community/types'


interface TreeSubmission {
  _id: string
  name: string
  location: string
  tag: string
  trees: number
  landSize?: number
  submitter: string
  image: string
}

type ActionState = 'verified' | 'rejected' | null

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<'Overview' | 'Analytics'>('Overview')
  const [submissions, setSubmissions] = useState<TreeSubmission[]>([])
  const [actions, setActions] = useState<Record<string, ActionState>>({})
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [reportedPosts, setReportedPosts] = useState<CommunityPost[]>([])
  const [reportedPostsLoading, setReportedPostsLoading] = useState(false)
  const [reportedActionId, setReportedActionId] = useState<string | null>(null)
  const [reviewPost, setReviewPost] = useState<CommunityPost | null>(null)
  const [analytics, setAnalytics] = useState({
    totalTrees: 0,
    totalAcres: 0,
    carbonOffset: 0,
    leaderboard: [] as { email: string; count: number; totalAcres?: number }[]
  })
  
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login')
      } else if (user.role !== 'admin') {
        router.push('/field-agent')
      } else {
        router.push('/coordinator')
      }
    }
  }, [user, isLoading, router])

  if (isLoading || !user || user.role !== 'admin') {
    return (
      <div className="h-screen w-full bg-[#0f110e] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#52b788] text-4xl" />
      </div>
    )
  }

  const handleAction = async (id: string, action: 'verified' | 'rejected') => {
    setActions((prev) => ({ ...prev, [id]: action }))
    
    try {
      if (action === 'verified') {
        await fetchWithAuth(`/plantings/${id}/verify`, { method: 'PUT' })
      } else {
        await fetchWithAuth(`/plantings/${id}`, { method: 'DELETE' })
      }
      
      setToast({
        msg: action === 'verified' ? 'Submission verified and added to public map!' : 'Submission rejected and removed.',
        type: action === 'verified' ? 'success' : 'error',
      })
    } catch (err: any) {
      setToast({ msg: err.message || 'Action failed', type: 'error' })
      setActions((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
    
    setTimeout(() => setToast(null), 3000)
  }

  const handleExport = async () => {
    try {
      let query = ''
      if (startDate) query += `?startDate=${startDate}`
      if (endDate) query += query ? `&endDate=${endDate}` : `?endDate=${endDate}`
      
      const data = await fetchWithAuth(`/plantings${query}`)
      if (!data || !data.length) return setToast({ msg: 'No data to export for this period', type: 'error' })
      
      const headers = ['ID', 'Species', 'Trees', 'Acres', 'Latitude', 'Longitude', 'Date', 'Status', 'User ID']
      const escapeCsvValue = (value: string | number | null | undefined) => {
        const text = value === null || value === undefined ? '' : String(value)
        return `"${text.replace(/"/g, '""')}"`
      }

      const csvData = data.map((row: any) => [
        row._id,
        `"${row.species || 'Mixed'}"`,
        row.numberPlanted,
        row.landSize || 0,
        row.location?.coordinates[1] || 0,
        row.location?.coordinates[0] || 0,
        new Date(row.createdAt).toISOString(),
        row.status,
        row.userId?._id || row.userId
      ])
      const csvContent = [
        headers.map(escapeCsvValue).join(','),
        ...csvData.map((row: any) => row.map(escapeCsvValue).join(',')),
      ].join('\n')
      
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `shamba_records_export_${new Date().toISOString().slice(0,10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      setToast({ msg: 'Export successful!', type: 'success' })
    } catch (err) {
      console.error(err)
      setToast({ msg: 'Failed to export CSV', type: 'error' })
    }
  }

  const refreshReportedPosts = async () => {
    setReportedPostsLoading(true)
    try {
      const data = await fetchWithAuth('/community/reports')
      setReportedPosts(Array.isArray(data) ? data : [])
    } finally {
      setReportedPostsLoading(false)
    }
  }

  const handleDismissCommunityPost = async (postId: string) => {
    setReportedActionId(postId)

    try {
      await fetchWithAuth(`/community/${postId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'dismiss' }),
      })

      await refreshReportedPosts()
      setToast({
        msg: 'Report dismissed and removed from moderation queue.',
        type: 'success',
      })
      setReviewPost(null)
    } catch (err: any) {
      setToast({ msg: err.message || 'Failed to update moderation status', type: 'error' })
    } finally {
      setReportedActionId(null)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDeleteCommunityPost = async (postId: string) => {
    setReportedActionId(postId)

    try {
      await fetchWithAuth(`/community/${postId}`, {
        method: 'DELETE',
      })

      await refreshReportedPosts()
      setToast({ msg: 'Reported post deleted.', type: 'success' })
      setReviewPost(null)
    } catch (err: any) {
      setToast({ msg: err.message || 'Failed to delete post', type: 'error' })
    } finally {
      setReportedActionId(null)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const pending = submissions.filter((s) => !actions[s._id])
  const reviewActionPending = reviewPost && reportedActionId === reviewPost._id
  const reviewTimestamp = reviewPost ? new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(reviewPost.createdAt)) : ''

  return (
    <div>
      {/* Toast notification */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[300] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 text-sm font-medium transition-all ${
          toast.type === 'success'
            ? 'bg-[#2d6a4f] border border-[#52b788]/30 text-white'
            : 'bg-red-900/80 border border-red-700/30 text-red-200'
        }`}>
          <Box className="text-base" />
          {toast.msg}
        </div>
      )}

      <div className="bg-[#0f110e] text-[#e8eae7] min-h-screen flex">
        {/* Mobile menu button */}
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden fixed top-4 left-4 z-[200] p-2 bg-[#1a1c19] rounded-lg text-[#b8bfb1] hover:text-[#52b788]">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-[150] md:hidden" onClick={() => setSidebarOpen(false)} />
        )}
        {/* SideNavBar */}
        <aside className={`w-72 h-screen sticky top-0 bg-[#121411] flex flex-col overflow-y-auto flex-shrink-0 fixed md:relative z-[160] transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
          {/* Mobile close button */}
          <button onClick={() => setSidebarOpen(false)} className="md:hidden absolute top-4 right-4 p-2 text-[#b8bfb1] hover:text-[#e8eae7]">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="p-8">
            <div className="flex items-center gap-4 mb-10">
              <div className="w-12 h-12 rounded-xl bg-[#2d6a4f] flex items-center justify-center">
                <Globe className="text-[#52b788] text-2xl" />
              </div>
              <div>
                <h2 className="text-[#e8eae7] font-semibold text-lg leading-tight">Shamba Records Admin</h2>
                <p className="text-[#b8bfb1] text-xs font-medium tracking-wide">Farm Operations Panel</p>
              </div>
            </div>
            <nav className="space-y-2">
              <button 
                onClick={() => setActiveTab('Overview')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg transition-all ${activeTab === 'Overview' ? 'bg-[#26291f] text-[#52b788] font-medium' : 'text-[#b8bfb1] hover:bg-[#1a1c19] hover:text-[#e8eae7]'}`}>
                <LayoutDashboard />
                <span className="text-sm">Overview</span>
              </button>
              <button 
                onClick={() => setActiveTab('Analytics')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg transition-all ${activeTab === 'Analytics' ? 'bg-[#26291f] text-[#52b788] font-medium' : 'text-[#b8bfb1] hover:bg-[#1a1c19] hover:text-[#e8eae7]'}`}>
                <BarChart3 />
                <span className="text-sm">Analytics</span>
              </button>
              <Link
                href="/admin/users"
                className="w-full flex items-center gap-4 px-4 py-3 rounded-lg transition-all text-[#b8bfb1] hover:bg-[#1a1c19] hover:text-[#e8eae7]"
              >
                <Users />
                <span className="text-sm">Users</span>
              </Link>
            </nav>
          </div>
          <div className="mt-auto p-8 border-t border-[#49513b]/10">
            <div className="space-y-2">
              <button onClick={logout} className="w-full flex items-center gap-4 px-4 py-3 rounded-lg text-[#ff6b6b] hover:bg-[#ff6b6b]/10 transition-all cursor-pointer text-left">
                <LogOut />
                <span className="text-sm">Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-8 lg:p-12 max-w-7xl mx-auto w-full">
          {activeTab === 'Overview' ? (
            <>
              <div className="grid grid-cols-1 gap-8 mb-8 md:mb-12 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
                <section className="space-y-6">
                  <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl md:text-3xl font-bold text-[#e8eae7] tracking-tight mb-2">Pending Field Records</h1>
                      <p className="text-[#b8bfb1] text-sm">Review and verify submitted field monitoring updates.</p>
                    </div>
                  </header>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    <div className="col-span-1 md:col-span-2 bg-[#121411] rounded-xl p-8 flex flex-col justify-between relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-[#52b788]/5 rounded-full -mr-20 -mt-20 blur-3xl group-hover:bg-[#52b788]/10 transition-all"></div>
                      <div>
                        <span className="text-[#52b788] text-xs font-bold tracking-widest uppercase mb-4 block">Pending Queue</span>
                        <h2 className="text-4xl font-light text-[#e8eae7] mb-2">
                          {pending.length} <span className="text-xl text-[#b8bfb1] italic">records awaiting verification</span>
                        </h2>
                      </div>
                      <div className="flex flex-col gap-4 mb-6">
                        <div className="flex gap-3">
                          <div className="flex flex-col flex-1">
                            <label className="text-[10px] uppercase font-bold text-[#b8bfb1] tracking-widest mb-1">Start Date</label>
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-[#26291f] text-xs text-[#e8eae7] px-3 py-2 rounded-lg border border-[#49513b]/50 focus:outline-none focus:border-[#52b788]" />
                          </div>
                          <div className="flex flex-col flex-1">
                            <label className="text-[10px] uppercase font-bold text-[#b8bfb1] tracking-widest mb-1">End Date</label>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-[#26291f] text-xs text-[#e8eae7] px-3 py-2 rounded-lg border border-[#49513b]/50 focus:outline-none focus:border-[#52b788]" />
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button onClick={handleExport} className="px-5 py-2 w-full bg-[#52b788] text-[#1a1c19] text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[#40a061] transition-colors shadow-lg">Export Verified CSV</button>
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#2d6a4f]/20 rounded-xl p-8 border border-[#52b788]/10 flex flex-col justify-center items-center text-center">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#52b788] to-[#2d6a4f] flex items-center justify-center mb-4">
                        <Leaf className="text-white text-3xl" />
                      </div>
                      <p className="text-[#52b788] font-medium mb-1">Operations Supervisor</p>
                      <p className="text-[#b8bfb1] text-sm">System Admin Active</p>
                    </div>
                  </div>

                  {pending.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {pending.map((tree) => (
                        <div key={tree._id} className="bg-[#1a1c19] rounded-xl overflow-hidden flex flex-col group hover:bg-[#26291f] transition-all">
                          <div className="relative h-56 overflow-hidden">
                            <img className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" src={tree.image} alt={tree.name} />
                            <div className="absolute top-4 left-4">
                              <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-[#0f110e]/80 backdrop-blur-md text-[#52b788]">{tree.tag}</span>
                            </div>
                          </div>
                          <div className="p-6 flex flex-col flex-1">
                            <div className="mb-4">
                              <h3 className="text-[#e8eae7] font-semibold text-lg mb-1">{tree.name}</h3>
                              <p className="text-[#b8bfb1] text-xs font-mono flex items-center gap-1.5 mb-1">
                                <MapPin className="text-xs" />
                                {tree.location}
                              </p>
                              <p className="text-[#52b788] text-xs font-medium flex items-center gap-1.5">
                                <TreePine className="text-xs" />
                                {tree.trees} units · by {tree.submitter}
                                {tree.landSize && ` · ${tree.landSize} acres`}
                              </p>
                            </div>
                            <div className="mt-auto flex items-center gap-3">
                              <button
                                onClick={() => handleAction(tree._id, 'rejected')}
                                className="flex-1 bg-[#0f110e] hover:bg-[#ff6b6b]/10 text-[#ff6b6b] rounded-lg py-2.5 transition-colors flex items-center justify-center gap-2 text-sm font-medium border border-[#ff6b6b]/20"
                              >
                                <X className="text-lg" />
                                Reject
                              </button>
                              <button
                                onClick={() => handleAction(tree._id, 'verified')}
                                className="flex-1 bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white rounded-lg py-2.5 shadow-lg shadow-[#52b788]/10 transition-all hover:brightness-110 flex items-center justify-center gap-2 text-sm font-bold"
                              >
                                <Check className="text-lg" />
                                Verify
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-24 border-2 border-dashed border-[#49513b]/30 rounded-3xl">
                      <h3 className="text-[#e8eae7] font-bold text-xl mb-2">All caught up!</h3>
                      <p className="text-[#b8bfb1] text-sm">No field records pending verification.</p>
                    </div>
                  )}
                </section>

                <section className="w-full max-w-[40rem] justify-self-end space-y-6 rounded-3xl border border-[#49513b]/30 bg-[#121411] p-6 md:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Reported Posts</p>
                      <h2 className="mt-1 text-2xl font-bold text-[#e8eae7]">Community moderation</h2>
                      <p className="mt-2 text-sm text-[#b8bfb1]">Review reported posts, dismiss them, or delete them.</p>
                    </div>
                    {reportedPostsLoading && <Loader2 className="h-5 w-5 animate-spin text-[#52b788]" />}
                  </div>

                  {reportedPosts.length > 0 ? (
                    <div className="space-y-2.5">
                      {reportedPosts.map((post) => (
                        <div key={post._id} className="rounded-2xl border border-[#49513b]/30 bg-[#1a1c19] px-3 py-3.5 md:px-4 md:py-3">
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#b8bfb1]">
                                <span className="rounded-full border border-[#49513b]/40 bg-[#121411] px-2.5 py-1 uppercase tracking-widest text-[#52b788]">
                                  {post.reportCount} report{post.reportCount === 1 ? '' : 's'}
                                </span>
                                {post.isHidden && (
                                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 uppercase tracking-widest text-sky-200">
                                    Hidden
                                  </span>
                                )}
                              </div>

                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold text-white">{post.title}</h3>
                                <p className="mt-1 line-clamp-1 text-xs text-[#b8bfb1]">{post.content}</p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#b8bfb1]">
                                {post.reports[0] && (
                                  <span className="rounded-full border border-[#49513b]/40 bg-[#121411] px-2.5 py-1">
                                    Latest: {post.reports[0].reason}{post.reports[0].details ? ` · ${post.reports[0].details}` : ''}
                                  </span>
                                )}
                                {post.reports.length > 1 && (
                                  <span className="rounded-full border border-[#49513b]/40 bg-[#121411] px-2.5 py-1">
                                    +{post.reports.length - 1} more
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setReviewPost(post)}
                              className="shrink-0 self-start rounded-lg border border-[#52b788]/20 bg-[#52b788]/10 px-3 py-2 text-xs font-semibold text-[#d8ffe9] transition-colors hover:bg-[#52b788]/20 lg:self-center whitespace-nowrap"
                            >
                              Review
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#49513b]/30 bg-[#0f110e] p-6 text-sm text-[#b8bfb1]">
                      No reported posts right now.
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : (
            <>
              <header className="mb-12">
                <h1 className="text-3xl font-bold text-[#e8eae7] tracking-tight mb-2">Real-Time Analytics</h1>
                <p className="text-[#b8bfb1] text-sm">Aggregated field performance across all verified records.</p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <div className="bg-[#121411] border border-[#49513b]/20 rounded-2xl p-6 flex flex-col justify-between">
                  <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest mb-4 block">Total Records Verified</span>
                  <div className="flex items-end justify-between">
                    <h2 className="text-4xl font-bold text-[#e8eae7]">{(analytics.totalTrees || 0).toLocaleString()}</h2>
                    <TreePine className="text-[#52b788] opacity-50 text-3xl" />
                  </div>
                </div>
                <div className="bg-[#121411] border border-[#49513b]/20 rounded-2xl p-6 flex flex-col justify-between">
                  <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest mb-4 block">Total Area Monitored</span>
                  <div className="flex items-end justify-between">
                    <h2 className="text-4xl font-bold text-[#e8eae7]">{(analytics.totalAcres || 0).toLocaleString()} <span className="text-lg font-normal">Acres</span></h2>
                    <Map className="text-[#52b788] opacity-50 text-3xl" />
                  </div>
                </div>
                <div className="bg-[#121411] border border-[#49513b]/20 rounded-2xl p-6 flex flex-col justify-between">
                  <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest mb-4 block">Average Risk Signals</span>
                  <div className="flex items-end justify-between">
                    <h2 className="text-4xl font-bold text-[#e8eae7]">{(analytics.carbonOffset || 0).toLocaleString()} <span className="text-lg font-normal">kg</span></h2>
                    <Cloud className="text-[#52b788] opacity-50 text-3xl" />
                  </div>
                </div>
                <div className="bg-[#121411] border border-[#49513b]/20 rounded-2xl p-6 flex flex-col justify-between">
                  <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest mb-4 block">Active Contributors</span>
                  <div className="flex items-end justify-between">
                    <h2 className="text-4xl font-bold text-[#e8eae7]">{analytics.leaderboard?.length || 0}</h2>
                    <Users className="text-[#52b788] opacity-50 text-3xl" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-[#121411] border border-[#49513b]/20 rounded-2xl p-8">
                  <h3 className="text-lg font-bold text-[#e8eae7] mb-6 flex items-center gap-2">
                    <TrendingUp className="text-[#52b788]" />
                    Top Contributors Leaderboard
                  </h3>
                  <div className="space-y-6">
                    {analytics.leaderboard?.map((lbUser, i) => {
                      const maxTrees = analytics.leaderboard[0]?.count || 1;
                      const pct = Math.max((lbUser.count / maxTrees) * 100, 5) + '%';
                      return (
                        <div key={i} className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-[#26291f] border border-[#52b788]/20 flex items-center justify-center text-xs font-bold text-[#52b788]">
                            {i + 1}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1.5">
                              <p className="text-sm font-medium text-[#e8eae7]">{lbUser.email}</p>
                              <p className="text-sm font-bold text-[#52b788]">{lbUser.count} records</p>
                            </div>
                            <div className="h-1.5 bg-[#1a1c19] rounded-full w-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-[#2d6a4f] to-[#52b788]" style={{ width: pct }}></div>
                            </div>
                            {lbUser.totalAcres && (
                              <p className="text-[10px] text-[#b8bfb1] mt-1">{lbUser.totalAcres} acres total coverage</p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-[#121411] to-[#1a1c19] border border-[#49513b]/20 rounded-2xl p-8 flex flex-col justify-center items-center text-center">
                  <div className="w-20 h-20 rounded-full bg-[#52b788]/10 flex items-center justify-center mb-6">
                    <Globe className="text-[#52b788] text-4xl animate-pulse" />
                  </div>
                  <h3 className="text-xl font-bold text-[#e8eae7] mb-2">Cross-Region Operations Monitoring</h3>
                  <p className="text-[#b8bfb1] text-sm max-w-sm leading-relaxed">
                    Data is synchronized across all farm zones. Every verified field record improves planning, staffing, and follow-up actions.
                  </p>
                </div>
              </div>
            </>
          )}

          <Dialog
            open={Boolean(reviewPost)}
            onOpenChange={(open) => {
              if (!open && !reviewActionPending) {
                setReviewPost(null)
              }
            }}
          >
            <DialogContent
              showCloseButton={false}
              className="!top-1/2 !left-1/2 !-translate-x-1/2 !-translate-y-1/2 w-[min(44rem,calc(100vw-2rem))] rounded-[1.75rem] border border-[#49513b]/50 bg-[#1a1c19] p-0 text-[#e8eae7] shadow-2xl"
            >
              {reviewPost && (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-white/5 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Reported post review</p>
                      <DialogTitle className="mt-1 truncate text-lg font-bold text-white">{reviewPost.title}</DialogTitle>
                      <DialogDescription className="mt-1 text-sm text-[#b8bfb1]">
                        {reviewPost.reportCount} reports · {reviewPost.author?.displayName || 'Member'} · {reviewTimestamp}
                      </DialogDescription>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReviewPost(null)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#49513b]/40 bg-[#121411] text-[#b8bfb1] hover:text-white"
                      aria-label="Close review dialog"
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-4 p-5 sm:p-6">
                    <div className="flex flex-col gap-3 rounded-2xl border border-[#49513b]/30 bg-[#121411] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-[#e8eae7]">
                          <UserRound className="h-4 w-4 text-[#52b788]" />
                          <span>{reviewPost.author?.displayName || 'Member'}</span>
                          {reviewPost.author?.email && <span className="text-[#b8bfb1]">({reviewPost.author.email})</span>}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#b8bfb1]">
                          <Clock3 className="h-4 w-4" />
                          <span>Posted {reviewTimestamp}</span>
                        </div>
                      </div>
                      <Link
                        href={`/community#community-post-${reviewPost._id}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#52b788]/20 bg-[#52b788]/10 px-3 py-2 text-xs font-semibold text-[#d8ffe9] transition-colors hover:bg-[#52b788]/20"
                      >
                        Open original post
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] text-[#b8bfb1]">
                      {reviewPost.isHidden && (
                        <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 uppercase tracking-widest text-sky-200">
                          Hidden
                        </span>
                      )}
                      <span className="rounded-full border border-[#49513b]/40 bg-[#121411] px-2.5 py-1 uppercase tracking-widest text-[#52b788]">
                        {reviewPost.type}
                      </span>
                      {reviewPost.locationName && (
                        <span className="rounded-full border border-[#49513b]/40 bg-[#121411] px-2.5 py-1 uppercase tracking-widest text-[#b8bfb1]">
                          {reviewPost.locationName}
                        </span>
                      )}
                    </div>

                    {reviewPost.imageUrl && (
                      <div className="overflow-hidden rounded-2xl border border-[#49513b]/30 bg-[#121411]">
                        <img src={reviewPost.imageUrl} alt={reviewPost.title} className="h-auto w-full object-cover" />
                      </div>
                    )}

                    <div>
                      <p className="text-sm leading-6 text-[#e8eae7] whitespace-pre-wrap">{reviewPost.content}</p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#b8bfb1]">Reports</p>
                      <div className="flex flex-wrap gap-2 text-[11px] text-[#b8bfb1]">
                        {reviewPost.reports.map((report) => (
                          <span key={report._id} className="rounded-full border border-[#49513b]/40 bg-[#121411] px-3 py-1">
                            {report.reason}{report.details ? ` · ${report.details}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => handleDismissCommunityPost(reviewPost._id)}
                        disabled={reportedActionId === reviewPost._id}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 disabled:opacity-60"
                      >
                        <Check className="h-4 w-4" />
                        Dismiss report
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCommunityPost(reviewPost._id)}
                        disabled={reportedActionId === reviewPost._id}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-60"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete post
                      </button>
                    </div>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        </main>
      </div>
    </div>
  )
}
