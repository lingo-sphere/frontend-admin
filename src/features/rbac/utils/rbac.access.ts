// Nguồn sự thật duy nhất kiểm tra quyền truy cập route, menu và phân định quyền chỉ dành cho Admin.

export interface RbacAccessContext {
  isAdmin: boolean
  can: (method: string, apiPath: string) => boolean
}

export const SYSTEM_ROLE_NAMES = new Set(['ADMIN', 'INSTRUCTOR', 'STUDENT'])

export const NON_STAFF_ROLE_NAMES = new Set(['STUDENT', 'GUEST'])

export function isStaffRole(role?: string | null): boolean {
  const normalized = (role || '').trim().toUpperCase()
  return Boolean(normalized && !NON_STAFF_ROLE_NAMES.has(normalized))
}

export const ESSENTIAL_ADMIN_API_KEYS = new Set<string>([
  'GET:/roles',
  'POST:/roles',
  'GET:/roles/:id',
  'PUT:/roles/:id',
  'DELETE:/roles/:id',
  'POST:/roles/assign/:userId',
  'GET:/permissions',
  'POST:/permissions/sync',
  'GET:/permissions/:id',
  'PUT:/permissions/:id',
  'DELETE:/permissions/:id',
  'POST:/auth/admin/users',
  'POST:/auth/admin/users/:userId/update',
])

export function isEssentialAdminPermission(method?: string, apiPath?: string): boolean {
  if (!method || !apiPath) return false
  return ESSENTIAL_ADMIN_API_KEYS.has(`${method.toUpperCase()}:${apiPath.trim()}`)
}

export const ADMIN_ONLY_API_KEYS = new Set<string>([
  'POST:/auth/admin/users',
  'POST:/auth/admin/users/:userId/update',
  'GET:/roles',
  'POST:/roles',
  'GET:/roles/:id',
  'PUT:/roles/:id',
  'DELETE:/roles/:id',
  'POST:/roles/assign/:userId',
  'POST:/roles/seed-default',
  'GET:/permissions',
  'POST:/permissions/sync',
  'GET:/permissions/:id',
  'PUT:/permissions/:id',
  'DELETE:/permissions/:id',
  'GET:/ai/admin/usage-logs',
  'GET:/ai/admin/azure-speech/usage-logs',
  'GET:/ai/admin/performance-logs',
  'POST:/ai/admin/performance-logs/:executionId/review',
  'POST:/ai/generate',
  'GET:/ai/models',
  'POST:/ai/models',
  'GET:/ai/prompts',
  'POST:/ai/prompts',
  'GET:/ai/admin/config/provider',
  'PUT:/ai/admin/config/provider',
  'GET:/ai/admin/config/free-limits',
  'PUT:/ai/admin/config/free-limits',
  'GET:/ai/admin/users/:userId/quota',
  'PUT:/ai/admin/users/:userId/quota',
  'POST:/ai/admin/users/:userId/quota/reset',
  'POST:/ai/admin/quotas/reset-all',
  'PATCH:/community/room/title',
  'POST:/community/moderators',
  'DELETE:/community/moderators/:userId',
  'PATCH:/courses/:id/approval-status',
  'POST:/media/cleanup-temp',
  'GET:/media/storage/usage',
  'GET:/media/storage-usage',
  'POST:/notifications/templates',
  'GET:/notifications/templates',
  'POST:/notifications/campaigns',
  'POST:/notifications/cron/run-daily-reminders',
  'POST:/practice/admin/submission-requests/:skill/:id/retry',
  'POST:/progress/measurement-profiles',
  'GET:/progress/monitoring/betterstack',
  'GET:/progress/analytics/posthog',
  'POST:/users/achievements',
  'POST:/users/subscriptions/plans',
  'PUT:/users/subscriptions/plans/:id',
  'GET:/users/subscriptions/orders',
  'POST:/users/subscriptions/orders/:orderCode/simulate',
  'POST:/users/subscriptions/subscribe',
  'POST:/users/admin/:userId/reset-data',
  'PATCH:/users/admin/:userId/subscription',
])

export function isAdminOnlyPermission(method?: string, apiPath?: string): boolean {
  if (!method || !apiPath) return false
  return ADMIN_ONLY_API_KEYS.has(`${method.toUpperCase()}:${apiPath.trim()}`)
}

export function canAccessNavItem(navItem: string, ctx: RbacAccessContext): boolean {
  if (ctx.isAdmin) return true
  const { can } = ctx

  if (
    navItem === 'dashboard' ||
    navItem === 'admin-profile' ||
    navItem.startsWith('admin-profile:') ||
    navItem === 'login' ||
    navItem === 'forbidden' ||
    navItem === '403' ||
    navItem === 'not-found' ||
    navItem === '404'
  ) {
    return true
  }

  if (
    navItem === 'admins' ||
    navItem === 'admin-user-create' ||
    navItem.startsWith('admin-user-') ||
    navItem === 'access_control' ||
    navItem === 'roles' ||
    navItem === 'role-create' ||
    navItem.startsWith('role-edit:') ||
    navItem.startsWith('role-form:') ||
    navItem === 'permissions' ||
    navItem === 'analytics' ||
    navItem === 'progress' ||
    navItem === 'analytics-posthog' ||
    navItem === 'posthog' ||
    navItem === 'monitoring-betterstack' ||
    navItem === 'betterstack' ||
    navItem === 'settings' ||
    navItem === 'settings-plans' ||
    navItem === 'settings-ai' ||
    navItem === 'ai-management' ||
    navItem === 'ai-teacher' ||
    navItem === 'ai'
  ) {
    return false
  }

  if (navItem === 'users' || navItem === 'users-list') {
    return can('GET', '/users/admin/users')
  }

  if (navItem.startsWith('exam-attempt:')) {
    return (
      can('GET', '/exams/admin/attempts/:attemptId/result') ||
      can('GET', '/exams/admin/placement-attempts') ||
      can('GET', '/exams/admin/toeic-attempts')
    )
  }

  if (navItem.startsWith('user-profile:')) {
    return can('GET', '/users/admin/users') || can('GET', '/users/profile/:userId')
  }

  if (navItem === 'courses' || navItem === 'courses-list') {
    return (
      can('GET', '/courses/teacher/my-courses') ||
      can('POST', '/courses') ||
      can('PUT', '/courses/:id') ||
      can('DELETE', '/courses/:id')
    )
  }

  if (navItem === 'course-create') {
    return can('POST', '/courses')
  }

  if (navItem.startsWith('course-edit:') || navItem.startsWith('course-form:')) {
    return can('PUT', '/courses/:id')
  }

  if (
    navItem === 'course-learners' ||
    navItem.startsWith('course-scores:')
  ) {
    return (
      can('GET', '/progress/teacher/courses/:courseId/students') ||
      can('GET', '/progress/teacher/courses/:courseId/students/:userId/detail')
    )
  }

  if (navItem.startsWith('learner-reminders:')) {
    return can('GET', '/notifications/admin/learners/:userId/reminders')
  }

  if (navItem === 'course-qna') {
    return (
      can('GET', '/courses/admin/qna') ||
      can('POST', '/courses/qna/:qnaId/answers')
    )
  }

  if (navItem === 'course-exams' || navItem === 'toeic-tests' || navItem === 'exams') {
    return (
      can('POST', '/exams') ||
      can('PUT', '/exams/:id') ||
      can('DELETE', '/exams/:id') ||
      can('GET', '/exams/admin/toeic-attempts')
    )
  }

  if (
    navItem === 'course-exam-create' ||
    navItem === 'toeic-exam-create' ||
    navItem === 'placement-test-create'
  ) {
    return can('POST', '/exams')
  }

  if (
    navItem.startsWith('course-exam-questions:') ||
    navItem.startsWith('toeic-exam-questions:') ||
    navItem.startsWith('placement-test-questions:')
  ) {
    return can('POST', '/exams/:id/questions') || can('PUT', '/exams/:id')
  }

  if (navItem === 'placement-tests') {
    return (
      can('GET', '/exams/admin/placement-attempts') ||
      can('POST', '/exams') ||
      can('PUT', '/exams/:id')
    )
  }

  if (navItem === 'practice-speaking-submissions' || navItem === 'practice-writing-submissions') {
    return (
      can('GET', '/practice/admin/submissions/:skill') ||
      can('GET', '/practice/admin/work-queue') ||
      can('GET', '/practice/admin/independent-queue')
    )
  }

  if (navItem.startsWith('practice-submission-review:')) {
    return (
      can('GET', '/practice/admin/submissions/:skill/:id') ||
      can('GET', '/practice/admin/submissions/:skill') ||
      can('GET', '/practice/admin/independent-queue')
    )
  }

  if (navItem === 'course-submissions' || navItem.startsWith('course-submissions:')) {
    return (
      can('GET', '/progress/teacher/courses/:courseId/submissions') ||
      can('GET', '/progress/teacher/courses/:courseId/test-sessions') ||
      can('GET', '/progress/teacher/courses/:courseId/grading-queue') ||
      can('GET', '/progress/teacher/independent/queue')
    )
  }

  if (navItem.startsWith('course-test-session-detail:')) {
    return (
      can('GET', '/progress/teacher/courses/:courseId/test-sessions/:sessionId') ||
      can('GET', '/progress/teacher/courses/:courseId/test-sessions') ||
      can('GET', '/progress/teacher/independent/queue')
    )
  }

  if (navItem === 'submissions') {
    return (
      canAccessNavItem('practice-speaking-submissions', ctx) ||
      canAccessNavItem('course-submissions', ctx)
    )
  }

  if (navItem === 'vocabulary') {
    return (
      can('POST', '/vocabulary/lexical-items') ||
      can('PUT', '/vocabulary/lexical-items/:id') ||
      can('POST', '/vocabulary/bulk-import') ||
      can('GET', '/vocabulary/contributions') ||
      can('GET', '/vocabulary/admin/flashcards/decks') ||
      can('POST', '/vocabulary/topics') ||
      can('PUT', '/vocabulary/topics/:id') ||
      can('DELETE', '/vocabulary/topics/:id') ||
      can('GET', '/vocabulary/admin/toeic-tips')
    )
  }

  if (navItem === 'vocab-create') {
    return can('POST', '/vocabulary/lexical-items')
  }

  if (navItem.startsWith('vocab-edit:') || navItem.startsWith('vocabulary-form:')) {
    return can('PUT', '/vocabulary/lexical-items/:id')
  }

  if (navItem === 'vocabulary-import') {
    return (
      can('POST', '/vocabulary/bulk-import') ||
      can('POST', '/vocabulary/ingest') ||
      can('POST', '/vocabulary/ingest/batch')
    )
  }

  if (navItem === 'public-decks') {
    return (
      can('GET', '/vocabulary/admin/flashcards/decks') ||
      can('POST', '/vocabulary/flashcards/decks') ||
      can('PUT', '/vocabulary/flashcards/decks/:id')
    )
  }

  if (navItem === 'practice-contexts') {
    return (
      can('POST', '/practice/contexts') ||
      can('PUT', '/practice/contexts/:id') ||
      can('PUT', '/practice/contexts/reorder') ||
      can('DELETE', '/practice/contexts/:id')
    )
  }

  if (navItem === 'practice-listening' || navItem === 'practice' || navItem === 'practice-exercises') {
    return (
      can('GET', '/practice/admin/listening/:type') ||
      can('POST', '/practice/admin/listening/:type') ||
      can('PUT', '/practice/admin/listening/:type/:id') ||
      can('DELETE', '/practice/admin/listening/:type/:id')
    )
  }

  if (navItem === 'practice-reading') {
    return (
      can('GET', '/practice/admin/reading') ||
      can('POST', '/practice/admin/reading') ||
      can('PUT', '/practice/admin/reading/:id') ||
      can('DELETE', '/practice/admin/reading/:id')
    )
  }

  if (navItem === 'practice-speaking') {
    return (
      can('GET', '/practice/admin/speaking') ||
      can('POST', '/practice/admin/speaking') ||
      can('PUT', '/practice/admin/speaking/:id') ||
      can('DELETE', '/practice/admin/speaking/:id')
    )
  }

  if (navItem === 'practice-writing') {
    return (
      can('GET', '/practice/admin/writing') ||
      can('POST', '/practice/admin/writing') ||
      can('PUT', '/practice/admin/writing/:id') ||
      can('DELETE', '/practice/admin/writing/:id')
    )
  }

  if (navItem === 'practice-grammar') {
    return (
      can('GET', '/practice/admin/grammar/:kind') ||
      can('GET', '/practice/admin/grammar/tree') ||
      can('GET', '/vocabulary/admin/grammar-points') ||
      can('GET', '/vocabulary/admin/toeic-tips')
    )
  }

  if (navItem === 'practice-ipa') {
    return (
      can('GET', '/practice/admin/ipa-exercises') ||
      can('GET', '/vocabulary/admin/ipa-symbols') ||
      can('PUT', '/vocabulary/admin/ipa-symbols/:id')
    )
  }

  if (navItem === 'community') {
    return (
      can('PUT', '/community/room/settings') ||
      can('PATCH', '/community/room/title') ||
      can('POST', '/community/messages/:id/pin') ||
      can('POST', '/community/messages/:id/unpin') ||
      can('DELETE', '/community/messages/:id') ||
      can('GET', '/community/moderators') ||
      can('GET', '/community/banned-members') ||
      can('POST', '/community/ban') ||
      can('POST', '/community/mute') ||
      can('POST', '/community/kick')
    )
  }

  if (navItem === 'notifications') {
    return (
      can('POST', '/notifications') ||
      can('PUT', '/notifications/:id/pin') ||
      can('GET', '/notifications/admin/learners/:userId/reminders')
    )
  }

  return false
}
