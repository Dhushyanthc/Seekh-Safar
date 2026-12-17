// Small inline icons used across the coach (from the prototype markup).
const s = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const PlayIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </svg>
);

export const MicIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...s} strokeWidth="2.2" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

export const SoundIcon = ({ on, size = 20 }: { on: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...s} strokeWidth="2.2" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
    {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
  </svg>
);

export const CloseIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...s} strokeWidth="2.4" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...s} strokeWidth="2.4" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const FullIcon = ({ full }: { full: boolean }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" {...s} strokeWidth="2.2" aria-hidden="true">
    <path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} />
  </svg>
);

export const Equaliser = () => (
  <span
    className="eq"
    aria-hidden="true"
    style={{ display: 'flex', alignItems: 'center', gap: 2, height: 14 }}
  >
    <span />
    <span />
    <span />
    <span />
  </span>
);

export const PotIcon = () => (
  <svg width="140" height="102" viewBox="0 0 150 110" aria-hidden="true">
    <path
      d="M58 30c-6-8 6-12 0-20M75 28c-6-8 6-12 0-20M92 30c-6-8 6-12 0-20"
      fill="none"
      stroke="#6b5646"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M22 52h106c0 26-24 44-53 44S22 78 22 52z" fill="#3a2a1f" />
    <path d="M14 52h122" stroke="#8c6b52" strokeWidth="5" strokeLinecap="round" />
    <path d="M22 60h-12M128 60h12" stroke="#8c6b52" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

export const ForkIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...s} strokeWidth="2" aria-hidden="true">
    <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-1.7 0-3 2-3 5s1 4 3 4v9" />
  </svg>
);
