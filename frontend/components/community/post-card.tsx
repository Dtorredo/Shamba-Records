'use client'

import { useState } from 'react'
import {
  CalendarDays,
  Edit,
  EyeOff,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pin,
  PinOff,
  Star,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { CommentSection } from './comment-section'
import type { CommunityPost, ReactionType } from './types'

interface PostCardProps {
  post: CommunityPost
  currentUserId?: string | null
  userRole?: string | null
  busyPostId?: string | null
  onAddComment: (postId: string, comment: string) => Promise<void> | void
  onReaction: (postId: string, reaction: ReactionType) => Promise<void> | void
  onEdit?: (post: CommunityPost) => void
  onDelete?: (postId: string) => Promise<void> | void
  onReport?: (postId: string) => void | Promise<void>
  onPin?: (postId: string, pinned: boolean) => void | Promise<void>
  onModerate?: (postId: string, isHidden: boolean) => void | Promise<void>
}

const REACTIONS: Array<{ value: ReactionType; label: string; icon: typeof ThumbsUp; color: string }> = [
  { value: 'like', label: 'Like', icon: ThumbsUp, color: 'text-blue-500' },
  { value: 'love', label: 'Love', icon: Heart, color: 'text-red-500' },
  { value: 'support', label: 'Support', icon: Star, color: 'text-yellow-500' },
]

const formatDate = (date?: string | null) => {
  if (!date) return ''

  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

const formatPostType = (type: CommunityPost['type']) =>
  type.charAt(0).toUpperCase() + type.slice(1)

export function PostCard({
  post,
  currentUserId,
  userRole,
  busyPostId,
  onAddComment,
  onReaction,
  onEdit,
  onDelete,
  onReport,
  onPin,
  onModerate,
}: PostCardProps) {
  const [showComments, setShowComments] = useState(false)
  const activeReactions = new Set(post.reactions.mine || [])
  const isBusy = busyPostId === post._id
  const isAdmin = userRole === 'admin'
  const canEdit = Boolean(currentUserId && (isAdmin || post.author?._id === currentUserId))
  const canReport = Boolean(currentUserId && !isAdmin && post.author?._id !== currentUserId)

  return (
    <Card id={`community-post-${post._id}`} className="overflow-hidden border border-[#49513b]/30 bg-[#1a1c19]/90 shadow-2xl shadow-black/10 transition-shadow hover:shadow-md">
      {post.imageUrl && (
        <div className="relative bg-black/20">
          <img src={post.imageUrl} alt={post.title} className="h-64 w-full object-cover sm:h-72" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        </div>
      )}

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {formatPostType(post.type)}
              </Badge>
              {post.pinnedAt && (
                <Badge variant="outline" className="text-xs border-amber-500/30 bg-amber-500/10 text-amber-200">
                  Pinned
                </Badge>
              )}
              {post.isHidden && isAdmin && (
                <Badge variant="outline" className="text-xs border-sky-500/30 bg-sky-500/10 text-sky-200">
                  Hidden
                </Badge>
              )}
            </div>
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">{post.title}</h2>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {canEdit && onEdit && (
                <DropdownMenuItem onClick={() => onEdit(post)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit post
                </DropdownMenuItem>
              )}
              {canEdit && onDelete && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onDelete(post._id)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete post
                </DropdownMenuItem>
              )}
              {canReport && onReport && (
                <DropdownMenuItem onClick={() => onReport(post._id)}>
                  <Flag className="mr-2 h-4 w-4" />
                  Report post
                </DropdownMenuItem>
              )}
              {isAdmin && onPin && onModerate && (
                <>
                  {(canEdit || canReport) && <DropdownMenuSeparator />}
                  <DropdownMenuItem onClick={() => onPin(post._id, !post.pinnedAt)}>
                    {post.pinnedAt ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
                    {post.pinnedAt ? 'Unpin post' : 'Pin post'}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onModerate(post._id, !post.isHidden)}>
                    {post.isHidden ? <Users className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                    {post.isHidden ? 'Restore post' : 'Hide post'}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-0.5 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">{post.author?.displayName || 'Member'}</span>
            <span>•</span>
            <span>{formatDate(post.createdAt)}</span>
          </div>
          {post.locationName && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{post.locationName}</span>
            </div>
          )}
          {post.eventDate && (
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              <span>{formatDate(post.eventDate)}</span>
            </div>
          )}
        </div>

        <p className="whitespace-pre-line leading-relaxed text-foreground">{post.content}</p>

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="bg-muted text-muted-foreground text-xs"
              >
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        <Separator />

        <div className="flex flex-wrap items-center gap-2.5">
          {REACTIONS.map(({ value, label, icon: Icon, color }) => (
            <Button
              key={value}
              variant="ghost"
              size="sm"
              className={`flex items-center gap-1.5 px-2 transition-colors ${activeReactions.has(value) ? 'bg-[#52b788]/10 text-[#d8ffe9] hover:bg-[#52b788]/20 hover:text-[#ffffff]' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => onReaction(post._id, value)}
              disabled={isBusy}
              aria-label={label}
              aria-pressed={activeReactions.has(value)}
            >
              <Icon className={`h-4 w-4 ${color}`} />
              <span className="text-xs font-medium">{post.reactions.counts[value] || 0}</span>
            </Button>
          ))}

          <Button
            variant="ghost"
            size="sm"
            className="ml-auto flex items-center gap-1.5 px-2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowComments((current) => !current)}
          >
            <MessageCircle className="h-4 w-4" />
            <span className="text-xs font-medium">{post.commentCount}</span>
          </Button>
        </div>

        {post.reportCount > 0 && isAdmin && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Flag className="h-4 w-4 text-amber-500" />
            <span>{post.reportCount} reports</span>
          </div>
        )}

        {showComments && (
          <>
            <Separator />
            <CommentSection comments={post.comments} onAddComment={(comment) => onAddComment(post._id, comment)} />
          </>
        )}
      </div>
    </Card>
  )
}
