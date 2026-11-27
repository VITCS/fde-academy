/** A tiny isometric cube: the FDE Academy mark. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g stroke="var(--edge)" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M16 3l11 6.3-11 6.3L5 9.3z" fill="var(--green-t)" />
        <path d="M5 9.3l11 6.3V28L5 21.7z" fill="var(--yellow-t)" />
        <path d="M27 9.3L16 15.6V28l11-6.3z" fill="var(--blue-t)" />
      </g>
    </svg>
  );
}
