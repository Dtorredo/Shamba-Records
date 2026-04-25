'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useAuth } from '@/context/AuthContext'
import { ArrowRight, Globe, Leaf, LineChart, Mail, Share2 } from 'lucide-react'


// Dynamically import Map to avoid SSR issues with Leaflet
const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false })

export default function Home() {
  const { user, logout } = useAuth()
  const dashboardHref = user?.role === 'admin' ? '/coordinator' : '/field-agent'

  return (
    <div>
      <div className="bg-[#0f110e] text-[#e8eae7] min-h-screen overflow-x-hidden">
        {/* Top Navigation Bar */}
        <nav className="fixed top-0 left-0 right-0 z-[100] px-6 h-24 flex items-center justify-between pointer-events-none">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-12">
              <Link href="/" className="text-xl font-bold tracking-tight text-white hover:text-[#52b788] transition-colors">Shamba Records</Link>
              <div className="hidden lg:flex items-center gap-8">
                <a className="text-xs font-bold tracking-widest uppercase text-white/70 hover:text-[#52b788] transition-colors" href="#">Home</a>
                <a className="text-xs font-bold tracking-widest uppercase text-white/70 hover:text-[#52b788] transition-colors" href="#impact">Impact</a>
                <a className="text-xs font-bold tracking-widest uppercase text-white/70 hover:text-[#52b788] transition-colors" href="#about">About</a>
                <a className="text-xs font-bold tracking-widest uppercase text-white/70 hover:text-[#52b788] transition-colors" href="#contact">Contact</a>
              </div>
            </div>
            <div className="flex items-center gap-6">
              {user ? (
                <>
                  <Link href={dashboardHref} className="text-xs font-bold tracking-widest uppercase text-[#52b788] hover:text-[#40a061] transition-colors drop-shadow-md">
                    {user.role === 'admin' ? 'Coordinator' : 'Field Dashboard'}
                  </Link>
                  <button onClick={logout} className="bg-[#ff6b6b] px-8 py-3 rounded-full text-xs font-bold tracking-widest uppercase text-white hover:bg-[#ff5252] transition-all shadow-lg shadow-[#ff6b6b]/20">Logout</button>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-xs font-bold tracking-widest uppercase text-[#52b788] hover:text-[#40a061] transition-colors drop-shadow-md">Login</Link>
                  <Link href="/register" className="bg-[#52b788] px-8 py-3 rounded-full text-xs font-bold tracking-widest uppercase text-white hover:bg-[#40a061] transition-all shadow-lg shadow-[#52b788]/20">Get Started</Link>
                </>
              )}
            </div>
          </div>
        </nav>

        <main>
          {/* Hero Section */}
          <section className="relative h-screen min-h-[800px] w-full overflow-hidden bg-[url('/forest.jpg')] bg-cover bg-center">
            
            <div className="absolute inset-0 flex z-20">
              {/* Left Glass Side */}
              <div className="w-full lg:w-1/2 h-full bg-black/40 backdrop-blur-lg relative p-12 lg:p-24 flex flex-col justify-end pb-32">
                <div className="space-y-12 max-w-xl">
                  <div className="flex items-center gap-16">
                    <div className="space-y-1">
                      <div className="text-4xl font-extrabold text-white">10,420</div>
                      <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#52b788]/70">Fields Tracked</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-4xl font-extrabold text-white">582</div>
                      <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#52b788]/70">Active Farms</div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <Link href={dashboardHref} className="inline-flex items-center gap-3 bg-[#52b788] px-8 py-4 rounded-full text-xs font-bold tracking-widest uppercase text-white hover:bg-[#40a061] transition-all shadow-lg shadow-[#52b788]/20">
                      <Leaf className="text-base" />
                      {user?.role === 'admin' ? 'Open Coordinator' : 'Open Field Dashboard'}
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right Clear Side */}
              <div className="hidden lg:block lg:w-1/2 h-full relative pointer-events-none">
                <div className="absolute right-12 top-1/2 -translate-y-1/2 flex flex-col items-center gap-8 z-20">
                  <div className="w-[2px] h-20 bg-white shadow-sm"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm"></div>
                  <div className="w-3.5 h-3.5 rotate-45 border-2 border-white bg-white shadow-sm"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-white shadow-sm"></div>
                  <div className="w-[2px] h-20 bg-white shadow-sm"></div>
                </div>
              </div>
            </div>

            {/* Gigantic Split Title */}
            <div className="absolute top-1/2 left-0 w-full -translate-y-1/2 z-20 pointer-events-none select-none flex items-center">
              <div className="w-1/2 flex justify-end truncate overflow-visible pr-0">
                <span className="text-[clamp(3.4rem,13vw,10rem)] font-black uppercase tracking-tighter text-[#52b788] drop-shadow-2xl leading-[0.9] whitespace-nowrap">SHAMBA</span>
              </div>
              <div className="w-1/2 flex justify-start truncate overflow-visible pl-0">
                <span className="text-[clamp(3.4rem,13vw,10rem)] font-black uppercase tracking-tighter text-white drop-shadow-2xl leading-[0.9] whitespace-nowrap">RECORDS</span>
              </div>
            </div>
          </section>

          {/* Content Sections */}
          <section id="impact" className="max-w-7xl mx-auto px-6 py-32">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Main Feature Card */}
              <div className="md:col-span-2 group relative p-12 rounded-[2.5rem] bg-[#1a1c19] overflow-hidden border border-[#49513b]">
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div className="space-y-6">
                    <Globe className="text-[#52b788] text-5xl" />
                    <h3 className="text-4xl font-bold">Real-time Field Map</h3>
                    <p className="text-[#b8bfb1] text-lg max-w-sm">Interact with the live field map to monitor crop stages, risk flags, and activity updates across all managed locations.</p>
                  </div>
                  <div className="pt-16">
                    <Link href={dashboardHref} className="flex items-center gap-3 text-[#52b788] font-bold hover:gap-6 transition-all text-sm tracking-widest uppercase">
                      Explore Field Map <ArrowRight />
                    </Link>
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 transition-all duration-1000 pointer-events-none group-hover:opacity-40">
                  <img alt="Global map visualization" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC0RNRcWBHiqImjAnr6RD0paYvjjz901JrL7NGKhKbbqid8nxP3gNQzMgdGjHm-GArBaNGKfL7cb7wvhHnUgmA8ipSrnwhbWohyq0hEFqsFRvW3kGSEuHzjRq8Fb_gTDIABIx3CqlSO3nGjI8aBdk5BF2KNSPnJomCaF3VgET6iz-NjqUkno77PtwAtEt3x9nCxDB6NybO5pis6jB_BgJH5gqjKxePuZOUlV8eYz8hjJlXGwloCsiTkg-OUEpV7RxZ7lekkGq4PUEWl" />
                </div>
              </div>

              {/* Secondary Card 1 - Precision Analytics */}
              <div className="relative p-10 rounded-[2.5rem] bg-[#26291f] flex flex-col justify-between border border-[#49513b] overflow-hidden group">
                <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity duration-700">
                  <img src="https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2944&auto=format&fit=crop" alt="Satellite" className="w-full h-full object-cover" />
                </div>
                <div className="relative z-10">
                  <LineChart className="text-[#52b788] text-5xl" />
                </div>
                <div className="relative z-10 space-y-4">
                  <h4 className="text-2xl font-bold">Precision Analytics</h4>
                  <p className="text-[#b8bfb1]">High-resolution monitoring of field performance, growth stages, and operational risk signals.</p>
                </div>
              </div>

              {/* Wide Impact Card - Farm Data */}
              <div id="about" className="md:col-span-2 p-12 rounded-[2.5rem] bg-[#0f110e] border border-[#49513b] flex flex-col md:flex-row items-center gap-12">
                <div className="flex-1 space-y-6">
                  <div className="inline-block px-4 py-1.5 rounded-full bg-[#52b788]/20 text-[10px] font-bold tracking-[0.2em] uppercase text-[#52b788]">LIVE NOW</div>
                  <h3 className="text-4xl font-bold leading-tight">Field Updates <br />with photo evidence.</h3>
                  <p className="text-[#b8bfb1] text-lg">Track stage progress, attach update photos, and review full history from the agent and coordinator dashboards.</p>
                </div>
                <div className="w-full md:w-1/2 grid grid-cols-2 gap-4">
                  <div className="h-40 rounded-3xl overflow-hidden border border-[#49513b] group">
                    <img src="https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?q=80&w=2787&auto=format&fit=crop" alt="Soil health" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80" />
                  </div>
                  <div className="h-40 rounded-3xl overflow-hidden border border-[#49513b] group">
                    <img src="/forest.jpg" alt="Farm performance" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80" />
                  </div>
                </div>
              </div>
            </div>
          </section>


        </main>


      </div>
    </div>
  )
}
