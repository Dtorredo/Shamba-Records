'use client'

import { useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useFontSize } from '@/context/FontSizeContext'
import { useRouter } from 'next/navigation'
import { fetchWithAuth } from '@/lib/api'
import SubmissionModal from '@/components/SubmissionModal'
import { BarChart3, Cloud, Globe, LayoutDashboard, LogOut, Map, Plus, Settings, TreePine, TrendingUp, User, Users, Loader2, Edit, Trash2 } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'

const mockSoilData = [
  { month: 'Jan', moisture: 45, ph: 6.8, density: 1.2 },
  { month: 'Feb', moisture: 42, ph: 6.7, density: 1.25 },
  { month: 'Mar', moisture: 50, ph: 6.6, density: 1.3 },
  { month: 'Apr', moisture: 55, ph: 6.7, density: 1.35 },
  { month: 'May', moisture: 60, ph: 6.8, density: 1.4 },
  { month: 'Jun', moisture: 58, ph: 6.9, density: 1.45 },
];


const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false })

export default function Dashboard() {
  const [submissionOpen, setSubmissionOpen] = useState(false)
  const [submissionEditData, setSubmissionEditData] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<string>('Overview')
  const [showOverviewStats, setShowOverviewStats] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [analytics, setAnalytics] = useState({
    totalTrees: 0,
    totalAcres: 0,
    carbonOffset: 0,
    leaderboard: [] as { email: string; count: number; totalAcres?: number }[]
  })
  const [profile, setProfile] = useState<{ badges: string[], totalTrees: number } | null>(null)
  const [myPlantings, setMyPlantings] = useState<any[]>([])
  const { user, isLoading } = useAuth()
  const { fontSize, setFontSize } = useFontSize()
  const router = useRouter()

  useEffect(() => {
    if (user) {
      fetchWithAuth('/auth/me')
        .then((data: any) => setProfile(data))
        .catch(console.error)
        
      fetchWithAuth('/plantings/my')
        .then((data: any) => setMyPlantings(data))
        .catch(console.error)
    }
  }, [user])

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login')
      } else if (user.role === 'admin') {
        router.push('/coordinator')
      } else {
        router.push('/field-agent')
      }
    }
  }, [user, isLoading, router])

  useEffect(() => {
    fetchWithAuth('/analytics')
      .then(data => {
        if (data && data.leaderboard) {
          setAnalytics(data)
        }
      })
      .catch(console.error)
  }, [])

  if (isLoading || !user) {
    return (
      <div className="h-screen w-full bg-[#0f110e] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#52b788] text-4xl" />
      </div>
    )
  }

  const handleDelete = async (id: string) => {
    if(confirm('Are you sure you want to delete this pending submission?')) {
      try {
        await fetchWithAuth(`/plantings/${id}`, { method: 'DELETE' })
        setMyPlantings(prev => prev.filter(p => p._id !== id))
      } catch(err) {
        console.error(err)
        alert('Could not delete submission')
      }
    }
  }

  let rank = 'Newbie';
  let progress = 0;
  let nextRank = 'Seeding';
  let remaining = 1;
  let badges: string[] = [];
  if (profile) {
      const t = profile.totalTrees;
      badges = profile.badges || [];
      if (t >= 500) { rank = 'Forest Maker'; progress = 100; nextRank = 'Max Level'; remaining = 0; }
      else if (t >= 100) { rank = 'Sapling'; progress = (t/500)*100; nextRank = 'Forest Maker'; remaining = 500-t; }
      else if (t >= 50) { rank = 'Community Planter'; progress = (t/100)*100; nextRank = 'Sapling'; remaining = 100-t; }
      else if (t >= 10) { rank = 'Seedling'; progress = (t/50)*100; nextRank = 'Community Planter'; remaining = 50-t; }
      else if (t >= 1) { rank = 'First Tree'; progress = (t/10)*100; nextRank = 'Seedling'; remaining = 10-t; }
      else { progress = 0; nextRank = 'First Tree'; remaining = 1-t; }
  }

  return (
    <div>
      <SubmissionModal open={submissionOpen} editData={submissionEditData} onClose={() => {
        setSubmissionOpen(false)
        setSubmissionEditData(null)
        if (user) {
          fetchWithAuth('/plantings/my').then((data:any) => setMyPlantings(data)).catch(console.error)
        }
      }} />
      <div className="bg-[#0f110e] text-[#e8eae7] overflow-hidden h-screen flex flex-col">
        {/* Top Navigation Bar */}
        <nav className="h-16 flex items-center justify-between px-4 md:px-8 bg-[#1a1c19]/80 backdrop-blur-md z-50 flex-shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden p-2 text-[#b8bfb1] hover:text-[#52b788]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
            <Link href="/" className="text-[#52b788] font-bold text-xl tracking-tight">Shamba Records</Link>
            <div className="hidden md:flex items-center gap-6">
              <Link className="text-[#b8bfb1] hover:text-[#52b788] transition-colors text-sm font-medium" href="/">Home</Link>
              <Link className="text-[#b8bfb1] hover:text-[#52b788] transition-colors text-sm font-medium" href="/#impact">Impact</Link>
              <Link className="text-[#b8bfb1] hover:text-[#52b788] transition-colors text-sm font-medium" href="/#about">About</Link>
              <Link className="text-[#b8bfb1] hover:text-[#52b788] transition-colors text-sm font-medium" href="/#contact">Contact</Link>
            </div>
          </div>
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-[#b8bfb1] text-sm font-medium hover:text-[#e8eae7] transition-colors hidden sm:block">{user.email}</Link>
            </div>
        </nav>

        <div className="flex flex-1 overflow-hidden">
          {/* Mobile Overlay */}
          {sidebarOpen && (
            <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
          )}
          {/* Side Navigation Bar */}
          <aside className={`w-72 bg-[#1a1c19] flex flex-col z-40 flex-shrink-0 fixed md:relative h-full transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            {/* Mobile close button */}
            <button onClick={() => setSidebarOpen(false)} className="md:hidden absolute top-4 right-4 p-2 text-[#b8bfb1] hover:text-[#e8eae7]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            {/* Header/Profile */}
            <div className="p-6">
              <Link href="/profile" className="flex items-center gap-4 mb-6 group transition-colors hover:opacity-90">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-[#2d6a4f] flex items-center justify-center">
                    <User className="text-[#52b788] text-2xl" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#52b788] border-2 border-[#1a1c19] rounded-full"></div>
                </div>
                <div>
                  <h3 className="text-[#e8eae7] font-semibold text-sm group-hover:text-[#52b788] transition-colors">{user.email?.split('@')[0] || 'User'}</h3>
                  <p className="text-[#b8bfb1] text-xs capitalize">{user.role} Member</p>
                </div>
              </Link>
              {/* User Progress Card */}
              <div className="bg-[#26291f] p-4 rounded-xl mb-4">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold">Current Status</span>
                  <span className="text-[#52b788] text-xs font-bold">{rank}</span>
                </div>
                <div className="w-full bg-[#121411] h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#52b788] h-full rounded-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                </div>
                <p className="text-[10px] text-[#b8bfb1] mt-2">{remaining > 0 ? `${remaining} records until ${nextRank}` : 'Maximum rank achieved!'}</p>
              </div>

              {/* Badges */}
              {badges.length > 0 && (
                <div className="px-1 mb-8">
                  <p className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-2">Earned Badges</p>
                  <div className="flex flex-wrap gap-2">
                    {badges.map(b => (
                      <span key={b} className="px-2 py-1 bg-[#52b788]/20 border border-[#52b788]/30 text-[#52b788] text-[10px] font-bold rounded-full">{b}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Tabs */}
            <nav className="flex-1 px-4 space-y-1">
              <button 
                onClick={() => setActiveTab('Overview')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'Overview' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <LayoutDashboard />
                <span className="text-sm font-medium">Overview</span>
              </button>
              <button 
                onClick={() => setActiveTab('My Submissions')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'My Submissions' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <TreePine />
                <span className="text-sm font-medium">My Submissions</span>
              </button>
              <button 
                onClick={() => setActiveTab('Field Conditions')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'Field Conditions' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <Globe />
                <span className="text-sm font-medium">Field Conditions</span>
              </button>
              <button 
                onClick={() => setActiveTab('Project Maps')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'Project Maps' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <Map />
                <span className="text-sm font-medium">Project Maps</span>
              </button>
              <button 
                onClick={() => setActiveTab('Analytics')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'Analytics' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <BarChart3 />
                <span className="text-sm font-medium">Analytics</span>
              </button>
              <button 
                onClick={() => setActiveTab('Settings')}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${activeTab === 'Settings' ? 'bg-[#52b788]/20 text-[#52b788]' : 'text-[#b8bfb1] hover:bg-[#26291f] hover:text-[#e8eae7]'}`}>
                <Settings />
                <span className="text-sm font-medium">Settings</span>
              </button>
            </nav>

            {/* Footer Tabs */}
            <div className="p-4 mt-auto border-t border-[#49513b]/10">
              <button onClick={() => {
                localStorage.removeItem('greenmap_user')
                window.location.href = '/login'
              }} className="w-full flex items-center gap-4 px-4 py-3 text-[#ff6b6b]/80 hover:bg-[#ff6b6b]/20 rounded-xl transition-colors">
                <LogOut />
                <span className="text-sm font-medium">Sign out</span>
              </button>
            </div>
          </aside>

          {/* Main Content Area (Geospatial Map) */}
          <main className="flex-1 relative bg-[#0f110e] overflow-hidden">
            {/* Interactive Leaflet Map */}
            <div className="absolute inset-0 z-0">
              <MapComponent className="w-full h-full" zoom={6} center={[-1.286389, 36.817223]} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-transparent to-[#0f110e]/30 pointer-events-none z-10"></div>

            {/* Dashboard Floating Overlay Components */}
            {activeTab === 'Overview' && (
            <>

              {showOverviewStats && (
              <div className="absolute inset-0 p-4 md:p-8 pt-20 md:pt-24 pointer-events-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 md:gap-6 items-start content-start z-[50] fade-in">
              {/* Left Focus: Field Stats */}
              <div className="col-span-1 sm:col-span-2 lg:col-span-3 space-y-4 pointer-events-auto">
                <div className="glass-card p-6 rounded-2xl">
                  <span className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-4 block">Active Field Records</span>
                  <h2 className="text-4xl font-light tracking-tighter text-[#e8eae7] mb-2">{(analytics.totalTrees || 0).toLocaleString()}</h2>
                  <p className="text-[#d4a574] text-sm flex items-center gap-2">
                    <TrendingUp className="text-sm" />
                    +12% from last month
                  </p>
                </div>
                <div className="glass-card p-6 rounded-2xl">
                  <span className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-4 block">Total Area Monitored</span>
                  <h2 className="text-4xl font-light tracking-tighter text-[#e8eae7] mb-2">{(analytics.totalAcres || 0).toLocaleString()} <span className="text-lg">Acres</span></h2>
                  <p className="text-[#52b788] text-sm flex items-center gap-2">
                    <Map className="text-sm" />
                    Verified coverage
                  </p>
                </div>
                <div className="glass-card p-6 rounded-2xl">
                  <span className="text-[10px] uppercase tracking-widest text-[#b8bfb1] font-bold mb-4 block">Risk Signal Estimates</span>
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#2d6a4f] rounded-xl text-[#52b788]">
                      <Cloud />
                    </div>
                    <div>
                      <h2 className="text-2xl font-medium text-[#e8eae7]">{(analytics.carbonOffset || 0).toLocaleString()} kg</h2>
                      <p className="text-[#b8bfb1] text-xs">Projected aggregated risk score</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Focus: Community & Trends */}
              <div className="col-span-1 sm:col-span-2 lg:col-span-3 lg:col-start-10 space-y-4 pointer-events-auto">
                {/* Leaderboard Card */}
                <div className="glass-card p-6 rounded-2xl">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-bold text-[#e8eae7]">Top Contributors</h3>
                    <Users className="text-[#b8bfb1] text-sm" />
                  </div>
                  <div className="space-y-4">
                    {analytics.leaderboard?.length > 0 ? analytics.leaderboard.map((lbUser, i) => {
                      const maxTrees = analytics.leaderboard[0].count;
                      const pct = Math.max((lbUser.count / maxTrees) * 100, 5) + '%';
                      const name = lbUser.email?.split('@')[0] || 'Member';
                      return (
                        <div key={i} className={`flex items-center gap-3 ${i > 2 ? 'opacity-60' : ''}`}>
                          <div className="w-8 h-8 rounded-full bg-[#2d6a4f] flex items-center justify-center text-xs font-bold text-[#52b788] uppercase">{name[0] || '?'}</div>
                          <div className="flex-1">
                            <p className="text-xs font-medium text-[#e8eae7]">{name}</p>
                            <div className="h-1 bg-[#121411] rounded-full w-full mt-1 overflow-hidden">
                              <div className="h-full bg-[#52b788]" style={{ width: pct }}></div>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#52b788]">{lbUser.count}</span>
                        </div>
                      )
                    }) : (
                      <p className="text-[#b8bfb1] text-xs italic">No contributions yet.</p>
                    )}
                  </div>
                </div>

                {/* Impact Insights */}
                <div className="glass-card overflow-hidden rounded-2xl">
                  <div className="h-24 bg-gradient-to-br from-[#2d6a4f] to-[#1a1c19] flex items-center justify-center">
                    <TreePine className="text-[#52b788] text-5xl opacity-60" />
                  </div>
                  <div className="p-4">
                    <h4 className="text-sm font-bold text-[#e8eae7] mb-1">Field Health Snapshot</h4>
                    <p className="text-xs text-[#b8bfb1] leading-relaxed">Growth consistency has improved by 14% since the last update cycle in the north sector.</p>
                  </div>
                </div>
              </div>
              </div>
              )}
            </>
            )}

            {activeTab === 'My Submissions' && (
              <div className="absolute inset-0 p-4 md:p-8 z-20 overflow-y-auto w-full pointer-events-auto">
                <h1 className="text-2xl md:text-3xl font-bold text-white mb-6">My Submissions</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 w-full max-w-7xl pb-24">
                  {myPlantings.length > 0 ? myPlantings.map((p: any) => (
                    <div key={p._id} className="glass-card p-6 rounded-2xl flex flex-col gap-4 border border-[#49513b]/50">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt="Planted" className="w-full h-40 object-cover rounded-xl border border-[#49513b]/30" />
                      ) : (
                        <div className="w-full h-40 bg-[#121411] rounded-xl flex items-center justify-center border border-[#49513b]/30">
                          <TreePine className="text-[#49513b] text-4xl" />
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center">
                        <span className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-widest rounded-full ${p.status === 'verified' ? 'bg-gradient-to-r from-[#2d6a4f] to-[#52b788] text-white shadow-[#52b788]/20 shadow-lg' : 'bg-[#e2c140]/20 text-[#e2c140] border border-[#e2c140]/30'}`}>
                          {p.status}
                        </span>
                        <div className="flex flex-col items-end">
                          <span className="text-xs font-bold text-[#b8bfb1] bg-[#121411] px-3 py-1 rounded-lg border border-[#49513b]/30">{p.numberPlanted} Units</span>
                          {p.landSize && <span className="text-[10px] text-[#52b788] font-bold mt-1">{p.landSize} Acres</span>}
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="text-[#e8eae7] font-bold text-lg mb-1 truncate">{p.species || 'Mixed Crop Monitoring'}</h3>
                        <p className="text-xs text-[#b8bfb1] italic line-clamp-2">{p.notes || 'No description provided.'}</p>
                      </div>

                      {p.status === 'pending' && (
                        <div className="flex gap-2 mt-auto pt-4 border-t border-[#49513b]/30">
                          <button onClick={() => { setSubmissionEditData(p); setSubmissionOpen(true); }} className="flex-1 py-2.5 rounded-xl bg-[#26291f] text-[#b8bfb1] text-xs font-bold hover:bg-[#2d6a4f] hover:text-[#52b788] transition-all flex items-center justify-center gap-2 border border-[#49513b]/50 hover:border-[#52b788]/30">
                            <Edit size={14} /> Edit
                          </button>
                          <button onClick={() => handleDelete(p._id)} className="flex-1 py-2.5 rounded-xl bg-red-900/20 text-[#ff6b6b] text-xs font-bold hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2 border border-[#ff6b6b]/20 hover:border-transparent">
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )) : (
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-20 border-2 border-dashed border-[#49513b]/50 rounded-2xl bg-[#121411]/50">
                      <TreePine className="text-[#49513b] text-5xl mx-auto mb-4" />
                      <p className="text-[#e8eae7] font-bold text-lg mb-2">No Submissions Yet</p>
                      <p className="text-[#b8bfb1] text-sm">You haven't logged any field records yet. Start tracking your farm operations.</p>
                      <button onClick={() => setSubmissionOpen(true)} className="mt-6 bg-[#52b788] px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-[#1a1c19] hover:bg-[#40a061] transition-colors">Log a Field Record</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'Field Conditions' && (
              <div className="absolute inset-0 p-8 z-20 overflow-y-auto w-full pointer-events-auto">
                <h1 className="text-3xl font-bold text-white mb-6">Field Conditions</h1>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl pb-24">
                  <div className="glass-card p-6 rounded-2xl border border-[#49513b]/50">
                    <h3 className="text-[#e8eae7] font-bold text-lg mb-4">Soil Moisture Trends</h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mockSoilData}>
                          <defs>
                            <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#52b788" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#52b788" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#49513b" vertical={false} />
                          <XAxis dataKey="month" stroke="#b8bfb1" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#b8bfb1" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: '#1a1c19', borderColor: '#49513b', borderRadius: '8px' }} itemStyle={{ color: '#52b788' }} />
                          <Area type="monotone" dataKey="moisture" stroke="#52b788" strokeWidth={3} fillOpacity={1} fill="url(#colorMoisture)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="glass-card p-6 rounded-2xl border border-[#49513b]/50">
                    <h3 className="text-[#e8eae7] font-bold text-lg mb-4">Soil pH Levels</h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={mockSoilData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#49513b" vertical={false} />
                          <XAxis dataKey="month" stroke="#b8bfb1" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#b8bfb1" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 0.2', 'dataMax + 0.2']} />
                          <Tooltip contentStyle={{ backgroundColor: '#1a1c19', borderColor: '#49513b', borderRadius: '8px' }} itemStyle={{ color: '#d4a574' }} />
                          <Line type="monotone" dataKey="ph" stroke="#d4a574" strokeWidth={3} dot={{ r: 4, fill: '#d4a574', strokeWidth: 0 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Project Maps' && (
              <div className="absolute inset-0 p-8 z-20 pointer-events-none flex flex-col items-start gap-6 overflow-y-auto">
                <h1 className="text-3xl font-bold text-white pointer-events-auto">Featured Project Maps</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl pointer-events-auto pb-24">

                  {/* Amazon */}
                  <div className="glass-card rounded-2xl border border-[#49513b]/50 hover:border-[#52b788]/50 transition-colors cursor-pointer group overflow-hidden">
                    <div className="w-full h-40 overflow-hidden relative">
                      <img src="/amazon.jpg" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Amazon" />
                      <span className="absolute top-3 right-3 bg-[#52b788]/90 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-white rounded-full uppercase tracking-wider">● Active</span>
                    </div>
                    <div className="p-5">
                      <h3 className="text-[#e8eae7] font-bold text-base mb-1 group-hover:text-[#52b788] transition-colors">Amazon Basin Restoration</h3>
                      <p className="text-[#b8bfb1] text-xs leading-relaxed mb-4">Deforestation recovery in key perimeter zones across Para & Amazonas states, Brazil.</p>
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">10,482</p>
                          <p className="text-[#b8bfb1] text-[10px]">Records</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">230</p>
                          <p className="text-[#b8bfb1] text-[10px]">Hectares</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">47</p>
                          <p className="text-[#b8bfb1] text-[10px]">Members</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#b8bfb1] mb-1"><span>Restoration Progress</span><span>68%</span></div>
                        <div className="h-1.5 bg-[#121411] rounded-full"><div className="h-1.5 w-[68%] bg-[#52b788] rounded-full"></div></div>
                      </div>
                    </div>
                  </div>

                  {/* Congo */}
                  <div className="glass-card rounded-2xl border border-[#49513b]/50 hover:border-[#52b788]/50 transition-colors cursor-pointer group overflow-hidden">
                    <div className="w-full h-40 overflow-hidden relative">
                      <img src="/congo-peatlands.jpeg" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Congo" />
                      <span className="absolute top-3 right-3 bg-[#52b788]/20 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-[#52b788] rounded-full uppercase tracking-wider border border-[#52b788]/40">✓ Phase 1 Done</span>
                    </div>
                    <div className="p-5">
                      <h3 className="text-[#e8eae7] font-bold text-base mb-1 group-hover:text-[#52b788] transition-colors">Congo Basin Field Network</h3>
                      <p className="text-[#b8bfb1] text-xs leading-relaxed mb-4">Regional field monitoring rollout with local partner teams and zone coordinators.</p>
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">6,800</p>
                          <p className="text-[#b8bfb1] text-[10px]">Records</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">145</p>
                          <p className="text-[#b8bfb1] text-[10px]">Hectares</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-[#52b788] font-bold text-sm">12</p>
                          <p className="text-[#b8bfb1] text-[10px]">Communities</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#b8bfb1] mb-1"><span>Rollout Progress</span><span>42%</span></div>
                        <div className="h-1.5 bg-[#121411] rounded-full"><div className="h-1.5 w-[42%] bg-[#52b788] rounded-full"></div></div>
                      </div>
                    </div>
                  </div>

                  {/* Great Green Wall */}
                  <div className="glass-card rounded-2xl border border-[#49513b]/50 hover:border-amber-500/50 transition-colors cursor-pointer group overflow-hidden">
                    <div className="w-full h-40 overflow-hidden relative">
                      <img src="/great.webp" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Great Green Wall" />
                      <span className="absolute top-3 right-3 bg-amber-500/20 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-amber-400 rounded-full uppercase tracking-wider border border-amber-500/40">In Progress</span>
                    </div>
                    <div className="p-5">
                      <h3 className="text-[#e8eae7] font-bold text-base mb-1 group-hover:text-amber-400 transition-colors">Sahel Corridor Operations</h3>
                      <p className="text-[#b8bfb1] text-xs leading-relaxed mb-4">Multi-country field operations program coordinating monitoring coverage across the Sahel corridor.</p>
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-amber-400 font-bold text-sm">3,200</p>
                          <p className="text-[#b8bfb1] text-[10px]">Records</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-amber-400 font-bold text-sm">11</p>
                          <p className="text-[#b8bfb1] text-[10px]">Nations</p>
                        </div>
                        <div className="bg-[#121411] p-2.5 rounded-lg text-center">
                          <p className="text-amber-400 font-bold text-sm">89</p>
                          <p className="text-[#b8bfb1] text-[10px]">Members</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#b8bfb1] mb-1"><span>Target Reached</span><span>15%</span></div>
                        <div className="h-1.5 bg-[#121411] rounded-full"><div className="h-1.5 w-[15%] bg-amber-400 rounded-full"></div></div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {activeTab === 'Analytics' && (
              <div className="absolute inset-0 p-8 z-20 overflow-y-auto">
                <h1 className="text-3xl font-bold text-white mb-6">Real-Time Analytics</h1>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 w-full max-w-7xl">
                  <div className="glass-card h-48 rounded-2xl p-6 border border-[#49513b] flex flex-col justify-between">
                    <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest">Total Records Verified</span>
                    <div className="flex items-end justify-between">
                      <h2 className="text-5xl font-light text-[#e8eae7]">{(analytics.totalTrees || 0).toLocaleString()}</h2>
                      <TreePine className="text-[#52b788] opacity-50 text-4xl" />
                    </div>
                  </div>
                  <div className="glass-card h-48 rounded-2xl p-6 border border-[#49513b] flex flex-col justify-between">
                    <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest">Total Area Monitored</span>
                    <div className="flex items-end justify-between">
                      <h2 className="text-5xl font-light text-[#e8eae7]">{(analytics.totalAcres || 0).toLocaleString()} <span className="text-lg">Acres</span></h2>
                      <Map className="text-[#52b788] opacity-50 text-4xl" />
                    </div>
                  </div>
                  <div className="glass-card h-48 rounded-2xl p-6 border border-[#49513b] flex flex-col justify-between">
                    <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest">Average Risk Signals</span>
                    <div className="flex items-end justify-between">
                      <h2 className="text-4xl font-light text-[#e8eae7]">{(analytics.carbonOffset || 0).toLocaleString()} <span className="text-lg">kg</span></h2>
                      <Cloud className="text-[#52b788] opacity-50 text-4xl" />
                    </div>
                  </div>
                  <div className="glass-card h-48 rounded-2xl p-6 border border-[#49513b] flex flex-col justify-between">
                    <span className="text-[#b8bfb1] text-xs font-bold uppercase tracking-widest">Active Contributors</span>
                    <div className="flex items-end justify-between">
                      <h2 className="text-5xl font-light text-[#e8eae7]">{analytics.leaderboard?.length || 0}</h2>
                      <Users className="text-[#52b788] opacity-50 text-4xl" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Settings' && (
              <div className="absolute inset-0 p-8 z-20 overflow-y-auto">
                <h1 className="text-3xl font-bold text-white mb-6">Settings</h1>
                <div className="glass-card p-8 rounded-2xl w-full max-w-xl space-y-6 border border-[#49513b]">
                  <div>
                    <span className="font-medium text-sm text-[#e8eae7] block mb-3">Screen Size Mode</span>
                    <p className="text-[#b8bfb1] text-xs mb-5">Use Normal for the current layout, or Small Screen Mode to make the interface a bit bigger for smaller laptops. Changes are saved automatically.</p>
                    <div className="rounded-2xl border border-[#49513b]/40 bg-[#121411]/80 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#e8eae7]">{fontSize === 'large' ? 'Small Screen Mode' : 'Normal'}</p>
                          <p className="text-xs text-[#b8bfb1] mt-1">{fontSize === 'large' ? 'Larger interface enabled' : 'Current layout enabled'}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={fontSize === 'large'}
                          aria-label="Toggle small screen mode"
                          onClick={() => setFontSize(fontSize === 'large' ? 'normal' : 'large')}
                          className={`relative inline-flex h-11 w-20 items-center rounded-full border px-1 shadow-inner transition-all duration-300 ${
                            fontSize === 'large'
                              ? 'bg-gradient-to-r from-[#2d6a4f] to-[#52b788] border-[#52b788]/60 justify-end shadow-[0_10px_24px_-14px_rgba(82,183,136,0.8)]'
                              : 'bg-[#26291f] border-[#49513b] justify-start'
                          }`}
                        >
                          <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-lg transition-all duration-300 ${fontSize === 'large' ? 'translate-x-9' : 'translate-x-0'}`} />
                        </button>
                      </div>
                      <div className="mt-3 flex justify-between text-[10px] font-bold uppercase tracking-widest text-[#b8bfb1]">
                        <span>Normal</span>
                        <span>Small Screen</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Right: Hide/Show Overview toggle */}
            {activeTab === 'Overview' && (
              <div className="absolute bottom-8 right-8 pointer-events-auto z-20">
                <button
                  onClick={() => setShowOverviewStats(!showOverviewStats)}
                  className="bg-[#26291f]/90 backdrop-blur-xl border border-[#49513b]/20 px-5 py-2.5 rounded-full flex items-center gap-2 text-xs font-bold shadow-2xl text-[#b8bfb1] hover:text-[#52b788] uppercase tracking-widest transition-all hover:scale-105"
                >
                  <LayoutDashboard size={16} />
                  {showOverviewStats ? 'Hide Overview' : 'Show Overview'}
                </button>
              </div>
            )}

            {/* Bottom Center: Log Planting FAB */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-auto z-20">
              <div className="bg-[#26291f]/90 backdrop-blur-xl border border-[#49513b]/20 p-2 rounded-full flex items-center gap-2 shadow-2xl">
                <button
                  onClick={() => setSubmissionOpen(true)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-[#52b788] text-white hover:bg-[#40a061] transition-colors"
                  title="Log a new planting"
                >
                  <Plus />
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
