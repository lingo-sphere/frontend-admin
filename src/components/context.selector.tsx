// Component chọn Practice Context phân cấp đồng bộ thiết kế ô select chuẩn toàn hệ thống.

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { ChevronDown, X, Search, Check } from 'lucide-react'
import { matchesSelectSearch } from '@/components/custom.select.helpers'
import { usePracticeContexts } from '@/features/practice/hooks/use.practice.contexts'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface ContextSelectorProps {
  value?: string | null;
  onChange: (contextId: string | null) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
}

export function ContextSelector({
  value,
  onChange,
  disabled = false,
  className = "",
  placeholder = tUi('Chọn ngữ cảnh...'),
}: ContextSelectorProps) {
  useUiLanguage()
  const { contexts, isLoading } = usePracticeContexts();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedL0, setExpandedL0] = useState<string | null>(null);
  const [expandedL1, setExpandedL1] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const level0Contexts = useMemo(
    () => contexts.filter((c) => c.level === 0),
    [contexts]
  );
  const level1Contexts = useMemo(
    () => contexts.filter((c) => c.level === 1),
    [contexts]
  );
  const level2Contexts = useMemo(
    () => contexts.filter((c) => c.level === 2),
    [contexts]
  );

  const selectedContext = useMemo(() => {
    if (!value) return null;
    return contexts.find((c) => c._id === value);
  }, [value, contexts]);

  const breadcrumb = useMemo(() => {
    if (!selectedContext) return [];
    const parts: string[] = [];

    if (selectedContext.level === 2) {
      const l1 = level1Contexts.find(
        (c) => c._id === selectedContext.parent_id
      );
      if (l1) {
        const l0 = level0Contexts.find((c) => c._id === l1.parent_id);
        if (l0) parts.push(l0.name);
        parts.push(l1.name);
      }
      parts.push(selectedContext.name);
    } else if (selectedContext.level === 1) {
      const l0 = level0Contexts.find(
        (c) => c._id === selectedContext.parent_id
      );
      if (l0) parts.push(l0.name);
      parts.push(selectedContext.name);
    } else {
      parts.push(selectedContext.name);
    }
    return parts;
  }, [selectedContext, level0Contexts, level1Contexts]);

  const getLevel1Children = useCallback(
    (parentId: string) => level1Contexts.filter((c) => c.parent_id === parentId),
    [level1Contexts]
  );
  const getLevel2Children = useCallback(
    (parentId: string) => level2Contexts.filter((c) => c.parent_id === parentId),
    [level2Contexts]
  );

  const filteredLevel0 = useMemo(() => {
    if (!searchTerm.trim()) return level0Contexts;
    return level0Contexts.filter(
      (l0) =>
        matchesSelectSearch(l0.name, searchTerm) ||
        (l0.name_vi ? matchesSelectSearch(l0.name_vi, searchTerm) : false) ||
        getLevel1Children(l0._id).some(
          (l1) =>
            matchesSelectSearch(l1.name, searchTerm) ||
            (l1.name_vi ? matchesSelectSearch(l1.name_vi, searchTerm) : false) ||
            getLevel2Children(l1._id).some(
              (l2) =>
                matchesSelectSearch(l2.name, searchTerm) ||
                (l2.name_vi ? matchesSelectSearch(l2.name_vi, searchTerm) : false)
            )
        )
    );
  }, [searchTerm, level0Contexts, getLevel1Children, getLevel2Children]);

  useEffect(() => {
    if (selectedContext && !isOpen) {
      if (selectedContext.level === 2) {
        const l1 = level1Contexts.find(
          (c) => c._id === selectedContext.parent_id
        );
        if (l1) {
          const l0 = level0Contexts.find((c) => c._id === l1.parent_id);
          if (l0) {
            setExpandedL0(l0._id);
            setExpandedL1(l1._id);
          }
        }
      } else if (selectedContext.level === 1) {
        const l0 = level0Contexts.find(
          (c) => c._id === selectedContext.parent_id
        );
        if (l0) {
          setExpandedL0(l0._id);
          setExpandedL1(null);
        }
      }
    }
  }, [selectedContext, isOpen, level0Contexts, level1Contexts]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedL0("");
    setExpandedL1("");
    onChange(null);
  };

  const displayText = useMemo(() => {
    if (!selectedContext) return placeholder;
    return breadcrumb.join(" › ");
  }, [selectedContext, breadcrumb, placeholder]);

  if (isLoading) {
    return (
      <div
        className={`h-8 w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-lg ${className}`}
      />
    );
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
          disabled
            ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-50 dark:border-slate-700 dark:bg-slate-800'
            : isOpen
              ? 'cursor-pointer border-blue-500 bg-white ring-2 ring-blue-500/20 dark:border-indigo-400 dark:bg-slate-900 dark:ring-indigo-400/20'
              : 'cursor-pointer border-slate-200/95 bg-white hover:border-blue-300 dark:border-slate-700/90 dark:bg-slate-900 dark:hover:border-indigo-500/70'
        }`}
      >
        <span
          className={`truncate ${
            selectedContext
              ? 'text-slate-800 dark:text-slate-100'
              : 'font-medium text-slate-400 dark:text-slate-500'
          }`}
        >
          {displayText}
        </span>
        <div className="ml-2 flex shrink-0 items-center gap-1.5">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label={tUi('Xóa ngữ cảnh')}
              onClick={handleClear}
              className="rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-blue-600 dark:text-indigo-400' : ''
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-[20px] border border-slate-200/90 bg-white p-2.5 shadow-[0_16px_42px_-10px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 dark:border-slate-700/80 dark:bg-slate-900 dark:ring-white/10">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-indigo-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={tUi('Tìm kiếm ngữ cảnh...')}
              className="h-9 w-full rounded-[12px] border border-slate-200 bg-slate-50/75 pl-9 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-100 dark:focus:border-indigo-400"
              autoFocus
            />
          </div>

          <div className="mb-2 flex items-center justify-between border-b border-slate-100 px-1 pb-2 text-xs dark:border-slate-800">
            <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {tUi('Đã chọn:')} <strong className="font-bold text-slate-700 dark:text-slate-200">{selectedContext ? 1 : 0}</strong>
            </span>
            {selectedContext && (
              <button
                type="button"
                onClick={handleClear}
                className="font-semibold text-rose-500 hover:text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
              >
                {tUi('Bỏ chọn')}
              </button>
            )}
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto p-1 custom-scrollbar">
            {filteredLevel0.map((l0) => {
              const l1Children = getLevel1Children(l0._id);
              const isExpandedL0 = expandedL0 === l0._id;

              return (
                <div key={l0._id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedL0(isExpandedL0 ? null : l0._id);
                      setExpandedL1(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-[12px] border-[1.5px] px-3 py-2 text-left text-[13px] transition-all cursor-pointer ${
                      selectedContext?._id === l0._id
                        ? 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-transparent font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                    }`}
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                        isExpandedL0 ? 'rotate-0 text-blue-600' : '-rotate-90'
                      }`}
                    />
                    <span className="truncate">{l0.name}</span>
                  </button>

                  {isExpandedL0 &&
                    l1Children.map((l1) => {
                      const l2Children = getLevel2Children(l1._id);
                      const isExpandedL1 = expandedL1 === l1._id;
                      const isSelected = selectedContext?._id === l1._id;

                      return (
                        <div key={l1._id} className="ml-4 space-y-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onChange(l1._id);
                                setIsOpen(false);
                              }}
                              className={`group flex flex-1 items-center gap-2.5 rounded-[12px] border-[1.5px] px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'border-transparent font-medium text-slate-600 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                              }`}
                            >
                              <span
                                className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full transition-all ${
                                  isSelected
                                    ? 'bg-blue-600 text-white dark:bg-indigo-500'
                                    : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900'
                                }`}
                              >
                                {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                              </span>
                              <span className="truncate">{l1.name}</span>
                            </button>
                            {l2Children.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedL1(isExpandedL1 ? null : l1._id);
                                }}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform ${
                                    isExpandedL1 ? 'rotate-0 text-blue-600' : '-rotate-90'
                                  }`}
                                />
                              </button>
                            )}
                          </div>

                          {isExpandedL1 &&
                            l2Children.map((l2) => {
                              const isL2Selected = value === l2._id;
                              return (
                                <button
                                  key={l2._id}
                                  type="button"
                                  onClick={() => {
                                    onChange(l2._id);
                                    setIsOpen(false);
                                  }}
                                  className={`group ml-4 flex w-[calc(100%-1rem)] items-center gap-2.5 rounded-[12px] border-[1.5px] px-2.5 py-1.5 text-left text-xs transition-all cursor-pointer ${
                                    isL2Selected
                                      ? 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300'
                                      : 'border-transparent font-medium text-slate-500 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                                  }`}
                                >
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-all ${
                                      isL2Selected
                                        ? 'bg-blue-600 text-white dark:bg-indigo-500'
                                        : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900'
                                    }`}
                                  >
                                    {isL2Selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                  </span>
                                  <span className="truncate">{l2.name}</span>
                                </button>
                              );
                            })}
                        </div>
                      );
                    })}
                </div>
              );
            })}

            {filteredLevel0.length === 0 && (
              <div className="py-5 text-center text-xs font-medium text-slate-400">
                {tUi('Không tìm thấy ngữ cảnh phù hợp')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
