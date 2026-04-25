'use client'

import { type ChangeEvent, useState, useEffect } from 'react'
import { CheckCircle2, Leaf, Loader2, X } from 'lucide-react'
import { fetchWithAuth } from '@/lib/api'


interface SubmissionModalProps {
  open: boolean
  onClose: () => void
  editData?: any
}

export default function SubmissionModal({ open, onClose, editData }: SubmissionModalProps) {
  const [form, setForm] = useState({
    name: '',
    cropType: '',
    plantingDate: '',
    currentStage: 'Planted',
    notes: '',
    assignedAgentId: '',
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }))

  useEffect(() => {
    if (editData && open) {
      setForm({
        name: editData.name || '',
        cropType: editData.cropType || '',
        plantingDate: editData.plantingDate ? new Date(editData.plantingDate).toISOString().slice(0, 10) : '',
        currentStage: editData.currentStage || 'Planted',
        notes: editData.notes || '',
        assignedAgentId: editData.assignedAgentId || '',
      })
    } else if (open && !editData) {
      setForm({ name: '', cropType: '', plantingDate: '', currentStage: 'Planted', notes: '', assignedAgentId: '' })
    }
  }, [editData, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      const url = editData ? `/fields/${editData._id}/updates` : '/fields'
      const method = 'POST'

      const payload = editData
        ? {
            stage: form.currentStage,
            notes: form.notes,
          }
        : {
            name: form.name,
            cropType: form.cropType,
            plantingDate: form.plantingDate,
            currentStage: form.currentStage,
            assignedAgentId: form.assignedAgentId || null,
          }

      await fetchWithAuth(url, {
        method,
        body: JSON.stringify(payload),
      })
      
      setSuccess(true)
      setTimeout(() => {
        setSuccess(false)
        onClose()
      }, 3000)
    } catch (err) {
      console.error(err)
      alert('Failed to save field record.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#1a1c19] border border-[#49513b]/50 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-[#49513b]/30">
          <div>
            <h2 className="text-xl font-bold text-[#e8eae7]">{editData ? 'Update Field Stage' : 'Create Field'}</h2>
            <p className="text-[#b8bfb1] text-xs mt-0.5">{editData ? 'Record latest field progress and notes' : 'Add a new field for monitoring'}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#121411] flex items-center justify-center text-[#b8bfb1] hover:text-[#e8eae7] hover:bg-[#26291f] transition-all"
          >
            <X className="text-base" />
          </button>
        </div>

        {success ? (
          <div className="p-12 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#52b788]/20 flex items-center justify-center">
              <CheckCircle2 className="text-[#52b788] text-4xl" />
            </div>
            <h3 className="text-lg font-bold text-[#e8eae7]">{editData ? 'Field updated!' : 'Field created!'}</h3>
            <p className="text-[#b8bfb1] text-sm">{editData ? 'Field progress has been saved.' : 'The field is now available for monitoring workflows.'}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
              <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                  Field Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => update('name', e.target.value)}
                  placeholder="e.g. North Plot A"
                  className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm"
                />
              </div>

              <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                  Crop Type
                </label>
                <input
                  type="text"
                  required
                  value={form.cropType}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => update('cropType', e.target.value)}
                  placeholder="e.g. Maize"
                  className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm"
                />
              </div>

              <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                  Planting Date
                </label>
                <input
                  type="date"
                  required={!editData}
                  value={form.plantingDate}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => update('plantingDate', e.target.value)}
                  className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm"
                />
              </div>

              <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                  Current Stage
                </label>
                <select
                  value={form.currentStage}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => update('currentStage', e.target.value)}
                  className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm"
                >
                  <option value="Planted">Planted</option>
                  <option value="Growing">Growing</option>
                  <option value="Ready">Ready</option>
                  <option value="Harvested">Harvested</option>
                </select>
              </div>

              {!editData && (
                <div className="md:col-span-2 rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                  <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                    Assigned Agent ID <span className="normal-case text-[#49513b] font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.assignedAgentId}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => update('assignedAgentId', e.target.value)}
                    placeholder="Paste a field agent user id"
                    className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm"
                  />
                </div>
              )}

              <div className="md:col-span-2 rounded-2xl border border-[#49513b]/40 bg-[#121411]/70 p-4 md:p-5">
                <label className="block text-xs font-bold tracking-widest uppercase text-[#b8bfb1] mb-2">
                  Notes {editData ? '(required for update)' : '(optional)'}
                </label>
                <textarea
                  rows={3}
                  required={Boolean(editData)}
                  value={form.notes}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => update('notes', e.target.value)}
                  placeholder="Latest field observations..."
                  className="w-full px-4 py-3 bg-[#1a1c19] border border-[#49513b]/60 rounded-xl text-[#e8eae7] placeholder:text-[#49513b] focus:outline-none focus:ring-2 focus:ring-[#52b788]/40 transition-all text-sm resize-none"
                />
              </div>

              <div className="md:col-span-2 flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl border border-[#49513b]/60 text-[#b8bfb1] font-medium text-sm hover:bg-[#26291f] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-br from-[#52b788] to-[#2d6a4f] text-white font-bold text-sm shadow-lg shadow-[#52b788]/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin text-base" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Leaf className="text-base" />
                      {editData ? 'Save Update' : 'Create Field'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
