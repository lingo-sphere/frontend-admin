// Component danh sách câu hỏi đề thi và trạng thái khởi tạo câu hỏi thủ công.
import { BookOpen, Headphones, Mic, PenTool } from 'lucide-react'
import { CourseQuestionContext } from '@/features/courses/components/course.question.context'
import { ExamQuestionCard } from '@/features/exams/components/exam.question.card'
import { EmptyState } from '@/components/empty.state'
import type { ExamQuestionItem } from '@/features/courses/hooks/use.exam.question.editor'

export interface CourseExamQuestionsListProps {
  questions: ExamQuestionItem[]
  filteredQuestions: ExamQuestionItem[]
  isVi: boolean
  is4Skills: boolean
  enableCourseClassification?: boolean
  formPlacementSkills: '2SKILLS' | '4SKILLS'
  uploadingQuestionAudioIdx: number | null
  uploadingQuestionImageIdx: number | null
  onAddQuestion: (skill?: 'READING' | 'LISTENING' | 'SPEAKING' | 'WRITING') => void
  onUpdateQuestion: (index: number, updates: Partial<ExamQuestionItem>) => void
  onOptionChange: (qIndex: number, optIdx: number, val: string) => void
  onDuplicateQuestion: (index: number) => void
  onDeleteQuestion: (index: number) => void
  onRequestUploadAudio: (index: number) => void
  onRequestUploadImage: (index: number) => void
}

export function CourseExamQuestionsList({
  questions,
  filteredQuestions,
  isVi,
  is4Skills,
  enableCourseClassification,
  formPlacementSkills,
  uploadingQuestionAudioIdx,
  uploadingQuestionImageIdx,
  onAddQuestion,
  onUpdateQuestion,
  onOptionChange,
  onDuplicateQuestion,
  onDeleteQuestion,
  onRequestUploadAudio,
  onRequestUploadImage,
}: CourseExamQuestionsListProps) {
  if (questions.length === 0) {
    return (
      <div className="p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/40 min-h-[400px]">
        <EmptyState
          icon={BookOpen}
          title={isVi ? 'Đề thi hiện chưa có câu hỏi nào' : 'No questions in this exam yet'}
          description={
            isVi
              ? 'Chọn loại kỹ năng bên dưới để bắt đầu thêm câu hỏi thủ công cho bài thi này.'
              : 'Choose a skill below to start manually crafting questions for this exam.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onAddQuestion('LISTENING')}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer shadow-xs hover:shadow-indigo-500/20"
              >
                <Headphones className="w-4 h-4" />
                <span>{isVi ? 'Thêm câu Nghe' : 'Add Listening'}</span>
              </button>
              <button
                type="button"
                onClick={() => onAddQuestion('READING')}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all cursor-pointer shadow-xs hover:shadow-violet-500/20"
              >
                <BookOpen className="w-4 h-4" />
                <span>{isVi ? 'Thêm câu Đọc' : 'Add Reading'}</span>
              </button>
              {is4Skills && (
                <>
                  <button
                    type="button"
                    onClick={() => onAddQuestion('SPEAKING')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all cursor-pointer shadow-xs hover:shadow-teal-500/20"
                  >
                    <Mic className="w-4 h-4" />
                    <span>{isVi ? 'Thêm câu Nói' : 'Add Speaking'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddQuestion('WRITING')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-xs hover:shadow-blue-500/20"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>{isVi ? 'Thêm câu Viết' : 'Add Writing'}</span>
                  </button>
                </>
              )}
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/40 min-h-[400px]">
      {filteredQuestions.map((q, filteredIdx) => {
        const actualIdx = questions.findIndex((item) => item.id === q.id)
        const qIndex = actualIdx !== -1 ? actualIdx : filteredIdx

        return (
          <div key={q.id || qIndex}>
          <ExamQuestionCard
            question={q}
            index={qIndex}
            isVi={isVi}
            skillsMode={formPlacementSkills}
            showContextSelector={!enableCourseClassification}
            isUploadingAudio={uploadingQuestionAudioIdx === qIndex}
            isUploadingImage={uploadingQuestionImageIdx === qIndex}
            onUpdate={(updates) => onUpdateQuestion(qIndex, updates)}
            onOptionChange={(optIdx, val) => onOptionChange(qIndex, optIdx, val)}
            onDuplicate={() => onDuplicateQuestion(qIndex)}
            onDelete={() => onDeleteQuestion(qIndex)}
            onRequestUploadAudio={() => onRequestUploadAudio(qIndex)}
            onRequestUploadImage={() => onRequestUploadImage(qIndex)}
          />
          {enableCourseClassification && <CourseQuestionContext index={qIndex} value={q.context_id} grammar={q.grammar_knowledge_id} isVi={isVi} onChange={(value) => onUpdateQuestion(qIndex, { context_id: value })} onGrammarChange={(value) => onUpdateQuestion(qIndex, { grammar_knowledge_id: value })} />}
          </div>
        )
      })}
    </div>
  )
}
