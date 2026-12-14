// Trang quản trị VocabularyImportPage trong giao diện Admin.
import { useState, useEffect } from 'react'
import { ChevronLeft, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { toast } from '@/store/toast.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { VocabularyImportDropzone } from '@/features/vocabulary/components/vocabulary.import.dropzone'
import {
  VocabularyImportHistoryTable,
  type ImportBatch,
} from '@/features/vocabulary/components/vocabulary.import.history.table'
import { queryClient } from '@/config/query.config'
import { vocabAdminKeys } from '@/features/vocabulary/keys/vocabulary.admin.keys'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const HISTORY_STORAGE_KEY = 'lingosphere_admin_vocab_import_history'

function splitList(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean)
  if (!val) return []
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function normalizeRowToVocabularyPayload(row: Record<string, unknown>): Record<string, unknown> | null {
  const word = String(row['Từ vựng'] || row['word'] || row['Word'] || row['w'] || '').trim()
  if (!word) return null

  const lexicalType = String(row['Loại mục từ'] || row['lexical_type'] || row['t'] || 'word').trim() || 'word'
  const cefrLevel = String(row['Trình độ'] || row['cefr_level'] || row['level'] || row['l'] || 'B1')
    .trim()
    .toUpperCase() || 'B1'
  const pronunciation = String(
    row['Phiên âm IPA'] || row['IPA'] || row['ipa'] || row['pronunciation'] || row['p'] || ''
  ).trim()

  const rawMeanings = Array.isArray(row.meanings) ? row.meanings : Array.isArray(row.m) ? row.m : null
  if (rawMeanings && rawMeanings.length > 0) {
    return {
      word,
      lexical_type: lexicalType,
      cefr_level: cefrLevel,
      ...(pronunciation ? { pronunciation } : {}),
      source: String(row.source || row.src || 'curated'),
      meanings: rawMeanings,
    }
  }

  const pos = String(row['Từ loại'] || row['part_of_speech'] || row['pos'] || 'noun')
    .trim()
    .toLowerCase()
  const definitionVi = String(
    row['Định nghĩa (VI)'] ||
      row['definition_vi'] ||
      row['Nghĩa tiếng Việt'] ||
      row['Định nghĩa (EN)'] ||
      row['definition'] ||
      row['Definition'] ||
      ''
  ).trim()
  const shortMeaningVi = String(
    row['Nghĩa ngắn gọn'] || row['short_meaning_vi'] || row['short_meaning'] || ''
  ).trim()
  const exampleEn = String(
    row['Ví dụ (EN)'] || row['Ví dụ'] || row['example_en'] || row['example'] || row['Example'] || ''
  ).trim()
  const exampleVi = String(
    row['Dịch ví dụ (VI)'] || row['example_vi'] || row['Ví dụ (VI)'] || ''
  ).trim()

  return {
    word,
    lexical_type: lexicalType,
    cefr_level: cefrLevel,
    ...(pronunciation ? { pronunciation } : {}),
    source: 'curated',
    meanings: [
      {
        meaning_order: 1,
        part_of_speech: pos || 'noun',
        definition_vi: definitionVi,
        short_meaning_vi: shortMeaningVi || definitionVi.slice(0, 80),
        synonyms: splitList(row['Đồng nghĩa'] ?? row['synonyms']),
        antonyms: splitList(row['Trái nghĩa'] ?? row['antonyms']),
        collocations: splitList(row['Collocations'] ?? row['collocations']),
        examples:
          exampleEn || exampleVi
            ? [{ sentence_en: exampleEn, sentence_vi: exampleVi }]
            : [],
        is_primary: true,
      },
    ],
  }
}

export function VocabularyImportPage() {
  useUiLanguage()
  const navigate = useNavigate()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [importType, setImportType] = useState<'CSV' | 'JSON' | 'EXCEL'>('CSV')
  const [isImporting, setIsImporting] = useState(false)
  const [history, setHistory] = useState<ImportBatch[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 20)))
    } catch {
      // ignore storage quota errors
    }
  }, [history])

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        'Từ vựng': 'resilient',
        'Loại mục từ': 'word',
        'Trình độ': 'B2',
        'Phiên âm IPA': '/rɪˈzɪl.jənt/',
        'Từ loại': 'adjective',
        'Nghĩa ngắn gọn': 'Kiên cường, mau phục hồi',
        'Định nghĩa (VI)': 'Kiên cường, có khả năng phục hồi nhanh chóng sau khó khăn.',
        'Ví dụ (EN)': 'The local economy is remarkably resilient.',
        'Dịch ví dụ (VI)': 'Nền kinh tế địa phương phục hồi đáng kinh ngạc.',
        'Đồng nghĩa': 'strong, adaptable, tough',
        'Trái nghĩa': 'fragile, weak',
        Collocations: 'resilient economy, remarkably resilient',
      },
      {
        'Từ vựng': 'collaborate',
        'Loại mục từ': 'word',
        'Trình độ': 'B1',
        'Phiên âm IPA': '/kəˈlæb.ə.reɪt/',
        'Từ loại': 'verb',
        'Nghĩa ngắn gọn': 'Hợp tác, cộng tác',
        'Định nghĩa (VI)': 'Hợp tác, cùng làm việc với người khác để đạt mục tiêu chung.',
        'Ví dụ (EN)': 'We have collaborated on several projects.',
        'Dịch ví dụ (VI)': 'Chúng tôi đã hợp tác trong nhiều dự án.',
        'Đồng nghĩa': 'cooperate, team up',
        'Trái nghĩa': 'compete, oppose',
        Collocations: 'collaborate with, collaborate on a project',
      },
    ]

    if (importType === 'JSON') {
      const jsonSamples = templateRows.map((r) => normalizeRowToVocabularyPayload(r))
      const blob = new Blob([JSON.stringify(jsonSamples, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'LingoSphere_Vocabulary_Template.json'
      a.click()
      URL.revokeObjectURL(url)
      return
    }

    const ws = XLSX.utils.json_to_sheet(templateRows)
    if (importType === 'CSV') {
      const csv = '\uFEFF' + XLSX.utils.sheet_to_csv(ws)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'LingoSphere_Vocabulary_Template.csv'
      a.click()
      URL.revokeObjectURL(url)
      return
    }

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'VocabTemplate')
    XLSX.writeFile(wb, 'LingoSphere_Vocabulary_Template.xlsx')
  }

  const handleStartImport = async () => {
    if (!selectedFile) {
      toast.error(tUi('Vui lòng chọn một tệp dữ liệu trước khi tiếp tục'))
      return
    }

    setIsImporting(true)
    try {
      const fileNameLower = selectedFile.name.toLowerCase()
      let rawRows: Record<string, unknown>[] = []

      if (importType === 'JSON' || fileNameLower.endsWith('.json')) {
        const text = await selectedFile.text()
        const parsed = JSON.parse(text)
        rawRows = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.items)
          ? parsed.items
          : []
      } else {
        const buffer = await selectedFile.arrayBuffer()
        const wb = XLSX.read(buffer, { type: 'array' })
        const sheetName = wb.SheetNames[0]
        const ws = wb.Sheets[sheetName]
        rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
      }

      const items = rawRows
        .map(normalizeRowToVocabularyPayload)
        .filter((item): item is Record<string, unknown> => item !== null)

      if (items.length === 0) {
        toast.error(tUi('File dữ liệu không có dòng từ vựng nào hợp lệ'))
        return
      }

      const CHUNK_SIZE = 25
      let successCount = 0
      let duplicateCount = 0
      let failedCount = 0

      for (let i = 0; i < items.length; i += CHUNK_SIZE) {
        const chunk = items.slice(i, i + CHUNK_SIZE)
        const res = await vocabularyService.bulkImportVocabulary(chunk, true)
        successCount += res.success || 0
        duplicateCount += res.duplicate || 0
        failedCount += res.failed || 0
      }

      const newBatch: ImportBatch = {
        id: `imp-${Date.now()}`,
        name: selectedFile.name,
        source_type: fileNameLower.endsWith('.json')
          ? 'JSON'
          : fileNameLower.endsWith('.csv')
          ? 'CSV'
          : importType,
        total_items: items.length,
        items_success: successCount,
        items_failed: failedCount,
        items_duplicate: duplicateCount,
        status: successCount === 0 && failedCount > 0 ? 'FAILED' : 'COMPLETED',
        created_at: new Date().toLocaleString('vi-VN', { hour12: false }),
      }
      setHistory((prev) => [newBatch, ...prev])
      setSelectedFile(null)
      await queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
      toast.success(
        tUi('Hoàn tất: {{v0}}/{{v1}} từ mới (kèm tự tạo audio US/UK)', { v0: successCount, v1: items.length }) +
          (duplicateCount > 0 ? tUi(', {{v0}} từ trùng', { v0: duplicateCount }) : '') +
          (failedCount > 0 ? tUi(', {{v0}} lỗi', { v0: failedCount }) : '')
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Có lỗi xảy ra khi nhập tệp từ vựng')
      toast.error(msg)
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/vocabulary')}
            className="p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shadow-xs"
            type="button"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {tUi('Nhập Từ Vựng Hàng Loạt (Bulk Import)')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {tUi('Hỗ trợ CSV, Excel (.xlsx) và JSON đầy đủ trường dữ liệu kèm tự động tạo audio US/UK')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="flex items-center gap-1.5 h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{tUi('Tải file')} {importType} {tUi('mẫu')}</span>
        </button>
      </div>

      <VocabularyImportDropzone
        selectedFile={selectedFile}
        importType={importType}
        isImporting={isImporting}
        onFileSelect={setSelectedFile}
        onImportTypeChange={setImportType}
        onStartImport={handleStartImport}
      />

      <VocabularyImportHistoryTable batches={history} />
    </div>
  )
}
