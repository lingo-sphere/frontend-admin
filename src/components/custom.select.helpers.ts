// Hàm tiện ích chuẩn hóa tìm kiếm tiếng Việt không dấu và làm phẳng danh sách lựa chọn cho CustomSelect.

import type * as React from 'react'

export interface CustomSelectOption {
  value?: string | number
  label?: React.ReactNode
  badge?: string
  badgeClass?: string
  icon?: React.ReactNode
  disabled?: boolean
  searchText?: string
  options?: CustomSelectOption[]
}

export function normalizeSelectSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
}

export function matchesSelectSearch(text: string, query: string): boolean {
  const normalizedQuery = normalizeSelectSearch(query)
  if (!normalizedQuery) return true
  return normalizeSelectSearch(text).includes(normalizedQuery)
}

export function extractOptionSearchableText(option: CustomSelectOption): string {
  if (option.searchText) return normalizeSelectSearch(option.searchText)
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return normalizeSelectSearch(String(option.label))
  }
  return normalizeSelectSearch(String(option.value ?? ''))
}

export function flattenSelectOptions(options: CustomSelectOption[]): CustomSelectOption[] {
  const list: CustomSelectOption[] = []
  const traverse = (items: CustomSelectOption[]) => {
    for (const item of items) {
      if (item.options && Array.isArray(item.options)) {
        traverse(item.options)
      }
      if (item.value !== undefined) {
        list.push(item)
      }
    }
  }
  traverse(options)
  return list
}

export function filterSelectOptions(
  options: CustomSelectOption[],
  query: string,
  filterOption?: boolean | ((inputValue: string, option?: CustomSelectOption) => boolean),
): CustomSelectOption[] {
  if (filterOption === false) return options
  const normalizedQuery = normalizeSelectSearch(query)
  if (!normalizedQuery) return options

  const matchSingle = (opt: CustomSelectOption) => {
    if (typeof filterOption === 'function') {
      return filterOption(query, opt)
    }
    return extractOptionSearchableText(opt).includes(normalizedQuery)
  }

  return options.reduce<CustomSelectOption[]>((acc, opt) => {
    if (opt.options && Array.isArray(opt.options)) {
      const matchingChildren = opt.options.filter(matchSingle)
      if (matchingChildren.length > 0) {
        acc.push({ ...opt, options: matchingChildren })
      }
    } else if (matchSingle(opt)) {
      acc.push(opt)
    }
    return acc
  }, [])
}
