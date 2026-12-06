// Component CustomSelect chuẩn hóa toàn hệ thống LingoSphere Admin với thanh tìm kiếm, chọn tất cả/bỏ chọn và danh sách vòng tròn check.

import { useState, useRef, useEffect, useId, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Check, Search, X, Loader2 } from 'lucide-react'
import { ConfigProvider } from 'antd'
import {
  filterSelectOptions,
  flattenSelectOptions,
  type CustomSelectOption,
} from '@/components/custom.select.helpers'

export type SelectOption = CustomSelectOption

export interface CustomSelectProps<TValue = never> {
  'aria-label'?: string
  id?: string
  value?: TValue | React.Key | React.Key[] | (string | number)[] | string | number
  defaultValue?: TValue | React.Key | React.Key[] | (string | number)[] | string | number
  onChange?: (val: TValue) => void
  options?: SelectOption[]
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  allowClear?: boolean
  className?: string
  style?: React.CSSProperties
  size?: 'sm' | 'md' | 'lg'
  showSearch?: boolean
  searchPlaceholder?: string
  mode?: 'single' | 'multiple' | 'tags'
  multiple?: boolean
  status?: 'error' | 'warning'
  searchValue?: string
  onSearch?: (search: string) => void
  onBlur?: () => void
  filterOption?: boolean | ((inputValue: string, option?: SelectOption) => boolean)
  notFoundContent?: React.ReactNode
  optionFilterProp?: string
  maxCount?: number
  labelRender?: (props: { value: unknown; label: React.ReactNode }) => React.ReactNode
  maxTagCount?: number
}

interface PopoverCoords {
  top: number
  left: number
  width: number
  placement: 'bottom' | 'top'
}

export function CustomSelect<TValue = never>({
  'aria-label': ariaLabel,
  id: propId,
  value,
  defaultValue,
  onChange,
  options = [],
  placeholder,
  disabled: disabledProp,
  loading = false,
  allowClear = false,
  className = '',
  style,
  size = 'md',
  showSearch,
  searchPlaceholder,
  mode = 'single',
  multiple = false,
  status,
  searchValue,
  onSearch,
  onBlur,
  filterOption,
  notFoundContent,
  maxCount,
  labelRender,
}: CustomSelectProps<TValue>) {
  const { componentDisabled } = ConfigProvider.useConfig()
  const disabled = disabledProp ?? componentDisabled ?? false
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const defaultPlaceholder = placeholder ?? (isVi ? 'Chọn lựa chọn...' : 'Select option...')
  const defaultSearchPlaceholder =
    searchPlaceholder ??
    (placeholder
      ? isVi
        ? `Tìm ${placeholder.replace(/^chọn\s+/i, '').replace(/\.+$/, '').toLowerCase()}...`
        : `Search ${placeholder.toLowerCase()}...`
      : isVi
        ? 'Tìm kiếm...'
        : 'Search...')

  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [coords, setCoords] = useState<PopoverCoords>({
    top: 0,
    left: 0,
    width: 260,
    placement: 'bottom',
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1)

  const containerRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const generatedId = useId()
  const selectId = propId || generatedId

  const isMultiple = mode === 'multiple' || multiple === true
  const enableSearch = showSearch ?? true

  const emitChange = useCallback(
    (nextValue: unknown) => {
      if (!onChange) return
      ;(onChange as (val: unknown) => void)(nextValue)
    },
    [onChange],
  )

  const selectedValues = useMemo<Array<string | number>>(() => {
    if (!isMultiple) return []
    if (Array.isArray(value)) return value.map((item) => (typeof item === 'number' ? item : String(item)))
    if (value !== undefined && value !== null && value !== '') {
      return [typeof value === 'number' ? value : String(value)]
    }
    if (Array.isArray(defaultValue)) {
      return defaultValue.map((item) => (typeof item === 'number' ? item : String(item)))
    }
    return []
  }, [isMultiple, value, defaultValue])

  const singleValue = useMemo<string | number>(() => {
    if (isMultiple) return ''
    if (value !== undefined && value !== null && !Array.isArray(value)) {
      return typeof value === 'number' ? value : String(value)
    }
    if (defaultValue !== undefined && defaultValue !== null && !Array.isArray(defaultValue)) {
      return typeof defaultValue === 'number' ? defaultValue : String(defaultValue)
    }
    return ''
  }, [isMultiple, value, defaultValue])

  const flatOptions = useMemo(() => flattenSelectOptions(options), [options])

  const selectedSingleOption = useMemo(
    () =>
      flatOptions.find(
        (opt) => opt.value !== undefined && String(opt.value) === String(singleValue),
      ),
    [flatOptions, singleValue],
  )

  const defaultResetOption = useMemo(
    () =>
      flatOptions.find(
        (opt) =>
          opt.value === '' ||
          String(opt.value).toUpperCase() === 'ALL',
      ),
    [flatOptions],
  )

  const currentSearchTerm = searchValue !== undefined ? searchValue : searchTerm

  const filteredOptions = useMemo(
    () => filterSelectOptions(options, currentSearchTerm, filterOption),
    [options, currentSearchTerm, filterOption],
  )

  const flatFilteredOptions = useMemo(
    () => flattenSelectOptions(filteredOptions),
    [filteredOptions],
  )

  const updatePopoverPosition = useCallback(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const desiredWidth = Math.min(Math.max(rect.width, 260), Math.min(380, viewportWidth - 24))
    const estimatedHeight = Math.min(
      Math.max(flatOptions.length * 44 + (enableSearch ? 116 : 64), 160),
      376,
    )
    const spaceBelow = viewportHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const placement: 'bottom' | 'top' =
      spaceBelow < estimatedHeight && spaceAbove > spaceBelow ? 'top' : 'bottom'

    let left = rect.left
    if (left + desiredWidth > viewportWidth - 12) {
      left = Math.max(12, rect.right - desiredWidth)
    }
    left = Math.max(12, left)

    const top =
      placement === 'bottom'
        ? Math.min(viewportHeight - 12, rect.bottom + 8)
        : Math.max(12, rect.top - 8)

    setCoords({
      top,
      left,
      width: desiredWidth,
      placement,
    })
  }, [flatOptions.length, enableSearch])

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      updatePopoverPosition()
      const frameId = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      })
      return () => cancelAnimationFrame(frameId)
    }
    setVisible(false)
    const timer = setTimeout(() => {
      setMounted(false)
    }, 180)
    return () => clearTimeout(timer)
  }, [isOpen, updatePopoverPosition])

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        containerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return
      }
      setIsOpen(false)
      onBlur?.()
    }

    const handleReposition = () => {
      updatePopoverPosition()
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [isOpen, updatePopoverPosition, onBlur])

  useEffect(() => {
    if (isOpen && enableSearch) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 40)
      return () => clearTimeout(timer)
    }
  }, [isOpen, enableSearch])

  const hasSelectedValue = isMultiple
    ? selectedValues.length > 0
    : singleValue !== '' &&
      singleValue !== undefined &&
      singleValue !== null

  const canClearSingle =
    !isMultiple &&
    hasSelectedValue &&
    (allowClear ||
      (defaultResetOption !== undefined &&
        String(singleValue) !== String(defaultResetOption.value)))

  const canClearTrigger = !disabled && (isMultiple ? selectedValues.length > 0 : allowClear && hasSelectedValue)

  const handleToggle = () => {
    if (disabled || loading) return
    if (!isOpen) {
      setSearchTerm('')
      setHighlightedIndex(-1)
      setIsOpen(true)
    } else {
      setIsOpen(false)
      onBlur?.()
    }
  }

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (disabled) return
    if (isMultiple) {
      emitChange([])
    } else if (allowClear) {
      emitChange('')
    } else if (defaultResetOption) {
      emitChange(defaultResetOption.value)
    } else {
      emitChange('')
    }
  }

  const handleOptionSelect = useCallback(
    (option: SelectOption) => {
      if (disabled || option.disabled || option.value === undefined) return
      if (isMultiple) {
        const exists = selectedValues.some((v) => String(v) === String(option.value))
        if (!exists && maxCount && selectedValues.length >= maxCount) return
        const nextValues = exists
          ? selectedValues.filter((v) => String(v) !== String(option.value))
          : [...selectedValues, option.value]
        emitChange(nextValues)
      } else {
        emitChange(option.value)
        setIsOpen(false)
      }
    },
    [disabled, isMultiple, selectedValues, maxCount, emitChange],
  )

  const handleSelectAll = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (!isMultiple || disabled) return
    const selectable = flatFilteredOptions
      .filter((opt) => !opt.disabled && opt.value !== undefined)
      .map((opt) => opt.value as string | number)
    const merged = Array.from(new Set([...selectedValues, ...selectable]))
    const nextValues = maxCount ? merged.slice(0, maxCount) : merged
    emitChange(nextValues)
  }

  const handleKeyNavigation = (event: React.KeyboardEvent) => {
    if (!isOpen) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setIsOpen(false)
      onBlur?.()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) =>
        flatFilteredOptions.length === 0 ? -1 : (prev + 1) % flatFilteredOptions.length,
      )
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) =>
        flatFilteredOptions.length === 0
          ? -1
          : prev <= 0
            ? flatFilteredOptions.length - 1
            : prev - 1,
      )
      return
    }
    if (event.key === 'Enter' && highlightedIndex >= 0 && flatFilteredOptions[highlightedIndex]) {
      event.preventDefault()
      handleOptionSelect(flatFilteredOptions[highlightedIndex])
    }
  }

  const renderTriggerContent = () => {
    if (labelRender && !isMultiple) {
      return labelRender({ value, label: selectedSingleOption?.label })
    }

    if (isMultiple) {
      if (selectedValues.length === 0) {
        return (
          <span className="truncate font-medium text-slate-400 dark:text-slate-500">
            {defaultPlaceholder}
          </span>
        )
      }

      const firstMatch = flatOptions.find(
        (opt) => opt.value !== undefined && String(opt.value) === String(selectedValues[0]),
      )
      const singleItemLabel = firstMatch
        ? labelRender
          ? labelRender({ value: firstMatch.value, label: firstMatch.label })
          : firstMatch.label ?? String(firstMatch.value)
        : String(selectedValues[0])

      const summaryLabel =
        selectedValues.length === 1
          ? singleItemLabel
          : placeholder || (isVi ? 'Mục đã chọn' : 'Selected items')

      return (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex h-5.5 min-w-[22px] shrink-0 items-center justify-center rounded-[8px] bg-blue-50 px-1.5 text-[11px] font-extrabold text-blue-600 tabular-nums dark:bg-indigo-950/75 dark:text-indigo-300">
            {selectedValues.length}
          </span>
          <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
            {summaryLabel}
          </span>
        </div>
      )
    }

    if (selectedSingleOption) {
      return (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {selectedSingleOption.icon && (
            <span className="shrink-0 text-blue-600 dark:text-indigo-400">
              {selectedSingleOption.icon}
            </span>
          )}
          <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
            {selectedSingleOption.label ?? String(selectedSingleOption.value)}
          </span>
          {selectedSingleOption.badge && (
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                selectedSingleOption.badgeClass ||
                'bg-blue-50 text-blue-600 dark:bg-indigo-950/70 dark:text-indigo-300'
              }`}
            >
              {selectedSingleOption.badge}
            </span>
          )}
        </div>
      )
    }

    if (singleValue !== '' && singleValue !== undefined && singleValue !== null) {
      const strVal = String(singleValue)
      if (loading) {
        return (
          <span className="truncate font-medium text-slate-400 dark:text-slate-500">
            {isVi ? 'Đang tải...' : 'Loading...'}
          </span>
        )
      }
      if (/^[0-9a-fA-F]{24}$/.test(strVal)) {
        return (
          <span className="truncate font-medium text-slate-400 dark:text-slate-500">
            {defaultPlaceholder}
          </span>
        )
      }
      return (
        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
          {strVal}
        </span>
      )
    }

    return (
      <span className="truncate font-medium text-slate-400 dark:text-slate-500">
        {defaultPlaceholder}
      </span>
    )
  }

  let runningFlatIndex = -1

  const renderOptionRow = (option: SelectOption) => {
    runningFlatIndex += 1
    const itemIndex = runningFlatIndex
    const isSelected =
      option.value !== undefined &&
      (isMultiple
        ? selectedValues.some((v) => String(v) === String(option.value))
        : String(singleValue) === String(option.value))
    const isHighlighted = itemIndex === highlightedIndex

    return (
      <button
        key={String(option.value)}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={disabled || option.disabled}
        onMouseEnter={() => setHighlightedIndex(itemIndex)}
        onClick={() => handleOptionSelect(option)}
        className={`group flex w-full items-center gap-3 rounded-[12px] border-[1.5px] px-3 py-2.5 text-left text-[13px] transition-all duration-150 cursor-pointer ${
          isSelected
            ? isHighlighted
              ? 'border-slate-300 bg-blue-50/90 text-blue-700 font-semibold dark:border-slate-500 dark:bg-indigo-950/60 dark:text-indigo-300'
              : 'border-blue-200/80 bg-blue-50/90 text-blue-700 font-semibold hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:border-slate-500'
            : isHighlighted
              ? 'border-slate-300 bg-slate-100/80 text-slate-800 font-medium dark:border-slate-500 dark:bg-slate-800/75 dark:text-slate-100'
              : 'border-transparent text-slate-700 font-medium hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
        } ${option.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
      >
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-150 ${
            isSelected
              ? 'bg-blue-600 text-white shadow-2xs dark:bg-indigo-500'
              : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900 dark:group-hover:border-indigo-400'
          }`}
        >
          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
        </span>

        {option.icon && (
          <span
            className={`shrink-0 ${
              isSelected
                ? 'text-blue-600 dark:text-indigo-400'
                : 'text-slate-400 dark:text-slate-400'
            }`}
          >
            {option.icon}
          </span>
        )}

        <span className="min-w-0 flex-1 truncate">
          {option.label ?? String(option.value)}
        </span>

        {option.badge && (
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
              option.badgeClass ||
              'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {option.badge}
          </span>
        )}
      </button>
    )
  }

  const sizeClasses = {
    sm: 'min-h-[34px] h-auto px-3.5 py-1 text-xs rounded-full gap-2',
    md: 'min-h-[40px] h-auto px-4 py-1.5 text-[13px] rounded-full gap-2',
    lg: 'min-h-[46px] h-auto px-4.5 py-2 text-sm rounded-full gap-2.5',
  }

  const hasExplicitWidth = Boolean(
    (className && /\b(w|min-w|max-w)-\S+/.test(className)) ||
      (style && (style.width !== undefined || style.minWidth !== undefined)),
  )

  const selectedCountDisplay = isMultiple
    ? selectedValues.length
    : hasSelectedValue
      ? 1
      : 0

  const popoverNode =
    mounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            onKeyDown={handleKeyNavigation}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.placement === 'top' ? 'translateY(-100%)' : undefined,
            }}
            className={`z-[9999] overflow-hidden rounded-[20px] border border-slate-200/90 bg-white p-2.5 shadow-[0_16px_42px_-10px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 transition-[opacity,transform] duration-180 ease-[cubic-bezier(0.16,1,0.3,1)] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.72)] dark:ring-white/10 ${
              visible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {enableSearch && (
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-indigo-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={defaultSearchPlaceholder}
                  value={currentSearchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value)
                    setHighlightedIndex(0)
                    onSearch?.(event.target.value)
                  }}
                  className="h-9 w-full rounded-[12px] border border-slate-200 bg-slate-50/75 pl-9 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
                {currentSearchTerm && (
                  <button
                    type="button"
                    aria-label={isVi ? 'Xóa từ khóa' : 'Clear search'}
                    onClick={() => {
                      setSearchTerm('')
                      onSearch?.('')
                      searchInputRef.current?.focus()
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 px-1 pb-2 text-xs dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {isVi ? 'Đã chọn' : 'Selected'}:{' '}
                <strong className="font-bold text-slate-700 dark:text-slate-200">
                  {selectedCountDisplay}
                </strong>
              </span>

              <div className="flex items-center gap-3">
                {isMultiple && flatFilteredOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                  >
                    {isVi ? 'Chọn tất cả' : 'Select all'}
                  </button>
                )}
                {(isMultiple ? selectedValues.length > 0 : canClearSingle) && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="font-semibold text-rose-500 transition-colors hover:text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                  >
                    {isVi ? 'Bỏ chọn' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            <div
              ref={listRef}
              role="listbox"
              aria-multiselectable={isMultiple || undefined}
              onMouseLeave={() => setHighlightedIndex(-1)}
              className="max-h-[260px] space-y-1.5 overflow-y-auto p-1 custom-scrollbar"
            >
              {filteredOptions.length > 0 ? (
                filteredOptions.map((item, idx) => {
                  if (item.options && Array.isArray(item.options)) {
                    if (item.options.length === 0) return null
                    return (
                      <div key={`group-${idx}`} className="space-y-1 pt-1 first:pt-0">
                        <div className="flex items-center gap-1.5 px-2.5 pb-0.5 pt-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-500/60" />
                          <span>{item.label}</span>
                        </div>
                        {item.options.map((opt) => renderOptionRow(opt))}
                      </div>
                    )
                  }
                  return renderOptionRow(item)
                })
              ) : (
                <div className="py-6 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
                  {notFoundContent ??
                    (isVi ? 'Không có tùy chọn phù hợp' : 'No matching options')}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyNavigation}
      style={style}
      className={`relative ${hasExplicitWidth ? 'shrink-0' : 'w-full'} ${className}`}
    >
      <button
        id={selectId}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between border text-left transition-all duration-200 select-none cursor-pointer ${sizeClasses[size]} ${
          isOpen
            ? 'border-blue-500 bg-white ring-2 ring-blue-500/20 shadow-xs dark:border-indigo-400 dark:bg-slate-900 dark:ring-indigo-400/20'
            : status === 'error'
              ? 'border-rose-400 bg-white ring-2 ring-rose-500/15 dark:bg-slate-900'
              : 'border-slate-200/95 bg-white hover:border-blue-300 dark:border-slate-700/90 dark:bg-slate-900 dark:hover:border-indigo-500/70'
        } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 truncate">
          {renderTriggerContent()}
        </div>

        <div className="ml-2 flex shrink-0 items-center gap-1.5">
          {canClearTrigger && (
            <span
              role="button"
              tabIndex={0}
              aria-label={isVi ? 'Xóa lựa chọn' : 'Clear selection'}
              onClick={handleClear}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  event.stopPropagation()
                  if (isMultiple) emitChange([])
                  else emitChange('')
                }
              }}
              className="rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}

          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-indigo-400" />
          ) : (
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-400 ${
                isOpen ? 'rotate-180 text-blue-600 dark:text-indigo-400' : ''
              }`}
            />
          )}
        </div>
      </button>

      {popoverNode}
    </div>
  )
}
