import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Clock, CheckCircle2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function WaitingRoomPage() {
  const { user, addNewMatch } = useApp();
  const navigate = useNavigate();
  const [inQueue, setInQueue] = useState(true);

  const handleSimulateMatch = () => {
    const newChatId = addNewMatch();
    navigate(`/chat/${newChatId}`);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="card-elevated rounded-xl p-8 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6 text-[#0F172A]" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
              {inQueue ? 'In the Waiting Room' : 'Queue Paused'}
            </h1>
            <p className="text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
              {inQueue
                ? `Looking for someone near ${user.city || 'you'} who shares your pace and situational compatibility.`
                : 'You stepped out of the queue. Rejoin whenever you are ready to start a new blind conversation.'}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-left space-y-1.5 text-sm">
            <div className="flex items-center gap-2 text-[#0F172A] font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#166534]" aria-hidden="true" />
              <span>Active matching criteria</span>
            </div>
            <p className="text-[#475569] pl-6">
              {user.preferences.lookingFor} · {user.preferences.blindModeStrictness}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSimulateMatch}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] transition-colors"
            >
              Simulate Match Found
            </button>
            <button
              type="button"
              onClick={() => setInQueue((v) => !v)}
              className="w-full sm:w-auto px-5 py-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#0F172A] text-sm font-medium min-h-[44px] transition-colors"
            >
              {inQueue ? 'Pause Queue' : 'Rejoin Queue'}
            </button>
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-5 py-3 rounded-lg text-[#475569] hover:text-[#0F172A] text-sm min-h-[44px] flex items-center justify-center"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
