export default function UnblurLogo({ showText = true, size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="unblur-heart" x1="24" y1="14" x2="58" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7A59" />
            <stop offset="100%" stopColor="#F43F6E" />
          </linearGradient>
          <linearGradient id="unblur-bubble" x1="8" y1="14" x2="42" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#E9D5FF" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#FECDD3" stopOpacity="0.58" />
          </linearGradient>
        </defs>

        {/* Heart outline on the right */}
        <path
          d="M39.5 18.5C35.8 18.5 32.8 20.6 31.5 23.2C30.2 20.6 27.2 18.5 23.5 18.5C18.2 18.5 14.5 22.6 14.5 27.8C14.5 35.8 24.5 43.2 31.5 49C38.5 43.2 48.5 35.8 48.5 27.8C48.5 22.6 44.8 18.5 39.5 18.5Z"
          transform="translate(8, 0)"
          stroke="url(#unblur-heart)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Frosted speech bubble on the left */}
        <path
          d="M25 14C15.611 14 8 21.163 8 30C8 34.02 9.577 37.694 12.186 40.506L10.2 47.5L17.45 44.62C19.74 45.512 22.302 46 25 46C34.389 46 42 38.837 42 30C42 21.163 34.389 14 25 14Z"
          fill="url(#unblur-bubble)"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1.5"
        />
      </svg>

      {showText && (
        <span className="font-display text-2xl font-semibold tracking-tight lowercase text-[#18131A]">
          unblur
        </span>
      )}
    </span>
  );
}
