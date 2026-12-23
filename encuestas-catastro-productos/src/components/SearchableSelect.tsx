import { useLayoutEffect, useMemo, useRef, useState } from 'react'

export interface SearchableSelectItem {
  id: string
  nombre: string
}

interface SearchableSelectProps {
  id: string
  label: string
  value: string
  items: SearchableSelectItem[]
  onChange: (value: string) => void
  disabled?: boolean
  error?: string
  placeholder: string
  maxListHeight?: number
  keepOpenOnSelect?: boolean
  inlineOptions?: boolean
}

const inputClass = 'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none disabled:opacity-50'

function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-CL')
}

export default function SearchableSelect({
  id,
  label,
  value,
  items,
  onChange,
  disabled = false,
  error,
  placeholder,
  maxListHeight = 480,
  keepOpenOnSelect = false,
  inlineOptions = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [opensUp, setOpensUp] = useState(false)
  const [listMaxHeight, setListMaxHeight] = useState(480)
  const containerRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const selected = items.find(item => item.id === value)
  const filteredItems = useMemo(() => {
    const query = normalizeText(search.trim())
    return items.filter(item => normalizeText(item.nombre).includes(query))
  }, [items, search])

  useLayoutEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])

  useLayoutEffect(() => {
    if (!open) return
    const updatePlacement = () => {
      if (inlineOptions) {
        setListMaxHeight(maxListHeight)
        return
      }
      const trigger = containerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const spaceAbove = rect.top - 8
      const spaceBelow = window.innerHeight - rect.bottom - 8
      const desiredHeight = Math.min(maxListHeight, Math.max(32, filteredItems.length * 32))
      const shouldOpenUp = spaceBelow < desiredHeight + 64 && spaceAbove > spaceBelow
      const availableSpace = shouldOpenUp ? spaceAbove : spaceBelow
      setOpensUp(shouldOpenUp)
      setListMaxHeight(Math.max(32, Math.min(maxListHeight, availableSpace - 64)))
    }

    updatePlacement()
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [filteredItems.length, inlineOptions, maxListHeight, open])

  function close() {
    setOpen(false)
    setSearch('')
  }

  return (
    <div ref={containerRef} className="relative">
      <span id={`${id}-label`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </span>
      <button
        type="button"
        id={id}
        role="combobox"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        disabled={disabled}
        onClick={() => setOpen(current => !current)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') setOpen(true)
          if (event.key === 'Escape') close()
        }}
        className={`${inputClass} text-left flex items-center justify-between gap-2 cursor-pointer ${error ? 'border-red-500 dark:border-red-500 ring-1 ring-red-500' : ''}`}
      >
        <span id={`${id}-value`} className={selected ? '' : 'text-gray-400 dark:text-gray-500'}>
          {selected?.nombre ?? placeholder}
        </span>
        <svg aria-hidden="true" className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {open && (
        <div className={`${inlineOptions ? 'mt-1' : `absolute z-20 ${opensUp ? 'bottom-full mb-1' : 'top-full mt-1'}`} w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-lg`}>
          <div className="sticky top-0 border-b border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-700 p-2">
            <input
              ref={searchRef}
              type="search"
              aria-label={`Buscar ${label.toLocaleLowerCase('es-CL')}`}
              value={search}
              onChange={event => setSearch(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Escape') close()
              }}
              placeholder={`Buscar ${label.toLocaleLowerCase('es-CL')}...`}
              className="w-full px-2 py-1.5 border border-gray-200 dark:border-gray-500 rounded text-sm outline-none focus:ring-1 focus:ring-green-500 dark:bg-gray-600 dark:text-gray-100"
            />
          </div>
          <ul id={`${id}-options`} role="listbox" aria-labelledby={`${id}-label`}
            style={{ maxHeight: listMaxHeight }} className="overflow-y-auto">
            {filteredItems.length === 0 ? (
              <li className="px-3 py-2 text-sm text-gray-400">Sin resultados</li>
            ) : filteredItems.map(item => (
              <li key={item.id} role="presentation">
                <button type="button" role="option" aria-selected={item.id === value}
                  onClick={event => {
                    onChange(item.id)
                    if (!keepOpenOnSelect) close()
                    else if (event.detail === 0) searchRef.current?.focus()
                  }}
                  className={`w-full px-3 py-1.5 text-left text-sm cursor-pointer transition-colors ${
                    item.id === value
                      ? 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200'
                      : 'text-gray-800 dark:text-gray-100 hover:bg-green-50 dark:hover:bg-gray-600'
                  }`}>
                  {item.nombre}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
