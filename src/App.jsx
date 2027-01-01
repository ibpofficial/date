import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import DmsPage from './pages/DmsPage';
import ExplorePage from './pages/ExplorePage';
import LikedPage from './pages/LikedPage';
import SearchPage from './pages/SearchPage';
import WaitingRoomPage from './pages/WaitingRoomPage';
import BlindChatPage from './pages/BlindChatPage';
import MutualRevealPage from './pages/MutualRevealPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import MatchDetailPage from './pages/MatchDetailPage';
import SafetyCentrePage from './pages/SafetyCentrePage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import AdminPage from './pages/AdminPage';

function LoadingScreen() {
  return (
    <div className="h-[100dvh] w-full bg-[#F8FAFC] flex items-center justify-center">
      <Loader2 className="w-7 h-7 animate-spin text-[#0F172A]" aria-label="Loading" />
    </div>
  );
}

function RequireAuth({ children }) {
  const { isAuthenticated, authLoading } = useApp();
  if (authLoading) return <LoadingScreen />;
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function RequireAuthAndProfile({ children }) {
  const { user, isAuthenticated, authLoading } = useApp();
  if (authLoading) return <LoadingScreen />;
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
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
          <Route path="/" element={<AuthPage />} />
          <Route path="/auth" element={<Navigate to="/" replace />} />
          <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuthAndProfile><DashboardPage /></RequireAuthAndProfile>} />
          <Route path="/dms" element={<RequireAuthAndProfile><DmsPage /></RequireAuthAndProfile>} />
          <Route path="/explore" element={<RequireAuthAndProfile><ExplorePage /></RequireAuthAndProfile>} />
          <Route path="/liked" element={<RequireAuthAndProfile><LikedPage /></RequireAuthAndProfile>} />
          <Route path="/search" element={<RequireAuthAndProfile><SearchPage /></RequireAuthAndProfile>} />
          <Route path="/waiting-room" element={<RequireAuthAndProfile><WaitingRoomPage /></RequireAuthAndProfile>} />
          <Route path="/chat/:id" element={<RequireAuthAndProfile><RequireChat><BlindChatPage /></RequireChat></RequireAuthAndProfile>} />
          <Route path="/reveal/:id" element={<RequireAuthAndProfile><RequireChat><MutualRevealPage /></RequireChat></RequireAuthAndProfile>} />
          <Route path="/settings" element={<RequireAuthAndProfile><SettingsPage /></RequireAuthAndProfile>} />
          <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
          <Route path="/delete-account" element={<RequireAuth><DeleteAccountPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuthAndProfile><ProfilePage /></RequireAuthAndProfile>} />
          <Route path="/profile/:id" element={<RequireAuthAndProfile><MatchDetailPage /></RequireAuthAndProfile>} />
          <Route path="/safety" element={<SafetyCentrePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
