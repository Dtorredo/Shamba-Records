'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarDays, ImagePlus, Loader2, X } from 'lucide-react'

import '@uploadthing/react/styles.css'

import { UploadDropzone } from '@/utils/uploadthing'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import {
  COMMUNITY_POST_TYPES,
  type CommunityPost,
  type CommunityPostInput,
} from './types'

interface CreatePostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (postData: CommunityPostInput) => Promise<void> | void
  editData?: CommunityPost | null
  loading?: boolean
}

const emptyForm: CommunityPostInput = {
  title: '',
  content: '',
  type: 'coordination',
  locationName: '',
  eventDate: '',
  tags: [],
  imageUrl: '',
}

export function CreatePostModal({
  open,
  onOpenChange,
  onSubmit,
  editData,
  loading = false,
}: CreatePostModalProps) {
  const [form, setForm] = useState<CommunityPostInput>(emptyForm)
  const [tagInput, setTagInput] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [eventDateOpen, setEventDateOpen] = useState(false)

  const isEditing = Boolean(editData)

  useEffect(() => {
    if (!open) return

    if (editData) {
      setForm({
        title: editData.title,
        content: editData.content,
        type: editData.type,
        locationName: editData.locationName || '',
        eventDate: editData.eventDate ? editData.eventDate.slice(0, 10) : '',
        tags: editData.tags || [],
        imageUrl: editData.imageUrl || '',
      })
    } else {
      setForm(emptyForm)
    }

    setTagInput('')
    setUploadError('')
    setIsUploadingImage(false)
    setEventDateOpen(false)
  }, [editData, open])

  const canSubmit = useMemo(
    () => Boolean(form.title.trim() && form.content.trim() && !loading && !isUploadingImage),
    [form.content, form.title, isUploadingImage, loading],
  )

  const handleChange = (field: keyof CommunityPostInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const selectedEventDate = form.eventDate ? new Date(`${form.eventDate}T00:00:00`) : undefined

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date)

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase()
    if (!tag) return

    setForm((current) => {
      if (current.tags.includes(tag)) {
        return current
      }

      return { ...current, tags: [...current.tags, tag] }
    })
    setTagInput('')
  }

  const handleRemoveTag = (tag: string) => {
    setForm((current) => ({
      ...current,
      tags: current.tags.filter((currentTag) => currentTag !== tag),
    }))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return

    await onSubmit({
      ...form,
      title: form.title.trim(),
      content: form.content.trim(),
      locationName: form.locationName.trim(),
      tags: form.tags.map((tag) => tag.trim()).filter(Boolean),
    })
  }

  if (!open) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="!top-1/2 !left-1/2 !-translate-x-1/2 !-translate-y-1/2 w-[min(42rem,calc(100vw-2rem))] max-h-[90vh] overflow-hidden flex flex-col rounded-[2rem] border border-[#49513b]/50 bg-[#1a1c19] p-0 text-[#e8eae7] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#52b788]">New post</p>
            <DialogTitle className="text-lg font-bold text-white">
              {isEditing ? 'Edit post' : 'Share an update'}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#b8bfb1]">
              {isEditing ? 'Update your community post and publish the changes.' : 'Share photos, ask for help, or organize a planting moment.'}
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#49513b]/40 bg-[#121411] text-[#b8bfb1] hover:text-white"
            aria-label="Close composer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[calc(90vh-72px)] overflow-y-auto p-5 sm:p-6 space-y-4">
          <div>
            <Label htmlFor="title" className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
              Post title
            </Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Community planting day in Kisangani"
              className="border-[#49513b]/60 bg-[#121411] text-[#e8eae7] placeholder:text-[#49513b]"
            />
          </div>

          <div>
            <Label htmlFor="content" className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
              What’s happening?
            </Label>
            <Textarea
              id="content"
              rows={5}
              value={form.content}
              onChange={(e) => handleChange('content', e.target.value)}
              className="resize-none border-[#49513b]/60 bg-[#121411] text-[#e8eae7] placeholder:text-[#49513b]"
            />
          </div>

          <div>
            <Label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
              Post type
            </Label>
            <Select value={form.type} onValueChange={(value) => handleChange('type', value as CommunityPostInput['type'])}>
              <SelectTrigger className="w-full border-[#49513b]/60 bg-[#121411] text-[#e8eae7]">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent className="border-[#49513b]/60 bg-[#121411] text-[#e8eae7] shadow-2xl">
                {COMMUNITY_POST_TYPES.map((postType) => (
                  <SelectItem key={postType.value} value={postType.value}>
                    {postType.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="locationName" className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
                Location / meeting point
              </Label>
              <Input
                id="locationName"
                value={form.locationName}
                onChange={(e) => handleChange('locationName', e.target.value)}
                className="border-[#49513b]/60 bg-[#121411] text-[#e8eae7]"
              />
            </div>
            <div>
              <Label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
                Event date
              </Label>
              <Popover open={eventDateOpen} onOpenChange={setEventDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start border-[#49513b]/60 bg-[#121411] text-[#e8eae7] hover:bg-[#1f221d]"
                  >
                    <CalendarDays className="h-4 w-4" />
                    {selectedEventDate ? formatDate(selectedEventDate) : 'Select a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto border-[#49513b]/60 bg-[#121411] p-0 text-[#e8eae7] shadow-2xl" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedEventDate}
                    onSelect={(date) => {
                      setForm((current) => ({
                        ...current,
                        eventDate: date ? date.toISOString().slice(0, 10) : '',
                      }))
                      setEventDateOpen(false)
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div>
            <Label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">
              Tags
            </Label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add tags..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                className="border-[#49513b]/60 bg-[#121411] text-[#e8eae7] placeholder:text-[#49513b]"
              />
              <Button type="button" variant="outline" onClick={handleAddTag} disabled={!tagInput.trim()}>
                Add
              </Button>
            </div>

            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-3">
                {form.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center gap-2">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-destructive"
                      aria-label={`Remove ${tag}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4">
            <div className="mb-3 flex items-center gap-2">
              <ImagePlus className="h-4 w-4 text-[#52b788]" />
              <p className="text-xs font-bold uppercase tracking-widest text-[#b8bfb1]">Community photo</p>
            </div>

            {form.imageUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#49513b]/40">
                <img src={form.imageUrl} alt="Community post preview" className="h-48 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleChange('imageUrl', '')}
                  className="absolute right-3 top-3 rounded-full bg-black/70 p-2 text-white hover:bg-black"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <UploadDropzone
                endpoint="imageUploader"
                onUploadBegin={() => {
                  setIsUploadingImage(true)
                  setUploadError('')
                }}
                onClientUploadComplete={(res: any) => {
                  if (res?.length > 0) {
                    handleChange('imageUrl', res[0].url)
                    setUploadError('')
                  }
                  setIsUploadingImage(false)
                }}
                onUploadError={(error: Error) => {
                  setUploadError(error.message)
                  setIsUploadingImage(false)
                }}
                appearance={{
                  button: 'bg-[#52b788] text-white text-xs px-4 py-2 mt-2',
                  container:
                    'w-full border-2 border-dashed border-[#49513b]/50 rounded-2xl flex flex-col items-center justify-center hover:border-[#52b788]/50 hover:bg-[#1a1c19] transition-all cursor-pointer bg-[#1a1c19] min-h-32',
                  label: 'text-[#b8bfb1] text-xs hover:text-[#52b788] transition-colors',
                  allowedContent: 'text-[10px] text-[#49513b]',
                }}
              />
            )}

            {uploadError && <p className="mt-3 text-sm text-red-300">{uploadError}</p>}
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="sm:flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit} className="sm:flex-1">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEditing ? 'Saving...' : 'Publishing...'}
                </>
              ) : isUploadingImage ? (
                'Uploading image...'
              ) : (
                isEditing ? 'Save changes' : 'Publish post'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
