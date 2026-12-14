// Custom hook quan ly state form tao va sua khoa hoc, dong bo tai lieu va cau hoi luyen tap.

import { useState, useEffect, useRef, type FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import type { CourseFormData, CourseModule } from '@/features/courses/components/course.basic.info.tab'
import type { Course } from '@/features/courses/schemas/course.schema'
import { courseService } from '@/features/courses/services/course.service'
import { userService } from '@/features/users/services/user.service'
import { pathToNavItem, navItemToPath } from '@/routes/navigation'
import { authStore, useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { validateCourseFormData, generateCourseR2Folder } from '@/features/courses/helpers/course.helper'
import { queryClient } from '@/config/query.config'
import { courseAdminKeys } from '@/features/courses/keys/course.admin.keys'
import { tUi } from '@/i18n/ui.text'

const LEGACY_HARDCODED_AUTHOR_TITLES = new Set([
  'Quản trị viên học thuật',
  'Giảng viên chuyên môn',
  'Nhân sự học thuật',
])

export function useCourseForm(editCourseId?: string, isVi: boolean = true) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeNavItem = pathToNavItem(pathname)
  const setActiveNavItem = (target: string) => navigate(navItemToPath(target))
  const currentUser = useAuthStore((state) => state.user)
  const currentProfile = useAuthStore((state) => state.profile)
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser)

  const currentCourseId =
    editCourseId ||
    (activeNavItem.startsWith('course-edit:') ? activeNavItem.split(':')[1] : undefined) ||
    (pathname.startsWith('/courses/') && !pathname.includes('/courses/create')
      ? pathname.split('/courses/')[1].replace('/edit', '')
      : undefined)

  const isEditMode = Boolean(currentCourseId && currentCourseId !== 'create')

  const [randomFolderSuffix] = useState<string>(() => Math.random().toString(36).substring(2, 8))
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatusText, setSubmitStatusText] = useState('')
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null)
  const initialModulesSnapshotRef = useRef<string>('')

  const [formData, setFormData] = useState<CourseFormData>(() => {
    const profile = authStore.getState().profile
    const user = authStore.getState().user
    const resolvedName = profile?.full_name || user?.full_name || ''
    const resolvedEmail = profile?.email || user?.email || ''
    const resolvedAvatar = profile?.avatar_url || user?.avatar_url || ''
    const resolvedTitle = profile?.academic_title?.trim() || ''
    const resolvedBio = profile?.bio || ''

    return {
      title: '',
      slug: '',
      description: '',
      category: 'TOEIC_2_SKILLS',
      target_score: 550,
      price: 0,
      discount_price: 0,
      thumbnail_url: '',
      document_url: '',
      document_name: '',
      is_published: true,
      author_id: user?.user_id || profile?.user_id || '',
      author_name: resolvedName,
      author_email: resolvedEmail,
      author_avatar: resolvedAvatar,
      author_title: resolvedTitle,
      author_bio: resolvedBio,
      final_test_passing_score: 70,
      final_test_duration_minutes: 60,
      final_test_questions: [],
      final_test_audio_url: '',
      final_test_speaking_prompt: '',
      final_test_speaking_file_url: '',
      final_test_writing_prompt: '',
      final_test_writing_file_url: '',
      modules: [],
    }
  })

  useEffect(() => {
    if (!currentProfile) {
      fetchCurrentUser()
    }
  }, [currentProfile, fetchCurrentUser])

  useEffect(() => {
    if (!isEditMode && (currentProfile || currentUser)) {
      setFormData((prev) => {
        const resolvedName = currentProfile?.full_name || currentUser?.full_name || ''
        const resolvedEmail = currentProfile?.email || currentUser?.email || ''
        const resolvedAvatar = currentProfile?.avatar_url || currentUser?.avatar_url || ''
        const resolvedTitle = currentProfile?.academic_title?.trim() || ''
        const resolvedBio = currentProfile?.bio || ''

        if (
          !prev.author_name ||
          (resolvedTitle && prev.author_title !== resolvedTitle) ||
          (resolvedBio && !prev.author_bio)
        ) {
          return {
            ...prev,
            author_id: prev.author_id || currentUser?.user_id || currentProfile?.user_id || '',
            author_name: prev.author_name || resolvedName,
            author_email: prev.author_email || resolvedEmail,
            author_avatar: prev.author_avatar || resolvedAvatar,
            author_title: resolvedTitle || prev.author_title,
            author_bio: prev.author_bio || resolvedBio,
          }
        }
        return prev
      })
    }
  }, [isEditMode, currentProfile, currentUser])

  useEffect(() => {
    if (isEditMode && currentCourseId) {
      loadCourseData(currentCourseId)
    }
  }, [currentCourseId, isEditMode])

  const loadCourseData = async (courseId: string) => {
    setIsLoading(true)
    try {
      const course = await courseService.getCourseById(courseId)
      if (course) {
        const rawCurriculum = course.curriculum || course.modules || []

        const mappedModules = rawCurriculum.map((m, mIdx) => {
          const rawLessons = (m.lessons || []) as Array<Record<string, unknown>>
          return {
            id: (m._id || m.id || `mod-${mIdx}`) as string,
            title: (m.title || '') as string,
            description: (m.description || '') as string,
            module_order:
              typeof m.module_order === 'number'
                ? m.module_order
                : typeof m.order_index === 'number'
                ? m.order_index
                : mIdx + 1,
            is_free_preview: Boolean(m.is_free_preview),
            challenge_test_exam_id: m.challenge_test_exam_id as string | undefined,
            challenge_duration_minutes: typeof m.assessment_config?.duration_minutes === 'number' ? m.assessment_config.duration_minutes : m.challenge_duration_minutes ?? 15,
            challenge_passing_score:
              typeof m.challenge_passing_score === 'number' ? m.challenge_passing_score : 80,
            challenge_questions: (m.challenge_questions ||
              []) as CourseFormData['final_test_questions'],
            post_mini_test_exam_id: m.post_mini_test_exam_id as string | undefined,
            post_mini_passing_score:
              typeof m.post_mini_passing_score === 'number' ? m.post_mini_passing_score : 60,
            post_mini_questions: (m.post_mini_questions ||
              []) as CourseFormData['final_test_questions'],
            passing_score:
              typeof m.passing_score === 'number'
                ? m.passing_score
                : typeof m.post_mini_passing_score === 'number'
                ? m.post_mini_passing_score
                : 70,
            test_questions: (m.test_questions ||
              m.post_mini_questions ||
              m.challenge_questions ||
              []) as CourseFormData['final_test_questions'],
            test_audio_url: (m.test_audio_url ||
              m.challenge_audio_url ||
              m.audio_url ||
              '') as string,
            challenge_audio_url: (m.challenge_audio_url ||
              m.test_audio_url ||
              m.audio_url ||
              '') as string,
            audio_url: (m.audio_url || m.test_audio_url || m.challenge_audio_url || '') as string,
            assessment_config: m.assessment_config || undefined,
            speaking_prompt: (m.speaking_prompt || '') as string,
            speaking_file_url: (m.speaking_file_url || '') as string,
            writing_prompt: (m.writing_prompt || '') as string,
            writing_file_url: (m.writing_file_url || '') as string,
            theory_file_url: (m.theory_file_url || '') as string,
            theory_file_name: (m.theory_file_name || '') as string,
            created_at_timestamp: m.created_at
              ? new Date(m.created_at as string).getTime()
              : Date.now() + mIdx * 1000,
            lessons: rawLessons.map((l, lIdx) => ({
              id: (l._id || l.id || `les-${lIdx}`) as string,
              title: (l.title || '') as string,
              video_url: (l.video_url || '') as string,
              duration_minutes:
                typeof l.duration_minutes === 'number'
                  ? l.duration_minutes
                  : typeof l.duration_seconds === 'number'
                  ? l.duration_seconds >= 60
                    ? Math.round(l.duration_seconds / 60)
                    : Number((l.duration_seconds / 60).toFixed(2))
                  : 10,
              duration_seconds:
                typeof l.duration_seconds === 'number'
                  ? l.duration_seconds
                  : typeof l.duration_minutes === 'number'
                  ? l.duration_minutes * 60
                  : undefined,
              content: (l.content || l.content_html || '') as string,
              is_preview: Boolean(l.is_preview || l.is_free_preview),
              lesson_order:
                typeof l.lesson_order === 'number'
                  ? l.lesson_order
                  : typeof l.order_index === 'number'
                  ? l.order_index
                  : lIdx + 1,
            })),
          }
        })

        const authorId = (course.author_id as string | undefined) || ''
        const authorProfile = authorId
          ? await userService.getProfileById(authorId).catch(() => null)
          : null
        const rawCourseAuthorTitle = String(course.author_title || '').trim()
        const resolvedAuthorTitle =
          authorProfile?.academic_title?.trim() ||
          (LEGACY_HARDCODED_AUTHOR_TITLES.has(rawCourseAuthorTitle)
            ? ''
            : rawCourseAuthorTitle)

        setFormData({
          title: (course.title || '') as string,
          slug: (course.slug || '') as string,
          description: (course.description || '') as string,
          category: (course.category || 'TOEIC_2_SKILLS') as CourseFormData['category'],
          target_score: typeof course.target_score === 'number' ? course.target_score : 500,
          price: typeof course.price === 'number' ? course.price : 0,
          discount_price:
            typeof course.discount_price === 'number' ? course.discount_price : 0,
          thumbnail_url: (course.thumbnail_url || '') as string,
          document_url: (course.document_url || '') as string,
          document_name: (course.document_name || '') as string,
          is_published:
            typeof course.is_published === 'boolean' ? course.is_published : true,
          author_id: authorId || undefined,
          author_name: (authorProfile?.full_name || course.author_name || '') as string,
          author_email: (authorProfile?.email || course.author_email || undefined) as string | undefined,
          author_avatar: (authorProfile?.avatar_url || course.author_avatar || '') as string,
          author_title: resolvedAuthorTitle,
          author_bio: (authorProfile?.bio || course.author_bio || '') as string,
          pre_test_exam_id: course.pre_test_exam_id as string | undefined,
          final_test_exam_id: course.final_test_exam_id as string | undefined,
          final_test_duration_minutes: typeof course.assessment_config?.duration_minutes === 'number' ? course.assessment_config.duration_minutes : course.final_test_duration_minutes ?? 60,
          final_test_passing_score:
            typeof course.final_test_passing_score === 'number'
              ? course.final_test_passing_score
              : 70,
          final_test_questions: (course.final_test_questions ||
            []) as CourseFormData['final_test_questions'],
          final_test_audio_url: (course.final_test_audio_url || '') as string,
          assessment_config: course.assessment_config || undefined,
          final_test_speaking_prompt: (course.final_test_speaking_prompt || '') as string,
          final_test_speaking_file_url: (course.final_test_speaking_file_url || '') as string,
          final_test_writing_prompt: (course.final_test_writing_prompt || '') as string,
          final_test_writing_file_url: (course.final_test_writing_file_url || '') as string,
          modules: mappedModules,
        })
        initialModulesSnapshotRef.current = JSON.stringify(mappedModules)
      }
    } catch (err: unknown) {
      console.error('Failed to load course details:', err)
      const msg = err instanceof Error ? err.message : tUi('Không thể tải thông tin khóa học')
      toast.error(msg)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const validationError = validateCourseFormData(formData, isVi)
    if (validationError) {
      toast.error(validationError)
      return
    }

    setIsSubmitting(true)
    try {
      const finalCourseInfo: Partial<CourseFormData> = { ...formData }
      const finalModules: CourseModule[] = formData.modules

      setSubmitStatusText(isVi ? 'Đang lưu khóa học vào hệ thống...' : 'Saving course to system...')

      const payload: Partial<Course> = {
        title: finalCourseInfo.title || formData.title,
        slug: finalCourseInfo.slug || formData.slug,
        description: finalCourseInfo.description || formData.description,
        category: finalCourseInfo.category || formData.category,
        target_score: Number(finalCourseInfo.target_score ?? formData.target_score),
        price: Number(finalCourseInfo.price ?? formData.price),
        discount_price: Number(finalCourseInfo.discount_price ?? formData.discount_price),
        thumbnail_url: finalCourseInfo.thumbnail_url || formData.thumbnail_url,
        document_url: finalCourseInfo.document_url || formData.document_url || '',
        document_name: finalCourseInfo.document_name || formData.document_name || '',
        is_published: finalCourseInfo.is_published ?? formData.is_published,
        author_id: finalCourseInfo.author_id || formData.author_id || currentUser?.user_id || '',
        author_name: finalCourseInfo.author_name || formData.author_name || currentUser?.full_name || currentProfile?.full_name || '',
        author_email: finalCourseInfo.author_email || formData.author_email || currentUser?.email || '',
        author_avatar: finalCourseInfo.author_avatar || formData.author_avatar || '',
        author_title:
          finalCourseInfo.author_title ??
          formData.author_title ??
          currentProfile?.academic_title?.trim() ??
          '',
        author_bio: finalCourseInfo.author_bio || formData.author_bio || '',
        pre_test_exam_id: finalCourseInfo.pre_test_exam_id || formData.pre_test_exam_id || undefined,
        final_test_exam_id: finalCourseInfo.final_test_exam_id || formData.final_test_exam_id || undefined,
        final_test_duration_minutes: finalCourseInfo.final_test_duration_minutes ?? formData.final_test_duration_minutes ?? 60,
        final_test_passing_score: Number(finalCourseInfo.final_test_passing_score ?? formData.final_test_passing_score) || 70,
        final_test_questions: finalCourseInfo.final_test_questions || formData.final_test_questions || [],
        final_test_audio_url: finalCourseInfo.final_test_audio_url || formData.final_test_audio_url || '',
        assessment_config: finalCourseInfo.assessment_config || formData.assessment_config
          ? { ...(finalCourseInfo.assessment_config || formData.assessment_config) }
          : undefined,
        final_test_speaking_prompt: finalCourseInfo.final_test_speaking_prompt || formData.final_test_speaking_prompt || '',
        final_test_speaking_file_url: finalCourseInfo.final_test_speaking_file_url || formData.final_test_speaking_file_url || '',
        final_test_writing_prompt: finalCourseInfo.final_test_writing_prompt || formData.final_test_writing_prompt || '',
        final_test_writing_file_url: finalCourseInfo.final_test_writing_file_url || formData.final_test_writing_file_url || '',
      }

      const modulesWereModified =
        !isEditMode ||
        !initialModulesSnapshotRef.current ||
        initialModulesSnapshotRef.current !== JSON.stringify(finalModules)

      if (modulesWereModified) {
        payload.modules = finalModules.map((m, mIdx) => ({
          _id: m.id || `mod-${mIdx}`,
          course_id: isEditMode && currentCourseId ? currentCourseId : '',
          title: m.title,
          description: m.description,
          order_index: mIdx + 1,
          module_order: mIdx + 1,
          theory_file_url: m.theory_file_url || '',
          theory_file_name: m.theory_file_name || '',
          passing_score:
            Number(m.passing_score) ||
            Number(m.post_mini_passing_score) ||
            Number(m.challenge_passing_score) ||
            70,
          test_questions:
            m.test_questions || m.post_mini_questions || m.challenge_questions || [],
          test_audio_url: m.test_audio_url || m.challenge_audio_url || m.audio_url || '',
          challenge_test_exam_id: m.challenge_test_exam_id,
          challenge_duration_minutes: m.assessment_config?.duration_minutes ?? m.challenge_duration_minutes ?? m.duration_minutes ?? 15,
          challenge_passing_score:
            Number(m.passing_score) || Number(m.challenge_passing_score) || 70,
          challenge_questions: m.test_questions || m.challenge_questions || [],
          challenge_audio_url:
            m.challenge_audio_url || m.test_audio_url || m.audio_url || '',
          post_mini_test_exam_id: m.post_mini_test_exam_id,
          post_mini_passing_score:
            Number(m.passing_score) || Number(m.post_mini_passing_score) || 70,
          post_mini_questions: m.test_questions || m.post_mini_questions || [],
          audio_url: m.audio_url || m.test_audio_url || m.challenge_audio_url || '',
          assessment_config: m.assessment_config ? { ...m.assessment_config } : undefined,
          speaking_prompt: m.speaking_prompt || '',
          speaking_file_url: m.speaking_file_url || '',
          writing_prompt: m.writing_prompt || '',
          writing_file_url: m.writing_file_url || '',
          lessons: m.lessons.map((l, lIdx) => ({
            _id: l.id || `les-${lIdx}`,
            module_id: m.id || `mod-${mIdx}`,
            title: l.title,
            lesson_type: l.video_url ? 'VIDEO' : 'READING',
            video_url: l.video_url || '',
            duration_minutes:
              typeof l.duration_minutes === 'number' && l.duration_minutes > 0
                ? l.duration_minutes
                : l.duration_seconds
                ? l.duration_seconds >= 60
                  ? Math.round(l.duration_seconds / 60)
                  : Number((l.duration_seconds / 60).toFixed(2))
                : 10,
            duration_seconds:
              typeof l.duration_seconds === 'number' && l.duration_seconds > 0
                ? l.duration_seconds
                : (Number(l.duration_minutes) || 10) * 60,
            content: l.content || '',
            content_html: l.content || '',
            is_preview: Boolean(l.is_preview),
            is_free_preview: Boolean(l.is_preview),
            order_index: lIdx + 1,
            lesson_order: lIdx + 1,
          })),
        }))
      }
      if (isEditMode && currentCourseId) {
        await courseService.updateCourse(currentCourseId, payload)
        toast.success(tUi('Đã cập nhật khóa học "{{v0}}" thành công!', { v0: formData.title }))
      } else {
        await courseService.createCourse(payload)
        toast.success(tUi('Đã tạo khóa học mới "{{v0}}" thành công!', { v0: formData.title }))
      }

      await queryClient.invalidateQueries({ queryKey: courseAdminKeys.all })
      setActiveNavItem('courses')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Lưu khóa học thất bại')
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
      setSubmitStatusText('')
    }
  }

  const totalLessons = formData.modules.reduce((acc, m) => acc + m.lessons.length, 0)
  const totalDuration = formData.modules.reduce(
    (acc, m) =>
      acc + m.lessons.reduce((lAcc, l) => lAcc + (Number(l.duration_minutes) || 0), 0),
    0
  )

  const courseFolder = generateCourseR2Folder(formData.title, formData.slug, randomFolderSuffix)

  return {
    formData,
    setFormData,
    isEditMode,
    isLoading,
    isSubmitting,
    submitStatusText,
    videoPreviewUrl,
    setVideoPreviewUrl,
    handleSubmit,
    totalLessons,
    totalDuration,
    courseFolder,
    setActiveNavItem,
  }
}
