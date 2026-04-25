'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, EyeOff, Loader2, MessageCircle, Pin, PinOff, Plus, ShieldAlert, Users } from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CommunityFeed } from '@/components/community/community-feed'
import { CreatePostModal } from '@/components/community/create-post-modal'
import type { CommunityPost, CommunityPostInput, ReportReason } from '@/components/community/types'

const REPORT_REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'misinformation', label: 'Misinformation' },
  { value: 'other', label: 'Other' },
]

export default function CommunityPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [busyPostId, setBusyPostId] = useState<string | null>(null)
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)
  const [reportedPosts, setReportedPosts] = useState<CommunityPost[]>([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportDialogOpen, setReportDialogOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<CommunityPost | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('other')
  const [reportDetails, setReportDetails] = useState('')
  const [reporting, setReporting] = useState(false)

  useEffect(() => {
    router.replace('/')
  }, [router])

  const editingPost = useMemo(
    () => posts.find((post) => post._id === editingPostId) || null,
    [editingPostId, posts],
  )

  const stats = useMemo(() => {
    const totalComments = posts.reduce((sum, post) => sum + (post.commentCount || 0), 0)

    return {
      totalPosts: posts.length,
      totalComments,
    }
  }, [posts])

  const adminReportedPosts = useMemo(
    () => reportedPosts.filter((reportedPost) => reportedPost.reportCount > 0),
    [reportedPosts],
  )

  const refreshPosts = async () => {
    const data = await fetchWithAuth('/community')
    setPosts(Array.isArray(data) ? data : [])
  }

  const refreshReportedPosts = async () => {
    if (user?.role !== 'admin') return

    const data = await fetchWithAuth('/community/reports')
    setReportedPosts(Array.isArray(data) ? data : [])
  }

  useEffect(() => {
    const loadPosts = async () => {
      setLoading(true)
      setMessage(null)

      try {
        await refreshPosts()
      } catch (error: any) {
        setMessage({ type: 'error', text: error.message || 'Failed to load community posts' })
      } finally {
        setLoading(false)
      }
    }

    loadPosts()
  }, [])

  useEffect(() => {
    if (loading || posts.length === 0) return

    const hash = window.location.hash
    if (!hash) return

    const target = document.querySelector(hash)
    if (target instanceof HTMLElement) {
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
  }, [loading, posts])

  useEffect(() => {
    if (user?.role !== 'admin') {
      setReportedPosts([])
      return
    }

    const loadReportedPosts = async () => {
      setReportsLoading(true)

      try {
        await refreshReportedPosts()
      } catch (error: any) {
        setMessage({ type: 'error', text: error.message || 'Failed to load reported posts' })
      } finally {
        setReportsLoading(false)
      }
    }

    loadReportedPosts()
  }, [user?.role])

  const openComposer = () => {
    if (creating) return

    setEditingPostId(null)
    setComposerOpen(true)
    setMessage(null)
  }

  const handleEditPost = (post: CommunityPost) => {
    setEditingPostId(post._id)
    setComposerOpen(true)
    setMessage(null)
  }

  const handleCreateOrUpdatePost = async (postData: CommunityPostInput) => {
    if (!user) {
      setMessage({ type: 'error', text: 'Please sign in to create a community post.' })
      return
    }

    setCreating(true)
    setMessage(null)

    try {
      const payload = {
        title: postData.title,
        content: postData.content,
        type: postData.type,
        imageUrl: postData.imageUrl,
        locationName: postData.locationName,
        eventDate: postData.eventDate || undefined,
        tags: postData.tags,
      }

      if (editingPost) {
        await fetchWithAuth(`/community/${editingPost._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await fetchWithAuth('/community', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      await refreshPosts()
      await refreshReportedPosts()
      setComposerOpen(false)
      setEditingPostId(null)
      setMessage({
        type: 'success',
        text: editingPost ? 'Your community post was updated.' : 'Your community post is live.',
      })
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to save your post' })
    } finally {
      setCreating(false)
    }
  }

  const handleAddComment = async (postId: string, comment: string) => {
    if (!user) {
      setMessage({ type: 'error', text: 'Please sign in to comment.' })
      return
    }

    try {
      await fetchWithAuth(`/community/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: comment }),
      })

      await refreshPosts()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to add your comment' })
    }
  }

  const handleReaction = async (postId: string, type: 'like' | 'love' | 'support') => {
    if (!user) {
      setMessage({ type: 'error', text: 'Please sign in to react to posts.' })
      return
    }

    setBusyPostId(postId)

    try {
      const updatedPost = await fetchWithAuth(`/community/${postId}/reactions`, {
        method: 'POST',
        body: JSON.stringify({ type }),
      })

      if (updatedPost && typeof updatedPost === 'object' && '_id' in updatedPost) {
        setPosts((currentPosts) => currentPosts.map((post) => (post._id === updatedPost._id ? updatedPost : post)))
      } else {
        await refreshPosts()
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update reaction' })
    } finally {
      setBusyPostId(null)
    }
  }

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return

    setBusyPostId(postId)

    try {
      await fetchWithAuth(`/community/${postId}`, {
        method: 'DELETE',
      })

      await refreshPosts()
      await refreshReportedPosts()

      if (editingPostId === postId) {
        setEditingPostId(null)
        setComposerOpen(false)
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to delete post' })
    } finally {
      setBusyPostId(null)
    }
  }

  const handleReportPost = async (postId: string) => {
    const post = posts.find((currentPost) => currentPost._id === postId)
    if (!post) return

    setReportTarget(post)
    setReportReason('other')
    setReportDetails('')
    setMessage(null)
    setReportDialogOpen(true)
  }

  const handleSubmitReport = async () => {
    if (!reportTarget) return

    setReporting(true)

    try {
      await fetchWithAuth(`/community/${reportTarget._id}/report`, {
        method: 'POST',
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      })

      await refreshPosts()
      await refreshReportedPosts()
      setReportDialogOpen(false)
      setReportTarget(null)
      setReportDetails('')
      setReportReason('other')
      setMessage({ type: 'success', text: 'Thanks — the post was reported for moderation.' })
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to report post' })
    } finally {
      setReporting(false)
    }
  }

  const handleModeratePost = async (postId: string, isHidden: boolean) => {
    setBusyPostId(postId)

    try {
      await fetchWithAuth(`/community/${postId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ isHidden }),
      })

      await refreshPosts()
      await refreshReportedPosts()
      setMessage({ type: 'success', text: isHidden ? 'Post hidden from public view.' : 'Post restored to public view.' })
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update moderation status' })
    } finally {
      setBusyPostId(null)
    }
  }

  const handlePinPost = async (postId: string, pinned: boolean) => {
    setBusyPostId(postId)

    try {
      await fetchWithAuth(`/community/${postId}/pin`, {
        method: 'POST',
        body: JSON.stringify({ pinned }),
      })

      await refreshPosts()
      await refreshReportedPosts()
      setMessage({ type: 'success', text: pinned ? 'Post pinned to the top.' : 'Post unpinned.' })
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update pin status' })
    } finally {
      setBusyPostId(null)
    }
  }

  return (
    <div className="h-screen overflow-hidden bg-[#0f110e] text-[#e8eae7]">
      <div className="flex h-full flex-col">
        <header className="shrink-0 border-b border-white/5 bg-[#121411]/95 backdrop-blur-xl z-40">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Button asChild variant="ghost" size="sm" className="shrink-0 text-[#b8bfb1] hover:text-[#52b788]">
                <Link href="/">
                  <ArrowLeft className="h-4 w-4" />
                  Back home
                </Link>
              </Button>
              <div className="hidden h-6 w-px bg-white/10 sm:block" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Community Hub</p>
                <h1 className="truncate text-xl font-bold text-white sm:text-2xl">Connect, share, and grow together</h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 text-xs text-[#b8bfb1]">
              <Users className="h-4 w-4 text-[#52b788]" />
              {stats.totalPosts} posts
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto px-4 py-6 pb-28 sm:px-6">
            <div className="mx-auto max-w-3xl space-y-4">
              {message && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-sm ${
                    message.type === 'success'
                      ? 'border-[#52b788]/30 bg-[#2d6a4f]/20 text-[#d8ffe9]'
                      : 'border-red-700/30 bg-red-950/50 text-red-200'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 rounded-[2rem] border border-[#49513b]/40 bg-[#1a1c19]/90 px-5 py-4 shadow-2xl shadow-black/10 backdrop-blur-xl">
                <div className="min-w-0">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Feed</p>
                  <p className="text-sm text-[#b8bfb1]">A single place for posts, photos, and coordination.</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-[#b8bfb1]">
                  <MessageCircle className="h-4 w-4 text-[#52b788]" />
                  {stats.totalComments} comments
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center rounded-[2rem] border border-[#49513b]/40 bg-[#1a1c19]/90 p-10 shadow-2xl shadow-black/10">
                  <Loader2 className="h-8 w-8 animate-spin text-[#52b788]" />
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#49513b]/40 bg-[#0f110e] px-6 py-12 text-center">
                  <Users className="mx-auto mb-4 h-12 w-12 text-[#49513b]" />
                  <p className="mb-2 text-lg font-semibold text-white">No community posts yet</p>
                  <p className="mx-auto max-w-lg text-sm text-[#b8bfb1]">
                    Be the first to share a field photo, coordinate support, or post an operations update for your group.
                  </p>
                </div>
              ) : (
                <CommunityFeed
                  posts={posts}
                  currentUserId={user?._id || null}
                  userRole={user?.role || null}
                  busyPostId={busyPostId}
                  onAddComment={handleAddComment}
                  onReaction={handleReaction}
                  onEdit={handleEditPost}
                  onDelete={handleDeletePost}
                  onReport={handleReportPost}
                  onPin={handlePinPost}
                  onModerate={handleModeratePost}
                />
              )}

              {user?.role === 'admin' && (
                <section className="space-y-4 rounded-[2rem] border border-[#49513b]/40 bg-[#1a1c19]/90 p-6 shadow-2xl shadow-black/10 backdrop-blur-xl">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Admin review</p>
                      <h2 className="text-lg font-bold text-white">Reported posts</h2>
                    </div>
                    {reportsLoading && <Loader2 className="h-5 w-5 animate-spin text-[#52b788]" />}
                  </div>

                  {adminReportedPosts.length > 0 ? (
                    adminReportedPosts.map((reportedPost) => (
                      <div key={reportedPost._id} className="space-y-3 rounded-2xl border border-[#49513b]/30 bg-[#121411] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-white">{reportedPost.title}</p>
                            <p className="text-xs text-[#b8bfb1]">
                              {reportedPost.reportCount} reports · {reportedPost.author?.displayName || 'Member'}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleModeratePost(reportedPost._id, !reportedPost.isHidden)}
                              className="border-sky-500/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
                            >
                              {reportedPost.isHidden ? <ShieldAlert className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                              {reportedPost.isHidden ? 'Restore' : 'Hide'}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handlePinPost(reportedPost._id, !reportedPost.pinnedAt)}
                              className="border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                            >
                              {reportedPost.pinnedAt ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                              {reportedPost.pinnedAt ? 'Unpin' : 'Pin'}
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-[11px] text-[#b8bfb1]">
                          {reportedPost.reports.map((report) => (
                            <span key={report._id} className="rounded-full border border-[#49513b]/40 bg-[#1a1c19] px-3 py-1">
                              {report.reason}{report.details ? ` · ${report.details}` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#49513b]/40 bg-[#121411]/70 p-5 text-sm text-[#b8bfb1]">
                      No reported posts right now.
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </main>

        <Button
          type="button"
          onClick={openComposer}
          className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full bg-[#52b788] p-0 text-white shadow-2xl shadow-black/30 hover:bg-[#40a061]"
          aria-label="Create post"
        >
          <Plus className="h-6 w-6" />
        </Button>

        <CreatePostModal
          open={composerOpen}
          onOpenChange={(open) => {
            if (!open && creating) return

            setComposerOpen(open)
            if (!open) {
              setEditingPostId(null)
            }
          }}
          onSubmit={handleCreateOrUpdatePost}
          editData={editingPost}
          loading={creating}
        />

        <Dialog
          open={reportDialogOpen && Boolean(reportTarget)}
          onOpenChange={(open) => {
            if (!open && reporting) return

            setReportDialogOpen(open)
            if (!open) {
              setReportTarget(null)
              setReportDetails('')
              setReportReason('other')
            }
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="!top-1/2 !left-1/2 !-translate-x-1/2 !-translate-y-1/2 w-[min(32rem,calc(100vw-2rem))] rounded-[1.75rem] border border-[#49513b]/50 bg-[#1a1c19] p-0 text-[#e8eae7] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">Report post</p>
                <DialogTitle className="text-lg font-bold text-white">Report for moderation</DialogTitle>
                <DialogDescription className="text-sm text-[#b8bfb1]">
                  Tell the moderation team what’s wrong with this post.
                </DialogDescription>
              </div>
              <button
                type="button"
                onClick={() => setReportDialogOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#49513b]/40 bg-[#121411] text-[#b8bfb1] hover:text-white"
                aria-label="Close report dialog"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <Label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
                  Reason
                </Label>
                <Select value={reportReason} onValueChange={(value) => setReportReason(value as ReportReason)}>
                  <SelectTrigger className="w-full border-[#49513b]/60 bg-[#121411] text-[#e8eae7]">
                    <SelectValue placeholder="Select reason" />
                  </SelectTrigger>
                  <SelectContent className="border-[#49513b]/60 bg-[#121411] text-[#e8eae7] shadow-2xl">
                    {REPORT_REASONS.map((reason) => (
                      <SelectItem key={reason.value} value={reason.value}>
                        {reason.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="reportDetails" className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
                  Details
                </Label>
                <Textarea
                  id="reportDetails"
                  rows={4}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="resize-none border-[#49513b]/60 bg-[#121411] text-[#e8eae7]"
                />
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  className="sm:flex-1"
                  onClick={() => setReportDialogOpen(false)}
                  disabled={reporting}
                >
                  Cancel
                </Button>
                <Button type="button" className="sm:flex-1" onClick={handleSubmitReport} disabled={reporting}>
                  {reporting ? 'Submitting...' : 'Submit report'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
