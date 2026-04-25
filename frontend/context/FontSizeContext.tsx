'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

type FontSize = 'normal' | 'large'

interface FontSizeContextType {
  fontSize: FontSize
  setFontSize: (size: FontSize) => void
}

const FontSizeContext = createContext<FontSizeContextType | undefined>(undefined)

export function FontSizeProvider({ children }: { children: ReactNode }) {
  const [fontSize, setFontSizeState] = useState<FontSize>('normal')
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    // Load saved font size preference from localStorage
    const saved = localStorage.getItem('greenmap_fontSize') as FontSize | null
    if (saved === 'normal' || saved === 'large') {
      setFontSizeState(saved)
    }
    setIsLoaded(true)
  }, [])

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size)
    localStorage.setItem('greenmap_fontSize', size)
    // Set data attribute on html element for CSS to target
    document.documentElement.setAttribute('data-font-size', size)
  }

  // Update html attribute when fontSize changes
  useEffect(() => {
    if (isLoaded) {
      document.documentElement.setAttribute('data-font-size', fontSize)
    }
  }, [fontSize, isLoaded])

  // Prevent flash of wrong font size
  if (!isLoaded) {
    return null
  }

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </FontSizeContext.Provider>
  )
}

export function useFontSize() {
  const context = useContext(FontSizeContext)
  if (context === undefined) {
    throw new Error('useFontSize must be used within a FontSizeProvider')
  }
  return context
}
