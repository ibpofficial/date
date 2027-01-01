import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';

function isWaitingRoomOpenNow() {
  const h = new Date().getHours();
  return h >= 20 && h < 22;
}

export default function WaitingRoomButton({ className = '' }) {
  const isOpen = isWaitingRoomOpenNow();

  return (
    <Link
      to="/waiting-room"
      aria-label="Open Waiting Room"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium min-h-[44px] shadow-2xs transition-colors ${className}`}
    >
      <Clock className={`w-4 h-4 flex-shrink-0 ${isOpen ? 'text-emerald-600' : 'text-[#475569]'}`} aria-hidden="true" />
      <span>Waiting Room</span>
    </Link>
  );
}
