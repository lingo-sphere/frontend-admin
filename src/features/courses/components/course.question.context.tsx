// Bộ chọn ngữ cảnh và chủ điểm ngữ pháp cho câu hỏi khóa học.

import { ConfigProvider, TreeSelect } from 'antd'
import { BookOpen, ChevronDown, Network } from 'lucide-react'
import { useGrammarTree } from '@/features/practice/hooks/use.grammar.admin'
import { usePracticeContexts } from '@/features/practice/hooks/use.practice.contexts'

export function CourseQuestionContext({
  index,
  value,
  grammar,
  isVi,
  onChange,
  onGrammarChange,
}: {
  index: number
  value?: string | null
  grammar?: string | null
  isVi: boolean
  onChange: (value: string | null) => void
  onGrammarChange: (value: string | null) => void
}) {
  const { contexts, isLoading, error } = usePracticeContexts()
  const grammarTree = useGrammarTree()
  const id = `course-question-context-${index}`
  const selectClassName =
    '!w-full !rounded-full !border-slate-200 !bg-white !px-4 !text-[13px] !font-medium hover:!border-indigo-300 dark:!border-slate-700 dark:!bg-slate-900 dark:!text-slate-200'
  const selectClassNames = {
    placeholder: '!text-slate-400',
    popup: {
      root: '!rounded-2xl !border !border-slate-200 !p-2 !shadow-xl dark:!border-slate-700 dark:!bg-slate-900',
    },
  }
  return (
    <ConfigProvider
      theme={{ token: { borderRadius: 8, controlHeight: 40, fontSize: 13 } }}
    >
      <div className="mt-3 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-800/30 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={id}
            className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <Network className="size-4 text-indigo-500" aria-hidden="true" />
            {isVi ? 'Ngữ cảnh luyện tập' : 'Practice context'}
          </label>
          <TreeSelect
            id={id}
            aria-label={
              isVi
                ? `Ngữ cảnh câu ${index + 1}`
                : `Context for question ${index + 1}`
            }
            className={selectClassName}
            classNames={selectClassNames}
            popupMatchSelectWidth
            suffixIcon={
              <ChevronDown
                className="size-4 text-slate-400"
                aria-hidden="true"
              />
            }
            allowClear
            showSearch
            treeDataSimpleMode
            treeNodeFilterProp="title"
            value={value || undefined}
            loading={isLoading}
            placeholder={
              isVi ? 'Chọn ngữ cảnh nếu có' : 'Select a context if available'
            }
            treeData={contexts.map((context) => ({
              id: context._id,
              value: context._id,
              pId: context.parent_id,
              title: isVi
                ? context.name_vi ||
                  context.name_en ||
                  context.name ||
                  context.code
                : context.name_en ||
                  context.name ||
                  context.name_vi ||
                  context.code,
            }))}
            onChange={(next) => onChange(next || null)}
          />
          {error && (
            <span role="status" className="text-xs text-rose-600">
              {isVi
                ? 'Không tải được danh sách ngữ cảnh.'
                : 'Could not load contexts.'}
            </span>
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`${id}-grammar`}
            className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <BookOpen className="size-4 text-indigo-500" aria-hidden="true" />
            {isVi ? 'Chủ điểm ngữ pháp' : 'Grammar topic'}
          </label>
          <TreeSelect
            id={`${id}-grammar`}
            aria-label={
              isVi
                ? `Ngữ pháp câu ${index + 1}`
                : `Grammar topic for question ${index + 1}`
            }
            className={selectClassName}
            classNames={selectClassNames}
            popupMatchSelectWidth
            suffixIcon={
              <ChevronDown
                className="size-4 text-slate-400"
                aria-hidden="true"
              />
            }
            allowClear
            showSearch
            treeDataSimpleMode
            treeNodeFilterProp="title"
            value={grammar || undefined}
            loading={grammarTree.isLoading}
            placeholder={
              isVi
                ? 'Chọn nếu câu có nội dung ngữ pháp'
                : 'Select if applicable'
            }
            treeData={(grammarTree.data || []).map((row) => ({
              id: row._id,
              value: row._id,
              pId: row.parent_id,
              title: row.name_vi || row.name_en || row.code,
            }))}
            onChange={(next) => onGrammarChange(next || null)}
          />
          {grammarTree.error && (
            <span role="status" className="text-xs text-rose-600">
              {isVi
                ? 'Không tải được chủ điểm ngữ pháp.'
                : 'Could not load grammar topics.'}
            </span>
          )}
        </div>
      </div>
    </ConfigProvider>
  )
}
