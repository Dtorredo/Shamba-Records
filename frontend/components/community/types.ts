export type ReactionType = 'like' | 'love' | 'support'
export type ReportReason = 'spam' | 'harassment' | 'misinformation' | 'other'
export type CommunityPostType = 'update' | 'question' | 'event' | 'coordination'

export const COMMUNITY_POST_TYPES: Array<{ value: CommunityPostType; label: string }> = [
  { value: 'update', label: 'Update' },
  { value: 'question', label: 'Question' },
  { value: 'event', label: 'Event' },
  { value: 'coordination', label: 'Coordination' },
]

export interface CommunityUser {
  _id: string
  email: string
  displayName: string
  role: string
}

export interface CommunityComment {
  _id: string
  content: string
  parentComment: string | null
  author: CommunityUser | null
  createdAt: string
  updatedAt: string
}

export interface CommunityReport {
  _id: string
  user: CommunityUser | null
  reason: ReportReason
  details: string
  createdAt: string
  updatedAt: string
}

export interface CommunityPost {
  _id: string
  title: string
  content: string
  project: string
  type: CommunityPostType
  imageUrl?: string
  locationName?: string
  eventDate?: string | null
  tags: string[]
  author: CommunityUser | null
  comments: CommunityComment[]
  commentCount: number
  reactions: {
    counts: Record<ReactionType, number>
    total: number
    mine: ReactionType[]
  }
  reportCount: number
  reports: CommunityReport[]
  isHidden: boolean
  pinnedAt: string | null
  pinnedBy: CommunityUser | null
  createdAt: string
  updatedAt: string
}

export interface CommunityPostInput {
  title: string
  content: string
  type: CommunityPostType
  locationName: string
  eventDate: string
  tags: string[]
  imageUrl: string
}
