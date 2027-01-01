import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import DmsPage from './pages/DmsPage';
import ExplorePage from './pages/ExplorePage';
import SearchPage from './pages/SearchPage';
import WaitingRoomPage from './pages/WaitingRoomPage';
import BlindChatPage from './pages/BlindChatPage';
import MutualRevealPage from './pages/MutualRevealPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import MatchDetailPage from './pages/MatchDetailPage';
import SafetyCentrePage from './pages/SafetyCentrePage';

function RequireAuth({ children }) {
  const { isAuthenticated, authLoading } = useApp();
  if (authLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

function RequireAuthAndProfile({ children }) {
  const { user, isAuthenticated, authLoading } = useApp();
  if (authLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  if (!user.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

function RequireChat({ children }) {
  const { id } = useParams();
  const { chats } = useApp();
  return chats.some((c) => c.id === id) ? children : <Navigate to="/dms" replace />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuthAndProfile><DashboardPage /></RequireAuthAndProfile>} />
          <Route path="/dms" element={<RequireAuthAndProfile><DmsPage /></RequireAuthAndProfile>} />
          <Route path="/explore" element={<RequireAuthAndProfile><ExplorePage /></RequireAuthAndProfile>} />
          <Route path="/search" element={<RequireAuthAndProfile><SearchPage /></RequireAuthAndProfile>} />
          <Route path="/waiting-room" element={<RequireAuthAndProfile><WaitingRoomPage /></RequireAuthAndProfile>} />
          <Route path="/chat/:id" element={<RequireAuthAndProfile><RequireChat><BlindChatPage /></RequireChat></RequireAuthAndProfile>} />
          <Route path="/reveal/:id" element={<RequireAuthAndProfile><RequireChat><MutualRevealPage /></RequireChat></RequireAuthAndProfile>} />
          <Route path="/settings" element={<RequireAuthAndProfile><SettingsPage /></RequireAuthAndProfile>} />
          <Route path="/profile" element={<RequireAuthAndProfile><ProfilePage /></RequireAuthAndProfile>} />
          <Route path="/profile/:id" element={<RequireAuthAndProfile><RequireChat><MatchDetailPage /></RequireChat></RequireAuthAndProfile>} />
          <Route path="/safety" element={<SafetyCentrePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
