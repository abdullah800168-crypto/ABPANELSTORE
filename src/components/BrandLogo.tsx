export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="33" height="33" rx="7" fill="#181818" stroke="#292929" strokeWidth="1.5" />
        <path d="M8.5 26L14.5 10H17.5L21 26H17.8L17.1 22.3H12.9L11.7 26H8.5ZM13.6 19.6H16.6L15.6 14.3L13.6 19.6Z" fill="#FFFFFF" />
        <path d="M21.5 10H26.2C28.4 10 29.8 11.1 29.8 13.1C29.8 14.4 29.1 15.4 27.9 15.9C29.4 16.4 30.2 17.6 30.2 19.2C30.2 21.6 28.5 23 25.9 23H21.5V10ZM24.4 14.9H25.7C26.6 14.9 27.1 14.4 27.1 13.6C27.1 12.8 26.6 12.4 25.7 12.4H24.4V14.9ZM24.4 20.6H25.9C26.9 20.6 27.4 20.1 27.4 19.1C27.4 18.1 26.9 17.5 25.9 17.5H24.4V20.6Z" fill="#E50920" />
        <rect x="8.5" y="27.5" width="21.5" height="2" rx="1" fill="#E50920" />
      </svg>
      <span className="font-display text-xl font-bold tracking-[0.06em] uppercase text-white">
        AB PANEL <span className="text-[#E50920]">STORE</span>
      </span>
    </span>
  );
}
