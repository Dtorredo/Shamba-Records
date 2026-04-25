'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Bell,
  ClipboardList,
  CircleHelp,
  Loader2,
  LogOut,
  Map,
  MapPin,
  MoreVertical,
  Plus,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/api'
import MapComponent from '@/components/MapComponent'
import '@uploadthing/react/styles.css'
import { UploadDropzone } from '@/utils/uploadthing'

const STAGES = ['Planted', 'Growing', 'Ready', 'Harvested']

type Agent = {
  _id: string
  email: string
  role: string
  createdAt?: string
}

type Field = {
  _id: string
  name: string
  cropType: string
  plantingDate: string
  currentStage: string
  computedStatus: 'Active' | 'At Risk' | 'Completed'
  imageUrl?: string
  assignedAgentId?: string | null
  assignedAgent?: Agent | null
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

export default function CoordinatorPage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()

  const [fields, setFields] = useState<Field[]>([])
  const [agents, setAgents] = useState<Agent[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [message, setMessage] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<'records' | 'map' | 'agents'>('records')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [allUsers, setAllUsers] = useState<Agent[]>([])
  const [userActionLoadingId, setUserActionLoadingId] = useState<string | null>(null)
  const [latestUpdateByField, setLatestUpdateByField] = useState<Record<string, FieldUpdate | null>>({})
  const [historyField, setHistoryField] = useState<Field | null>(null)
  const [historyUpdates, setHistoryUpdates] = useState<FieldUpdate[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)
  const [form, setForm] = useState({
    latitude: '',
    longitude: '',
    name: '',
    cropType: '',
    plantingDate: '',
    currentStage: 'Planted',
    landSize: '',
    notes: '',
    imageUrl: '',
    assignedAgentId: '',
  })

  const fetchFieldUpdates = async (fieldId: string): Promise<FieldUpdate[]> => {
    const data = await fetchWithAuth(`/fields/${fieldId}/updates`)
    return Array.isArray(data) ? data : []
  }

  const toggleUserRole = async (targetUser: Agent) => {
    if (targetUser._id === user?._id) {
      setMessage('You cannot change your own role.')
      return
    }

    const nextRole = targetUser.role === 'admin' ? 'field_agent' : 'admin'
    setUserActionLoadingId(targetUser._id)
    setMessage('')
    try {
      await fetchWithAuth(`/auth/users/${targetUser._id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      })
      await load()
      setMessage(`User role updated to ${nextRole}.`)
    } catch (err: any) {
      setMessage(err.message || 'Failed to update user role')
    } finally {
      setUserActionLoadingId(null)
    }
  }

  const deleteUser = async (targetUser: Agent) => {
    if (targetUser._id === user?._id) {
      setMessage('You cannot delete your own account.')
      return
    }

    const confirmed = window.confirm(`Delete ${targetUser.email}? This will permanently remove this user.`)
    if (!confirmed) return

    setUserActionLoadingId(targetUser._id)
    setMessage('')
    try {
      await fetchWithAuth(`/auth/users/${targetUser._id}`, {
        method: 'DELETE',
      })
      await load()
      setMessage('User deleted successfully.')
    } catch (err: any) {
      setMessage(err.message || 'Failed to delete user')
    } finally {
      setUserActionLoadingId(null)
    }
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
      const [fieldsData, usersData, dashboardSummary] = await Promise.all([
        fetchWithAuth('/fields'),
        fetchWithAuth('/auth/users'),
        fetchWithAuth('/dashboard/summary'),
      ])
      const nextFields = Array.isArray(fieldsData) ? fieldsData : []
      setFields(nextFields)
      const nextUsers = Array.isArray(usersData) ? usersData : []
      setAllUsers(nextUsers)
      const availableAgents = nextUsers.filter((u: any) => ['field_agent', 'user'].includes(u.role))
      setAgents(availableAgents)
      setSummary(dashboardSummary)
      await loadLatestUpdates(nextFields)
    } catch (err: any) {
      setMessage(err.message || 'Failed to load coordinator data')
      setLatestUpdateByField({})
    } finally {
      setLoading(false)
    }
  }

  const detectLocation = () => {
    if (!navigator.geolocation) return
    setDetecting(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }))
        setDetecting(false)
      },
      () => setDetecting(false)
    )
  }

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login')
      } else if (user.role !== 'admin') {
        router.push('/field-agent')
      } else {
        load()
      }
    }
  }, [user, isLoading, router])

  const isRoleBlocked = !isLoading && user?.role !== undefined && user.role !== 'admin'

  const filteredFields = fields.filter((field) => {
    const query = searchTerm.trim().toLowerCase()
    const matchesSearch = !query
      || field.name.toLowerCase().includes(query)
      || field.cropType.toLowerCase().includes(query)
      || field.assignedAgent?.email?.toLowerCase().includes(query)

    const matchesStatus = statusFilter === 'All Statuses' || field.computedStatus === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusChip = (status: Field['computedStatus']) => {
    if (status === 'At Risk') {
      return 'bg-[#ffe8e5] text-[#9b4338] border border-[#f0b9b1]'
    }
    if (status === 'Completed') {
      return 'bg-[#eef4d6] text-[#4f5f20] border border-[#d7e3b0]'
    }
    return 'bg-[#e8f5ee] text-[#1f5f45] border border-[#bfe1cf]'
  }

  const createField = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      await fetchWithAuth('/fields', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          assignedAgentId: form.assignedAgentId || null,
        }),
      })
      setForm({ latitude: '', longitude: '', name: '', cropType: '', plantingDate: '', currentStage: 'Planted', landSize: '', notes: '', imageUrl: '', assignedAgentId: '' })
      await load()
      setCreateModalOpen(false)
      setMessage('Field created successfully.')
    } catch (err: any) {
      setMessage(err.message || 'Failed to create field')
    } finally {
      setSaving(false)
    }
  }

  const assignField = async (fieldId: string, assignedAgentId: string) => {
    setMessage('')
    try {
      await fetchWithAuth(`/fields/${fieldId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedAgentId }),
      })
      await load()
      setMessage('Field assignment updated.')
    } catch (err: any) {
      setMessage(err.message || 'Failed to assign field')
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
    <div className="h-screen bg-[#f8f9fa] text-[#191c1d] overflow-hidden flex">
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="md:hidden fixed top-4 left-4 z-[200] p-2 bg-white rounded-lg border border-[#d8ddda] text-[#414844]"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
      </button>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-[150] md:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`w-64 h-screen bg-white border-r border-[#e2e6e3] flex flex-col overflow-y-auto fixed left-0 top-0 z-[160] transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-5 border-b border-[#e2e6e3]">
          <h1 className="text-lg font-black text-[#012d1d]">Coordinator Hub</h1>
          <p className="text-xs text-[#6f7873]">Field Operations</p>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="mt-4 mx-auto w-10 h-10 rounded-full bg-[#1b4332] text-white flex items-center justify-center hover:opacity-90"
            aria-label="Create new field"
          >
            <Plus size={18} />
          </button>
        </div>

        <nav className="px-3 py-3 space-y-1">
          <button onClick={() => setActiveSection('records')} className={`w-full flex items-center gap-3 p-3 ${activeSection === 'records' ? 'bg-[#eaf3ed] text-[#012d1d] border-r-4 border-[#1b4332]' : 'text-[#5c6661] hover:bg-[#f4f6f5]'}`}><ClipboardList size={16} />Field Records</button>
          <button onClick={() => setActiveSection('map')} className={`w-full flex items-center gap-3 p-3 ${activeSection === 'map' ? 'bg-[#eaf3ed] text-[#012d1d] border-r-4 border-[#1b4332]' : 'text-[#5c6661] hover:bg-[#f4f6f5]'}`}><Map size={16} />Field Map</button>
          <button onClick={() => setActiveSection('agents')} className={`w-full flex items-center gap-3 p-3 ${activeSection === 'agents' ? 'bg-[#eaf3ed] text-[#012d1d] border-r-4 border-[#1b4332]' : 'text-[#5c6661] hover:bg-[#f4f6f5]'}`}><Users size={16} />Agents</button>
        </nav>

        <section className="px-4 pt-4 space-y-2 mt-auto">
          <div className="rounded-xl border border-[#d9dfdb] bg-white p-3 shadow-sm">
            <p className="text-[10px] uppercase font-bold tracking-wider text-[#717973]">Total Fields</p>
            <div className="flex items-end justify-between mt-1">
              <p className="text-xl font-bold text-[#012d1d]">{summary?.totalFields || 0}</p>
              <span className="text-[10px] font-bold text-[#2f8f5b] inline-flex items-center gap-1"><TrendingUp size={11} />Live</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#f1cbc5] bg-white p-3 shadow-sm">
            <p className="text-[10px] uppercase font-bold tracking-wider text-[#717973]">At Risk</p>
            <div className="flex items-end justify-between mt-1">
              <p className="text-xl font-bold text-[#9b4338]">{summary?.statusBreakdown?.['At Risk'] || 0}</p>
              <span className="text-[10px] font-bold text-[#9b4338] inline-flex items-center gap-1"><AlertTriangle size={11} />High</span>
            </div>
          </div>
        </section>

        <div className="px-4 py-4 border-t border-[#e2e6e3] mt-4 space-y-1">
          <button onClick={logout} className="w-full inline-flex items-center gap-2 px-2 py-2 text-xs text-[#5c6661] hover:text-[#9b4338]"><LogOut size={15} />Logout</button>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 h-full flex flex-col overflow-hidden">
        <header className="h-16 border-b border-[#e2e6e3] bg-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-[#012d1d]">
              {activeSection === 'records' ? 'Field Records' : activeSection === 'map' ? 'Field Map' : 'Agents'}
            </h2>
            <div className="rounded-full border border-[#d9dfdb] bg-[#f3f5f4] px-3 py-1 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2f8f5b] animate-pulse" />
              <span className="text-[11px] font-bold text-[#6f7873]">Live Sync Enabled</span>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3">
            <div className="relative w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#717973]" />
              <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search fields or agents..." className="w-full pl-9 pr-4 py-2 rounded-full border border-[#d8ddda] bg-[#f5f6f6] text-sm focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20" />
            </div>
            <button className="p-2 rounded-full hover:bg-[#f3f5f4] relative"><Bell size={16} /><span className="w-2 h-2 rounded-full bg-[#9b4338] absolute top-2 right-2" /></button>
            <button className="p-2 rounded-full hover:bg-[#f3f5f4]"><CircleHelp size={16} /></button>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-6 overflow-hidden flex flex-col gap-4">
          {message && <div className="rounded-xl border border-[#d8ddda] bg-white px-4 py-3 text-sm text-[#414844]">{message}</div>}

          {activeSection === 'records' && (
            <section className="w-full flex flex-col gap-4 overflow-hidden h-full">
              <h3 className="text-lg font-bold text-center">Field Records</h3>
              <div className="flex items-center justify-end gap-2">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs rounded-lg border border-[#d8ddda] bg-white px-3 py-1.5">
                  <option>All Statuses</option>
                  <option>Active</option>
                  <option>At Risk</option>
                  <option>Completed</option>
                </select>
                <button onClick={load} className="px-3 py-1.5 text-xs rounded-lg border border-[#d8ddda] bg-white hover:bg-[#f6f8f7]">Refresh</button>
              </div>

              <div className="bg-white rounded-xl border border-[#d8ddda] shadow-sm overflow-hidden flex flex-col flex-1">
                <div className="overflow-auto">
                  <table className="w-full text-left text-xs min-w-[760px]">
                    <thead className="bg-[#f4f6f5] border-b border-[#e2e6e3] sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Field / Crop</th>
                        <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Stage</th>
                        <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Agent</th>
                        <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Latest Update</th>
                        <th className="px-4 py-3 uppercase tracking-wider text-[#717973] text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef1ef]">
                      {loading ? (
                        <tr><td className="px-4 py-4" colSpan={5}>Loading...</td></tr>
                      ) : filteredFields.length === 0 ? (
                        <tr><td className="px-4 py-4" colSpan={5}>No fields match current filters.</td></tr>
                      ) : (
                        filteredFields.map((field) => (
                          <tr key={field._id} className="hover:bg-[#f8faf9] align-top">
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#e6ece8] border border-[#d8ddda]">
                                  {field.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={field.imageUrl} alt={field.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#7a847f]">🌾</div>
                                  )}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-[#012d1d]">{field.name}</p>
                                  <p className="text-[11px] text-[#6f7873]">{field.cropType}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4"><span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold ${getStatusChip(field.computedStatus)}`}>{field.currentStage}</span></td>
                            <td className="px-4 py-4">
                              <select value={field.assignedAgentId || ''} onChange={(e) => assignField(field._id, e.target.value)} className="w-full rounded-lg border border-[#d8ddda] bg-white px-2 py-1.5">
                                <option value="">Unassigned</option>
                                {agents.map((agent) => <option key={agent._id} value={agent._id}>{agent.email}</option>)}
                              </select>
                            </td>
                            <td className="px-4 py-4">
                              {latestUpdateByField[field._id] ? (
                                <div className="max-w-[220px]">
                                  <p className="text-xs italic text-[#414844] line-clamp-1">&quot;{latestUpdateByField[field._id]?.notes?.trim() || 'No notes provided.'}&quot;</p>
                                  {latestUpdateByField[field._id]?.imageUrl ? (
                                    <button
                                      onClick={() => setPreviewImageUrl(latestUpdateByField[field._id]?.imageUrl || null)}
                                      className="block w-full"
                                    >
                                      <img src={latestUpdateByField[field._id]?.imageUrl} alt="Latest update evidence" loading="lazy" className="w-full h-14 object-cover rounded mt-1 border border-[#d8ddda]" />
                                    </button>
                                  ) : null}
                                  <button onClick={() => openHistory(field)} className="text-[10px] font-bold text-[#1b4332] hover:underline">View History</button>
                                </div>
                              ) : (
                                <button onClick={() => openHistory(field)} className="text-[10px] font-bold text-[#1b4332] hover:underline">View History</button>
                              )}
                            </td>
                            <td className="px-4 py-4 text-right"><button className="p-1 rounded hover:bg-[#eef2ef] text-[#717973] hover:text-[#012d1d]"><MoreVertical size={16} /></button></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="h-1 bg-[#e2f0e8] overflow-hidden mt-auto"><div className="h-full w-1/3 bg-[#2f8f5b] animate-pulse" /></div>
              </div>
            </section>
          )}

          {activeSection === 'map' && (
            <section className="w-full h-full relative rounded-2xl overflow-hidden border border-[#d8ddda] bg-[#e9ecea] shadow-lg">
              <MapComponent className="absolute inset-0 h-full w-full" />
            </section>
          )}

          {activeSection === 'agents' && (
            <section className="w-full h-full rounded-xl border border-[#d8ddda] bg-white shadow-sm overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-[#e2e6e3]">
                <h3 className="text-lg font-bold text-center text-[#012d1d]">Agents</h3>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-[#f4f6f5] border-b border-[#e2e6e3] sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Email</th>
                      <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Role</th>
                      <th className="px-4 py-3 uppercase tracking-wider text-[#717973]">Created</th>
                      <th className="px-4 py-3 uppercase tracking-wider text-[#717973] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1ef]">
                    {loading ? (
                      <tr><td className="px-4 py-4" colSpan={4}>Loading users...</td></tr>
                    ) : allUsers.length === 0 ? (
                      <tr><td className="px-4 py-4" colSpan={4}>No users available.</td></tr>
                    ) : (
                      allUsers.map((account) => {
                        const isBusy = userActionLoadingId === account._id
                        const isSelf = user?._id === account._id
                        return (
                          <tr key={account._id} className="hover:bg-[#f8faf9]">
                            <td className="px-4 py-3 font-medium text-[#012d1d]">{account.email}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold ${account.role === 'admin' ? 'bg-[#e8eef9] text-[#24466c] border border-[#c6d7ef]' : 'bg-[#e8f5ee] text-[#1f5f45] border border-[#bfe1cf]'}`}>{account.role}</span>
                            </td>
                            <td className="px-4 py-3 text-[#5c6661]">{account.createdAt ? new Date(account.createdAt).toLocaleDateString() : '--'}</td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  onClick={() => toggleUserRole(account)}
                                  disabled={isBusy || isSelf}
                                  className="px-3 py-1.5 rounded-lg border border-[#d8ddda] bg-white hover:bg-[#f6f8f7] disabled:opacity-60"
                                >
                                  {account.role === 'admin' ? 'Make Agent' : 'Make Admin'}
                                </button>
                                <button
                                  onClick={() => deleteUser(account)}
                                  disabled={isBusy || isSelf}
                                  className="px-3 py-1.5 rounded-lg border border-[#f1cbc5] text-[#9b4338] bg-white hover:bg-[#fff5f3] disabled:opacity-60"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        </div>
      </main>

      {historyField && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <button
            onClick={() => setHistoryField(null)}
            className="absolute inset-0 bg-black/60"
            aria-label="Close update history"
          />
          <div className="relative w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl bg-white border border-[#d8ddda] shadow-2xl p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-[#012d1d]">Update History: {historyField.name}</h2>
                <p className="text-xs text-[#6f7873] mt-1">Log of all field activities and agent reports</p>
              </div>
              <button
                onClick={() => setHistoryField(null)}
                className="text-xs px-3 py-1 rounded border border-[#d8ddda] text-[#5c6661] hover:text-[#191c1d]"
              >
                Close
              </button>
            </div>

            {historyLoading ? (
              <p className="text-sm text-[#6f7873]">Loading history...</p>
            ) : historyUpdates.length === 0 ? (
              <p className="text-sm text-[#6f7873]">No updates found for this field yet.</p>
            ) : (
              <div className="space-y-5">
                {historyUpdates.map((item) => (
                  <article key={item._id} className="relative pl-6 border-l-2 border-[#dce8e1]">
                    <div className="absolute left-[-7px] top-1 w-3 h-3 rounded-full bg-[#2f8f5b] ring-4 ring-white" />
                    <div className="rounded-xl border border-[#e2e6e3] bg-[#f7f9f8] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-bold text-[#012d1d]">Agent: {item.agent?.email || 'Unknown agent'}</p>
                        <p className="text-[10px] text-[#717973]">{item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Unknown time'}</p>
                      </div>
                      <p className="text-xs text-[#1f5f45] font-semibold mt-2">Stage: {item.stage || 'Stage not set'}</p>
                      <p className="text-sm text-[#414844] mt-2 leading-relaxed">{item.notes?.trim() ? item.notes : 'No notes provided.'}</p>
                      {item.imageUrl ? (
                        <button
                          onClick={() => setPreviewImageUrl(item.imageUrl || null)}
                          className="block w-full"
                        >
                          <img src={item.imageUrl} alt="Field update evidence" loading="lazy" className="w-full h-48 object-cover rounded-lg border border-[#d8ddda] mt-3" />
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {createModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <button
            onClick={() => setCreateModalOpen(false)}
            className="absolute inset-0 bg-black/60"
            aria-label="Close create field modal"
          />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#d8ddda] shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-[#e2e6e3] p-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#012d1d]">Create New Field</h2>
                <p className="text-xs text-[#6f7873] mt-0.5">Define geospatial boundaries and crop metadata</p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-[#6f7873] hover:text-[#191c1d] p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              <form onSubmit={createField} className="space-y-5">
                <div className="p-4 bg-[#f6f8f7] border border-[#d8ddda] rounded-xl">
                  <div className="flex items-start gap-2 mb-3">
                    <MapPin className="w-4 h-4 text-[#1b4332] mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm text-[#012d1d]">Geolocation</h3>
                      <p className="text-xs text-[#6f7873] mt-0.5">Set coordinates manually or detect location.</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={detectLocation}
                      disabled={detecting}
                      className="w-full h-8 text-xs rounded-md border border-[#d8ddda] text-[#414844] bg-white hover:bg-[#f3f5f4] transition-colors"
                    >
                      {detecting ? 'Detecting...' : 'Detect Location'}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-medium text-[#5c6661]">Latitude</label>
                        <input
                          type="number"
                          step="0.000001"
                          required
                          value={form.latitude}
                          onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                          placeholder="40.7128"
                          className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#5c6661]">Longitude</label>
                        <input
                          type="number"
                          step="0.000001"
                          required
                          value={form.longitude}
                          onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                          placeholder="-74.0060"
                          className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-[#5c6661]">Field Name</label>
                    <input
                      required
                      placeholder="e.g. North Field"
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#5c6661]">Crop Type</label>
                    <input
                      required
                      placeholder="e.g. Maize"
                      value={form.cropType}
                      onChange={(e) => setForm((p) => ({ ...p, cropType: e.target.value }))}
                      className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-[#5c6661]">Planting Date</label>
                      <input
                        required
                        type="date"
                        value={form.plantingDate}
                        onChange={(e) => setForm((p) => ({ ...p, plantingDate: e.target.value }))}
                        className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#5c6661]">Stage</label>
                      <select
                        value={form.currentStage}
                        onChange={(e) => setForm((p) => ({ ...p, currentStage: e.target.value }))}
                        className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                      >
                        {STAGES.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-[#5c6661]">Land Size (acres)</label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.landSize}
                        onChange={(e) => setForm((p) => ({ ...p, landSize: e.target.value }))}
                        placeholder="50.5"
                        className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#5c6661]">Assigned Agent</label>
                      <select
                        value={form.assignedAgentId}
                        onChange={(e) => setForm((p) => ({ ...p, assignedAgentId: e.target.value }))}
                        className="mt-1 w-full h-8 px-2.5 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20"
                      >
                        <option value="">Unassigned</option>
                        {agents.map((agent) => <option key={agent._id} value={agent._id}>{agent.email}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-[#5c6661] block mb-2">Photo Evidence (Optional)</label>
                  {form.imageUrl ? (
                    <div className="relative w-full h-24 rounded-lg overflow-hidden border border-[#d8ddda]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.imageUrl} alt="Uploaded field evidence" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageUrl: '' }))}
                        className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 hover:bg-black"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <UploadDropzone
                      endpoint="imageUploader"
                      onUploadBegin={() => {
                        setUploadError('')
                      }}
                      onClientUploadComplete={(res: any) => {
                        if (res?.length > 0) {
                          setForm((p) => ({ ...p, imageUrl: res[0].url }))
                        }
                      }}
                      onUploadError={(error: Error) => {
                        setUploadError(error.message)
                      }}
                      appearance={{
                        button: 'bg-[#1b4332] text-white text-[11px] px-3 py-1.5 mt-2',
                        container:
                          'w-full border-2 border-dashed border-[#d8ddda] rounded-lg flex flex-col items-center justify-center hover:border-[#1b4332]/60 hover:bg-[#f6f8f7] transition-all cursor-pointer bg-white min-h-24',
                        label: 'text-[#6f7873] text-[11px] hover:text-[#1b4332] transition-colors',
                        allowedContent: 'text-[10px] text-[#8a948e]',
                      }}
                    />
                  )}
                  {uploadError && <p className="mt-2 text-xs text-red-300">{uploadError}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-[#5c6661]">Notes (Optional)</label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Additional observations..."
                    className="mt-1 w-full px-2.5 py-2 text-sm rounded-md bg-white border border-[#d8ddda] text-[#191c1d] placeholder:text-[#8a948e] focus:outline-none focus:ring-2 focus:ring-[#1b4332]/20 resize-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="flex-1 h-9 text-sm rounded-md border border-[#d8ddda] text-[#5c6661] hover:bg-[#f6f8f7]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-9 text-sm rounded-md bg-[#1b4332] hover:opacity-90 text-white font-medium disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Create Field'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {previewImageUrl && (
        <div className="fixed inset-0 z-[2200] flex items-center justify-center p-4">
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
            <img src={previewImageUrl} alt="Update evidence preview" loading="lazy" className="w-full max-h-[85vh] object-contain rounded-xl" />
          </div>
        </div>
      )}

      {activeSection === 'map' && (
        <button
          onClick={() => setCreateModalOpen(true)}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[1200] w-14 h-14 rounded-full bg-[#1b4332] text-white shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
          aria-label="Create new field"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  )
}
