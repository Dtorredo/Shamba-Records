'use client'

import { useEffect, useRef } from 'react'

import { fetchWithAuth } from '@/lib/api'

interface Field {
  _id: string;
  name: string;
  cropType: string;
  currentStage: string;
  computedStatus?: string;
  imageUrl?: string;
  assignedAgent?: { email?: string } | null;
  location?: { coordinates?: [number, number] };
  isGlobal?: boolean;
}

interface MapComponentProps {
  className?: string
  zoom?: number
  center?: [number, number]
}

export default function MapComponent({
  className = '',
  zoom = 6,
  center = [-1.286389, 36.817223],
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<unknown>(null)

  useEffect(() => {
    // Dynamically import leaflet to avoid SSR issues
    if (typeof window === 'undefined' || mapInstanceRef.current) return

    import('leaflet').then((L) => {

      if (!mapRef.current || mapInstanceRef.current) return

      // Fix default marker icons
      const DefaultIcon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      })

      // Grey icon for other agents' fields
      const GlobalIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-grey.png',
        iconRetinaUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      })

      const map = L.map(mapRef.current, {
        center: center,
        zoom: zoom,
        zoomControl: false,
      })

      mapInstanceRef.current = map

      // Dark-themed map tiles (CartoDB dark matter)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map)

      // Custom Zoom Control (top-right)
      L.control.zoom({ position: 'topright' }).addTo(map)

      // Add markers from global API (includes both own and others)
      fetchWithAuth('/fields/global')
        .then((payload: Field[] | { fields?: Field[] } | { data?: Field[] }) => {
          if (!mapInstanceRef.current) return;
          const map = mapInstanceRef.current as L.Map;
          const fields = Array.isArray(payload)
            ? payload
            : Array.isArray((payload as { fields?: Field[] })?.fields)
              ? (payload as { fields: Field[] }).fields
              : Array.isArray((payload as { data?: Field[] })?.data)
                ? (payload as { data: Field[] }).data
                : [];
          const realCoordinatePoints: [number, number][] = []
          
          fields.forEach((field, idx) => {
            const isMyField = !field.isGlobal;
            const hasCoords =
              Array.isArray(field.location?.coordinates) &&
              field.location.coordinates.length === 2 &&
              Number.isFinite(field.location.coordinates[0]) &&
              Number.isFinite(field.location.coordinates[1])

            const lat = hasCoords
              ? Number(field.location?.coordinates?.[1])
              : center[0] + ((idx % 7) - 3) * 0.08
            const lng = hasCoords
              ? Number(field.location?.coordinates?.[0])
              : center[1] + ((Math.floor(idx / 7) % 7) - 3) * 0.08

            if (hasCoords) {
              realCoordinatePoints.push([lat, lng])
            }
            const marker = L.marker([lat, lng], { 
              icon: isMyField ? DefaultIcon : GlobalIcon,
              opacity: isMyField ? 1 : 0.7 
            }).addTo(map)

            const title = field.name || 'Unnamed Field'
            const org = field.assignedAgent?.email?.split('@')[0] || 'Another Agent'
            const imageBlock = field.imageUrl
              ? `<img src="${field.imageUrl}" alt="${title}" style="width: 100%; height: 90px; object-fit: cover; border-radius: 8px; margin-bottom: 8px; border: 1px solid #49513b;" />`
              : ''
            
            const popupContent = isMyField ? `
              <div style="font-family: Inter, sans-serif; background: #1a1c19; color: #e8eae7; padding: 12px; border-radius: 10px; min-width: 180px; border: 1px solid #52b788;">
                ${imageBlock}
                <strong style="color: #52b788; font-size: 13px;">${title} (Mine)</strong><br/>
                <div style="margin-top: 8px; padding: 6px 10px; background: #121411; border-radius: 6px; font-size: 12px; font-weight: 700; color: #e8eae7;">
                  Crop: ${field.cropType || 'Mixed Crop'} · ${field.currentStage || 'Planted'}
                  <br/><span style="font-size: 10px; font-weight: 400; color: #52b788;">Status: ${field.computedStatus || 'Active'}</span>
                </div>
              </div>
            ` : `
              <div style="font-family: Inter, sans-serif; background: #1a1c19; color: #e8eae7; padding: 12px; border-radius: 10px; min-width: 180px; border: 1px solid #49513b;">
                <strong style="color: #b8bfb1; font-size: 13px;">External Field</strong><br/>
                <span style="color: #b8bfb1; font-size: 11px;">View Only</span><br/>
                <div style="margin-top: 8px; padding: 6px 10px; background: #121411; border-radius: 6px; font-size: 12px; font-weight: 700; color: #b8bfb1;">
                  Crop: ${field.cropType || 'Mixed Crop'} · ${field.currentStage || 'Planted'}
                </div>
              </div>
            `;

            marker.bindPopup(popupContent, {
              className: 'greenmap-popup',
              maxWidth: 220,
            })

            marker.on('mouseover', () => marker.openPopup())
            marker.on('mouseout', () => marker.closePopup())
          })

          if (realCoordinatePoints.length > 1) {
            map.fitBounds(realCoordinatePoints, {
              padding: [40, 40],
              maxZoom: 14,
            })
          } else if (realCoordinatePoints.length === 1) {
            map.setView(realCoordinatePoints[0], Math.max(zoom, 12))
          }
        })
        .catch(err => console.error('Error fetching live field pins:', err))

      // Style the leaflet popup container to match dark theme
      const style = document.createElement('style')
      style.textContent = `
        .greenmap-popup .leaflet-popup-content-wrapper {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .greenmap-popup .leaflet-popup-content { margin: 0 !important; }
        .greenmap-popup .leaflet-popup-tip { background: #1a1c19 !important; }
        .leaflet-control-zoom a {
          background: #1a1c19 !important;
          color: #e8eae7 !important;
          border-color: #49513b !important;
        }
        .leaflet-control-zoom a:hover { background: #52b788 !important; color: white !important; }
        .leaflet-control-attribution { background: rgba(15,17,14,0.7) !important; color: #b8bfb1 !important; }
        .leaflet-control-attribution a { color: #52b788 !important; }
      `
      document.head.appendChild(style)
    })

    return () => {
      if (mapInstanceRef.current) {
        ;(mapInstanceRef.current as { remove: () => void }).remove()
        mapInstanceRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={mapRef}
      className={className}
      style={{ background: '#0f110e' }}
    />
  )
}
