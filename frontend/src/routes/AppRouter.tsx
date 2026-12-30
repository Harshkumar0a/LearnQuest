import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, AuthShell, ProtectedRoute, PublicOnlyRoute } from '@/components/layout';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { ContentManagementPage } from '@/pages/ContentManagementPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { FlashcardsPage } from '@/pages/FlashcardsPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { LoginPage } from '@/pages/LoginPage';
import { McqPracticePage } from '@/pages/McqPracticePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { RewardsPage } from '@/pages/RewardsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SignupPage } from '@/pages/SignupPage';
import { StorageManagementPage } from '@/pages/StorageManagementPage';
import { SubjectDetailPage } from '@/pages/SubjectDetailPage';
import { SubjectsPage } from '@/pages/SubjectsPage';
import { SyllabusImportPage } from '@/pages/SyllabusImportPage';
import { TestResultsPage } from '@/pages/TestResultsPage';
import { TestSetupPage } from '@/pages/TestSetupPage';
import { TopicLearningPage } from '@/pages/TopicLearningPage';

/**
 * Uses HashRouter for full GitHub Pages compatibility (no 404 refresh issues).
 */
export function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        {/* Public authentication routes (redirect signed-in users to /) */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        {/* Onboarding requires an authenticated session */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AuthShell />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>
        </Route>

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          {/* Distraction-free focus shells */}
          <Route path="/practice" element={<McqPracticePage />} />
          <Route path="/practice/:sessionId" element={<McqPracticePage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/tests/:testId" element={<McqPracticePage />} />

          {/* Primary responsive app shell */}
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/subjects/:subjectId" element={<SubjectDetailPage />} />
            <Route path="/subjects/:subjectId/modules" element={<SubjectDetailPage />} />
            <Route path="/syllabus-import" element={<SyllabusImportPage />} />
            <Route path="/content" element={<ContentManagementPage />} />
            <Route path="/topics/:topicId" element={<TopicLearningPage />} />
            <Route path="/tests/setup" element={<TestSetupPage />} />
            <Route path="/tests/:testId/results" element={<TestResultsPage />} />
            <Route path="/storage" element={<StorageManagementPage />} />
            <Route path="/ai-notes" element={<Navigate to="/storage" replace />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/rewards" element={<RewardsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </HashRouter>
  );
}
