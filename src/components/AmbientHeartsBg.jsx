const BASE_HEARTS = [
  { left: '5%', top: '16%', size: 28, delay: '0s', duration: '14s', color: '#FB7185', opacity: 0.32 },
  { left: '16%', top: '76%', size: 24, delay: '2s', duration: '18s', color: '#60A5FA', opacity: 0.32 },
  { left: '48%', top: '10%', size: 22, delay: '4s', duration: '16s', color: '#F472B6', opacity: 0.28 },
  { left: '74%', top: '70%', size: 32, delay: '1s', duration: '20s', color: '#FB7185', opacity: 0.28 },
  { left: '88%', top: '20%', size: 26, delay: '3s', duration: '15s', color: '#60A5FA', opacity: 0.32 },
  { left: '92%', top: '82%', size: 22, delay: '5s', duration: '17s', color: '#F472B6', opacity: 0.28 },
  { left: '32%', top: '44%', size: 20, delay: '2.5s', duration: '19s', color: '#FB7185', opacity: 0.24 },
  { left: '62%', top: '34%', size: 24, delay: '3.5s', duration: '21s', color: '#60A5FA', opacity: 0.26 },
];

const EXTRA_LOGIN_HEARTS = [
  { left: '11%', top: '42%', size: 20, delay: '1.2s', duration: '16s', color: '#F472B6', opacity: 0.35 },
  { left: '26%', top: '22%', size: 26, delay: '2.8s', duration: '19s', color: '#FB7185', opacity: 0.34 },
  { left: '39%', top: '84%', size: 24, delay: '0.6s', duration: '15s', color: '#60A5FA', opacity: 0.32 },
  { left: '55%', top: '58%', size: 18, delay: '4.2s', duration: '17s', color: '#F472B6', opacity: 0.3 },
  { left: '66%', top: '14%', size: 22, delay: '1.8s', duration: '20s', color: '#FB7185', opacity: 0.32 },
  { left: '82%', top: '50%', size: 28, delay: '3.1s', duration: '18s', color: '#F472B6', opacity: 0.34 },
  { left: '4%', top: '88%', size: 24, delay: '2.2s', duration: '16s', color: '#60A5FA', opacity: 0.32 },
  { left: '95%', top: '42%', size: 20, delay: '0.9s', duration: '15s', color: '#FB7185', opacity: 0.32 },
];

export default function AmbientHeartsBg({ dense = false }) {
  const hearts = dense ? [...BASE_HEARTS, ...EXTRA_LOGIN_HEARTS] : BASE_HEARTS;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {dense && (
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 25%, rgba(251, 113, 133, 0.14), transparent 38%), radial-gradient(circle at 85% 75%, rgba(96, 165, 250, 0.14), transparent 40%), radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 28px 28px',
          }}
        />
      )}

      {hearts.map((h, i) => (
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
          }}
        >
          <path
            d="M12 20.5C12 20.5 4 14.8 4 9.2C4 6.4 6.2 4.5 8.8 4.5C10.4 4.5 11.4 5.3 12 6.4C12.6 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.4 20 9.2C20 14.8 12 20.5 12 20.5Z"
            fill={h.color}
            fillOpacity="0.28"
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
