'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { CommunityComment } from './types'

interface CommentSectionProps {
  comments: CommunityComment[]
  onAddComment: (comment: string) => Promise<void> | void
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))

export function CommentSection({ comments, onAddComment }: CommentSectionProps) {
  const [newComment, setNewComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    const trimmed = newComment.trim()
    if (!trimmed || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onAddComment(trimmed)
      setNewComment('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {comments.map((comment) => {
          const name = comment.author?.displayName || 'Member'
          const initial = name.charAt(0).toUpperCase() || 'M'

          return (
            <div key={comment._id} className="flex gap-3 rounded-2xl border border-[#49513b]/30 bg-[#121411] p-4">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-medium text-sm text-foreground">{name}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(comment.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-foreground break-words whitespace-pre-line">{comment.content}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex gap-3 pt-2">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          Y
        </div>
        <div className="flex-1 space-y-2">
          <Textarea
            placeholder="Share your thoughts..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="min-h-[88px] resize-none"
            rows={2}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setNewComment('')}
              disabled={!newComment.trim()}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              type="button"
              onClick={handleSubmit}
              disabled={!newComment.trim() || isSubmitting}
            >
              <Send className="h-3 w-3 mr-1" />
              Comment
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
