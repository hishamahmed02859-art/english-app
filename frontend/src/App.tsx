import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ArabicVisibilityProvider } from './contexts/ArabicVisibilityContext';
import { ServerWake } from './components/ServerWake';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminPage } from './pages/AdminPage';
import { AILabPage } from './pages/AILabPage';
import { DashboardPage } from './pages/DashboardPage';
import { LessonPage } from './pages/LessonPage';
import { LandingPage } from './pages/LandingPage';
import { PublicFeedbackPage } from './pages/PublicFeedbackPage';
import { InfoPage } from './pages/InfoPage';
import { LevelLessonsPage } from './pages/LevelLessonsPage';
import { LevelsPage } from './pages/LevelsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { PlacementPage } from './pages/PlacementPage';
import { ExamPage } from './pages/ExamPage';
import { PracticePage } from './pages/PracticePage';
import { ProfilePage } from './pages/ProfilePage';
import { FeedbackPage } from './pages/FeedbackPage';
import { RegisterPage } from './pages/RegisterPage';
import { RolePlayPage } from './pages/RolePlayPage';
import { VocabularyPage } from './pages/VocabularyPage';

export default function App() {
  return (
    <ArabicVisibilityProvider>
      <ServerWake />
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<InfoPage kind="about" />} />
      <Route path="/privacy" element={<InfoPage kind="privacy" />} />
      <Route path="/terms" element={<InfoPage kind="terms" />} />
      <Route path="/contact" element={<PublicFeedbackPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/placement" element={<PlacementPage />} />
        <Route path="/assessment" element={<ExamPage kind="placement" />} />
        <Route path="/exam/level/:code" element={<ExamPage kind="level" />} />
        <Route path="/exam/final" element={<ExamPage kind="final" />} />
        <Route path="/levels" element={<LevelsPage />} />
        <Route path="/levels/:code" element={<LevelLessonsPage />} />
        <Route path="/lessons/:id" element={<LessonPage />} />
        <Route path="/tutor" element={<AILabPage />} />
        <Route path="/roleplay" element={<RolePlayPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ArabicVisibilityProvider>
  );
}
