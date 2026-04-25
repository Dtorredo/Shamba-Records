'use client'

import { type FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/api'
import MapComponent from '@/components/MapComponent'
import '@uploadthing/react/styles.css'
import { UploadDropzone } from '@/utils/uploadthing'

const STAGES = ['Planted', 'Growing', 'Ready', 'Harvested']

type Field = {
  _id: string
  name: string
  cropType: string
  plantingDate: string
  currentStage: string
  computedStatus: 'Active' | 'At Risk' | 'Completed'
  assignedAgentId?: string | null
  riskFlags?: string[]
}

type FieldUpdate = {
  _id: string
  stage: string
  notes?: string
  imageUrl?: string
  createdAt?: string
  agent?: {
    email?: string
  } | null
}

export default function FieldAgentPage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()

  const [fields, setFields] = useState<Field[]>([])
  const [summary, setSummary] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingFieldId, setPendingFieldId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [noteByField, setNoteByField] = useState<Record<string, string>>({})
  const [latestUpdateByField, setLatestUpdateByField] = useState<Record<string, FieldUpdate | null>>({})
  const [historyField, setHistoryField] = useState<Field | null>(null)
  const [historyUpdates, setHistoryUpdates] = useState<FieldUpdate[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [updateFieldModal, setUpdateFieldModal] = useState<Field | null>(null)
  const [updateStage, setUpdateStage] = useState(STAGES[0])
  const [imageByField, setImageByField] = useState<Record<string, string>>({})
  const [updateUploadError, setUpdateUploadError] = useState('')
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)

  const fetchFieldUpdates = async (fieldId: string): Promise<FieldUpdate[]> => {
    const data = await fetchWithAuth(`/fields/${fieldId}/updates`)
    return Array.isArray(data) ? data : []
  }

  const openUpdateModal = (field: Field) => {
    setUpdateFieldModal(field)
    setUpdateStage(field.currentStage || STAGES[0])
    setUpdateUploadError('')
  }

  const submitUpdateFromModal = async () => {
    if (!updateFieldModal) return
    await updateField(updateFieldModal._id, updateStage)
    setUpdateFieldModal(null)
  }

  const loadLatestUpdates = async (fieldList: Field[]) => {
    const pairs = await Promise.all(
      fieldList.map(async (field) => {
        try {
          const updates = await fetchFieldUpdates(field._id)
          return [field._id, updates[0] || null] as const
        } catch {
          return [field._id, null] as const
        }
      })
    )
    setLatestUpdateByField(Object.fromEntries(pairs))
  }

  const openHistory = async (field: Field) => {
    setHistoryField(field)
    setHistoryLoading(true)
    setHistoryUpdates([])
    try {
      const updates = await fetchFieldUpdates(field._id)
      setHistoryUpdates(updates)
    } catch (err: any) {
      setMessage(err.message || 'Failed to load update history')
    } finally {
      setHistoryLoading(false)
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const [myFields, dashboardSummary] = await Promise.all([
        fetchWithAuth('/fields/my'),
        fetchWithAuth('/dashboard/summary'),
      ])
      const nextFields = Array.isArray(myFields) ? myFields : []
      setFields(nextFields)
      setSummary(dashboardSummary)
      await loadLatestUpdates(nextFields)
    } catch (err: any) {
      setMessage(err.message || 'Failed to load assigned fields')
      setLatestUpdateByField({})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login')
      } else if (user.role === 'admin') {
        router.push('/coordinator')
      } else {
        load()
      }
    }
  }, [user, isLoading, router])

  const isRoleBlocked = !isLoading && user?.role === 'admin'

  const updateField = async (fieldId: string, stage: string) => {
    setPendingFieldId(fieldId)
    setMessage('')
    try {
      await fetchWithAuth(`/fields/${fieldId}/updates`, {
        method: 'POST',
        body: JSON.stringify({
          stage,
          notes: noteByField[fieldId] || '',
          imageUrl: imageByField[fieldId] || '',
        }),
      })
      await load()
      setNoteByField((prev: Record<string, string>) => ({ ...prev, [fieldId]: '' }))
      setImageByField((prev: Record<string, string>) => ({ ...prev, [fieldId]: '' }))
      setMessage('Field update saved.')
    } catch (err: any) {
      setMessage(err.message || 'Failed to save update')
    } finally {
      setPendingFieldId(null)
    }
  }

  if (isLoading || !user || isRoleBlocked) {
    return (
      <div className="min-h-screen bg-[#0f110e] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#52b788]" />
      </div>
    )
  }

  return (
    <div className="h-screen bg-[#0f110e] text-[#e8eae7] overflow-hidden flex">
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="md:hidden fixed top-4 left-4 z-[200] p-2 bg-[#1a1c19] rounded-lg text-[#b8bfb1] hover:text-[#52b788]"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
      </button>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-[150] md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`w-[24rem] h-screen bg-[#121411] border-r border-[#49513b]/30 flex flex-col overflow-y-auto flex-shrink-0 fixed md:relative z-[160] transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <button onClick={() => setSidebarOpen(false)} className="md:hidden absolute top-4 right-4 p-2 text-[#b8bfb1] hover:text-[#e8eae7]">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="p-6 border-b border-[#49513b]/20">
          <h1 className="text-2xl font-bold">Field Agent Dashboard</h1>
          <p className="text-sm text-[#b8bfb1] mt-1">Track assigned fields and submit stage updates.</p>
          <button
            onClick={() => router.push('/')}
            className="text-xs text-[#52b788] mt-3 font-medium hover:text-[#7fd3a8]"
          >
            Homepage
          </button>
        </div>

        <section className="p-5 space-y-3 border-b border-[#49513b]/20">
          <p className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold">Quick Actions</p>
          <button
            onClick={load}
            className="w-full px-4 py-2.5 rounded-lg bg-[#1a1c19] border border-[#49513b]/40 text-sm hover:border-[#52b788]/40 hover:text-[#52b788] transition-colors"
          >
            Refresh Assigned Fields
          </button>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="w-full px-4 py-2.5 rounded-lg bg-[#1a1c19] border border-[#49513b]/40 text-sm hover:border-[#52b788]/40 hover:text-[#52b788] transition-colors"
          >
            Jump to Map Overview
          </button>
        </section>

        <section className="p-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#1a1c19] p-3 border border-[#49513b]/30">
            <p className="text-[10px] text-[#b8bfb1] uppercase">Total</p>
            <p className="text-xl font-bold">{summary?.totalFields || 0}</p>
          </div>
          <div className="rounded-xl bg-[#1a1c19] p-3 border border-[#49513b]/30">
            <p className="text-[10px] text-[#b8bfb1] uppercase">At Risk</p>
            <p className="text-xl font-bold">{summary?.statusBreakdown?.['At Risk'] || 0}</p>
          </div>
          <div className="rounded-xl bg-[#1a1c19] p-3 border border-[#49513b]/30">
            <p className="text-[10px] text-[#b8bfb1] uppercase">Done</p>
            <p className="text-xl font-bold">{summary?.statusBreakdown?.Completed || 0}</p>
          </div>
        </section>

        {message && (
          <section className="px-5 pb-3">
            <div className="rounded-lg border border-[#49513b]/30 bg-[#1a1c19] p-3 text-sm">{message}</div>
          </section>
        )}

        <section className="px-5 pb-6 space-y-3">
          {loading ? (
            <div className="rounded-xl bg-[#1a1c19] p-6 border border-[#49513b]/30 text-sm">Loading fields...</div>
          ) : fields.length === 0 ? (
            <div className="rounded-xl bg-[#1a1c19] p-6 border border-[#49513b]/30 text-sm">No fields assigned yet.</div>
          ) : (
            fields.map((field) => {
              const latestUpdate = latestUpdateByField[field._id]
              return (
              <article key={field._id} className="rounded-xl bg-[#1a1c19] p-4 border border-[#49513b]/30">
                <div className="mb-2">
                  <h2 className="font-semibold text-base">{field.name}</h2>
                  <p className="text-xs text-[#b8bfb1]">{field.cropType} · Planted {new Date(field.plantingDate).toLocaleDateString()}</p>
                  <p className="text-xs text-[#b8bfb1] mt-1">Status: <span className="text-[#e8eae7]">{field.computedStatus}</span></p>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => openUpdateModal(field)}
                    className="px-4 py-2 rounded bg-[#52b788] text-[#0f110e] font-semibold text-sm"
                  >
                    Update Progress
                  </button>
                </div>

                {field.riskFlags && field.riskFlags.length > 0 && (
                  <p className="text-xs text-[#e6a36d] mt-2">Risk flags: {field.riskFlags.join(', ')}</p>
                )}

                <div className="mt-3 rounded-lg bg-[#121411] border border-[#49513b]/30 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] uppercase tracking-wide text-[#b8bfb1]">Latest Update</p>
                    <button
                      onClick={() => openHistory(field)}
                      className="text-xs text-[#52b788] hover:text-[#7fd3a8]"
                    >
                      View History
                    </button>
                  </div>
                  {latestUpdate ? (
                    <>
                      <p className="text-xs text-[#e8eae7]">
                        Stage: {latestUpdate.stage || field.currentStage}
                        {' · '}
                        {latestUpdate.agent?.email || 'Unknown agent'}
                      </p>
                      <p className="text-xs text-[#b8bfb1]">
                        {latestUpdate.createdAt ? new Date(latestUpdate.createdAt).toLocaleString() : 'Unknown time'}
                      </p>
                      <p className="text-xs text-[#e8eae7]">
                        {latestUpdate.notes?.trim() ? latestUpdate.notes : 'No notes added for this update.'}
                      </p>
                      {latestUpdate.imageUrl ? (
                        <button onClick={() => setPreviewImageUrl(latestUpdate.imageUrl || null)} className="block w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={latestUpdate.imageUrl} alt="Latest field evidence" loading="lazy" className="w-full h-28 object-cover rounded mt-2 border border-[#49513b]/30" />
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-xs text-[#b8bfb1]">No updates saved yet.</p>
                  )}
                </div>
              </article>
              )
            })
          )}
        </section>

        <div className="mt-auto p-5 border-t border-[#49513b]/20">
          <button
            onClick={logout}
            className="w-full px-4 py-2.5 rounded-lg bg-[#1a1c19] border border-[#ff6b6b]/30 text-[#ff6b6b] text-sm hover:bg-[#ff6b6b]/10 transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 relative bg-[#0f110e]">
        <div className="absolute inset-0 z-0">
          <MapComponent className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-transparent to-[#0f110e]/30 pointer-events-none z-10" />

        <div className="absolute bottom-6 right-6 z-20 rounded-xl bg-[#1a1c19]/80 backdrop-blur-md border border-[#49513b]/40 px-4 py-3">
          <h2 className="font-semibold">Field Monitoring Map</h2>
          <p className="text-xs text-[#b8bfb1]">Live field pins and status overview</p>
        </div>
      </main>

      {historyField && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <button
            onClick={() => setHistoryField(null)}
            className="absolute inset-0 bg-black/60"
            aria-label="Close update history"
          />
          <div className="relative w-full max-w-xl max-h-[80vh] overflow-y-auto rounded-lg bg-[#151a16] border border-[#334137] shadow-2xl p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold">Update History</h2>
                <p className="text-xs text-[#b8bfb1] mt-1">{historyField.name}</p>
              </div>
              <button
                onClick={() => setHistoryField(null)}
                className="text-xs px-3 py-1 rounded border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#e8eae7]"
              >
                Close
              </button>
            </div>

            {historyLoading ? (
              <p className="text-sm text-[#b8bfb1]">Loading history...</p>
            ) : historyUpdates.length === 0 ? (
              <p className="text-sm text-[#b8bfb1]">No updates found for this field yet.</p>
            ) : (
              <div className="space-y-3">
                {historyUpdates.map((item) => (
                  <article key={item._id} className="rounded-lg bg-[#1a1c19] border border-[#49513b]/30 p-3">
                    <p className="text-sm text-[#e8eae7] font-medium">{item.stage || 'Stage not set'}</p>
                    <p className="text-xs text-[#b8bfb1] mt-1">{item.agent?.email || 'Unknown agent'} · {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Unknown time'}</p>
                    <p className="text-sm text-[#e8eae7] mt-2">{item.notes?.trim() ? item.notes : 'No notes provided.'}</p>
                    {item.imageUrl ? (
                      <button onClick={() => setPreviewImageUrl(item.imageUrl || null)} className="block w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.imageUrl} alt="Field update evidence" loading="lazy" className="w-full h-36 object-cover rounded mt-2 border border-[#49513b]/30" />
                      </button>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {previewImageUrl && (
        <div className="fixed inset-0 z-[280] flex items-center justify-center p-4">
          <button
            onClick={() => setPreviewImageUrl(null)}
            className="absolute inset-0 bg-black/80"
            aria-label="Close image preview"
          />
          <div className="relative max-w-5xl w-full">
            <button
              onClick={() => setPreviewImageUrl(null)}
              className="absolute -top-10 right-0 text-white/90 hover:text-white text-sm"
            >
              Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewImageUrl} alt="Field evidence preview" loading="lazy" className="w-full max-h-[85vh] object-contain rounded-xl" />
          </div>
        </div>
      )}

      {updateFieldModal && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
          <button
            onClick={() => setUpdateFieldModal(null)}
            className="absolute inset-0 bg-black/60"
            aria-label="Close update modal"
          />
          <div className="relative w-full max-w-2xl rounded-xl bg-[#151a16] border border-[#334137] shadow-2xl p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold">Update Field Progress</h2>
                <p className="text-xs text-[#b8bfb1] mt-1">{updateFieldModal.name} · {updateFieldModal.cropType}</p>
              </div>
              <button
                onClick={() => setUpdateFieldModal(null)}
                className="text-xs px-3 py-1 rounded border border-[#49513b]/40 text-[#b8bfb1] hover:text-[#e8eae7]"
              >
                Close
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-[#b8bfb1]">Stage</label>
                <select
                  className="mt-1 w-full bg-[#121411] border border-[#49513b]/40 rounded px-3 py-2 text-sm"
                  value={updateStage}
                  onChange={(e) => setUpdateStage(e.target.value)}
                >
                  {STAGES.map((stage) => (
                    <option key={stage} value={stage}>{stage}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#b8bfb1]">Notes</label>
                <textarea
                  rows={5}
                  value={noteByField[updateFieldModal._id] || ''}
                  onChange={(e) => {
                    const nextValue = e.currentTarget.value
                    setNoteByField((prev: Record<string, string>) => ({ ...prev, [updateFieldModal._id]: nextValue }))
                  }}
                  placeholder="Add detailed observations (space reserved for image upload next)..."
                  className="mt-1 w-full bg-[#121411] border border-[#49513b]/40 rounded px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-[#b8bfb1] block mb-2">Photo Evidence (Optional)</label>
                {imageByField[updateFieldModal._id] ? (
                  <div className="rounded border border-[#49513b]/40 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageByField[updateFieldModal._id]} alt="Update evidence preview" className="w-full h-40 object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageByField((prev) => ({ ...prev, [updateFieldModal._id]: '' }))}
                      className="w-full py-2 text-xs border-t border-[#49513b]/40 text-[#b8bfb1] hover:text-[#e8eae7]"
                    >
                      Remove Image
                    </button>
                  </div>
                ) : (
                  <UploadDropzone
                    endpoint="imageUploader"
                    onUploadBegin={() => {
                      setUpdateUploadError('')
                    }}
                    onClientUploadComplete={(res: any) => {
                      if (res?.length > 0) {
                        setImageByField((prev) => ({ ...prev, [updateFieldModal._id]: res[0].url }))
                      }
                    }}
                    onUploadError={(error: Error) => {
                      setUpdateUploadError(error.message)
                    }}
                    appearance={{
                      button: 'bg-[#52b788] text-[#0f110e] text-[11px] px-3 py-1.5 mt-2',
                      container:
                        'w-full border-2 border-dashed border-[#49513b]/50 rounded-lg flex flex-col items-center justify-center hover:border-[#52b788]/70 hover:bg-[#1a1c19] transition-all cursor-pointer bg-[#121411] min-h-28',
                      label: 'text-[#b8bfb1] text-[11px] hover:text-[#52b788] transition-colors',
                      allowedContent: 'text-[10px] text-[#95a091]',
                    }}
                  />
                )}
                {updateUploadError ? <p className="mt-2 text-xs text-[#ff8f8f]">{updateUploadError}</p> : null}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setUpdateFieldModal(null)}
                  className="px-4 py-2 rounded border border-[#49513b]/40 text-[#b8bfb1] text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={submitUpdateFromModal}
                  disabled={pendingFieldId === updateFieldModal._id}
                  className="px-4 py-2 rounded bg-[#52b788] text-[#0f110e] font-semibold text-sm disabled:opacity-60"
                >
                  {pendingFieldId === updateFieldModal._id ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
