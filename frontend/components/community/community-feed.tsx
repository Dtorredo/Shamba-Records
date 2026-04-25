'use client'

import { PostCard } from './post-card'
import type { CommunityPost, ReactionType } from './types'

interface CommunityFeedProps {
  posts: CommunityPost[]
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

export function CommunityFeed({
  posts,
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
}: CommunityFeedProps) {
  return (
    <div className="space-y-6">
      {posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          currentUserId={currentUserId}
          userRole={userRole}
          busyPostId={busyPostId}
          onAddComment={onAddComment}
          onReaction={onReaction}
          onEdit={onEdit}
          onDelete={onDelete}
          onReport={onReport}
          onPin={onPin}
          onModerate={onModerate}
        />
      ))}
    </div>
  )
}
