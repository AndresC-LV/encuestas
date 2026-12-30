import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface ThemeContextType {
  modoOscuro: boolean
  toggleModo: () => void
}

const ThemeContext = createContext<ThemeContextType | null>(null)
const themeStorageKey = 'encuestasCalendarios2027ModoOscuro'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [modoOscuro, setModoOscuro] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(themeStorageKey)
    if (stored !== null) setModoOscuro(stored === 'true')
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted) document.documentElement.classList.toggle('dark', modoOscuro)
  }, [modoOscuro, mounted])

  const toggleModo = () => setModoOscuro(previous => {
    const next = !previous
    localStorage.setItem(themeStorageKey, String(next))
    return next
  })

  return <ThemeContext.Provider value={{ modoOscuro, toggleModo }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
