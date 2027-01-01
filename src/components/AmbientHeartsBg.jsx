import { useEffect, useState } from 'react';

const HEARTS = [
  { left: '6%', top: '16%', size: 26, delay: '0s', duration: '14s', color: '#FB7185', opacity: 0.3 },
  { left: '16%', top: '74%', size: 22, delay: '1.5s', duration: '18s', color: '#60A5FA', opacity: 0.3 },
  { left: '28%', top: '26%', size: 18, delay: '3s', duration: '16s', color: '#F472B6', opacity: 0.25 },
  { left: '48%', top: '10%', size: 20, delay: '2s', duration: '15s', color: '#FB7185', opacity: 0.26 },
  { left: '68%', top: '22%', size: 24, delay: '4s', duration: '19s', color: '#60A5FA', opacity: 0.28 },
  { left: '78%', top: '72%', size: 28, delay: '0.8s', duration: '20s', color: '#FB7185', opacity: 0.28 },
  { left: '88%', top: '18%', size: 22, delay: '2.5s', duration: '16s', color: '#F472B6', opacity: 0.28 },
  { left: '92%', top: '80%', size: 20, delay: '3.8s', duration: '17s', color: '#60A5FA', opacity: 0.26 },
  { left: '38%', top: '82%', size: 22, delay: '1.2s', duration: '19s', color: '#F472B6', opacity: 0.24 },
];

export default function AmbientHeartsBg() {
  const [isVisible, setIsVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );

  useEffect(() => {
    const onVisibility = () => setIsVisible(document.visibilityState === 'visible');
    const onBlur = () => setIsVisible(false);
    const onFocus = () => setIsVisible(true);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const playState = isVisible ? 'running' : 'paused';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Subtle animated ambient aura */}
      <div
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-rose-200/30 blur-3xl ub-drift-slow"
        style={{ animationPlayState: playState }}
      />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-blue-200/30 blur-3xl ub-drift-slow"
        style={{ animationDelay: '4s', animationPlayState: playState }}
      />

      {HEARTS.map((h, i) => (
        <svg
          key={i}
          width={h.size}
          height={h.size}
          viewBox="0 0 24 24"
          className="absolute ub-float-heart"
          style={{
            left: h.left,
            top: h.top,
            opacity: h.opacity,
            animationDelay: h.delay,
            animationDuration: h.duration,
            animationPlayState: playState,
          }}
        >
          <path
            d="M12 20.5C12 20.5 4 14.8 4 9.2C4 6.4 6.2 4.5 8.8 4.5C10.4 4.5 11.4 5.3 12 6.4C12.6 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.4 20 9.2C20 14.8 12 20.5 12 20.5Z"
            fill={h.color}
            fillOpacity="0.24"
            stroke={h.color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}
