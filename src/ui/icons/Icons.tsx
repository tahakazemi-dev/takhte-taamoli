import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  strokeWidth: 1.85,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
});

export function IconSelect({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M5 3.5l14 7.2-6 1.9-2.2 6.2L5 3.5z"
        fill="#2563eb"
        fillOpacity={0.22}
        stroke="#2563eb"
      />
    </svg>
  );
}

export function IconPen({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8.2 17.8 4 19l1.2-4.2L16.5 3.5z"
        fill="#0284c7"
        fillOpacity={0.22}
        stroke="#0284c7"
      />
      <path d="M14 6l4 4" stroke="#0284c7" />
    </svg>
  );
}

export function IconHighlighter({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M15.5 3.5l5 5-9.5 9.5H6v-5l9.5-9.5z"
        fill="#eab308"
        fillOpacity={0.28}
        stroke="#ca8a04"
      />
      <path d="M4 20h10" stroke="#ca8a04" />
    </svg>
  );
}

export function IconSmartPen({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M15 4l5 5L8.5 20.5 4 21l.5-4.5L15 4z"
        fill="#7c3aed"
        fillOpacity={0.22}
        stroke="#7c3aed"
      />
      <path d="M5 4v4M3 6h4" stroke="#f59e0b" />
    </svg>
  );
}

export function IconEraser({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M14.5 4.5l5 5-8.2 8.2a2 2 0 0 1-1.4.6H6l-2.5-2.5a2 2 0 0 1 0-2.8L12 4.5a1.8 1.8 0 0 1 2.5 0z"
        fill="#ec4899"
        fillOpacity={0.22}
        stroke="#db2777"
      />
      <path d="M9 9l6 6M12 18.3h8" stroke="#db2777" />
    </svg>
  );
}

export function IconBucket({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M12.5 3.5l7 7-7.8 7.8a2.2 2.2 0 0 1-3.1 0l-3.9-3.9a2.2 2.2 0 0 1 0-3.1l7.8-7.8z"
        fill="#10b981"
        fillOpacity={0.24}
        stroke="#059669"
      />
      <path
        d="M19.5 15.5c1.3 1.4 1.5 2.7.5 3.7a1.8 1.8 0 0 1-2.6 0c-.9-1-.7-2.3.6-3.7l.7-.8.8.8z"
        fill="#10b981"
        stroke="#059669"
      />
    </svg>
  );
}

export function IconDot({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="12" r="5" fill="#f97316" fillOpacity={0.32} stroke="#ea580c" />
      <circle cx="12" cy="12" r="9" stroke="#ea580c" strokeDasharray="3 3" />
    </svg>
  );
}

export function IconText({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="4"
        fill="#6366f1"
        fillOpacity={0.18}
        stroke="#4f46e5"
      />
      <path d="M8 8.5h8M12 8.5v7.5" stroke="#4f46e5" />
    </svg>
  );
}

export function IconShapes({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <rect
        x="3.5"
        y="10.5"
        width="9"
        height="9"
        rx="2"
        fill="#0ea5e9"
        fillOpacity={0.24}
        stroke="#0284c7"
      />
      <circle
        cx="15.5"
        cy="8.5"
        r="5"
        fill="#f59e0b"
        fillOpacity={0.24}
        stroke="#d97706"
      />
    </svg>
  );
}

export function IconSpotlight({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="#facc15"
        fillOpacity={0.24}
        stroke="#ca8a04"
      />
      <circle cx="12" cy="12" r="3.5" fill="#fde047" stroke="#ca8a04" />
    </svg>
  );
}

export function IconLaser({ size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="18" cy="6" r="2.5" fill="#ef4444" stroke="#dc2626" />
      <path d="M5 19L16 8" stroke="#ef4444" />
      <path d="M18 2v1M22 6h-1M15 3.5l.7.7M20.5 9l-.7-.7" stroke="#f87171" />
    </svg>
  );
}

export function IconSidebarToggle({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fillOpacity={0.12} />
      <path d="M15 4v16" />
    </svg>
  );
}

export function IconUndo({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M9 14l-5-5 5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

export function IconRedo({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M15 14l5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </svg>
  );
}

export function IconChevronRight({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function IconChevronLeft({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

export function IconPlus({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconTrash({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

export function IconZoomIn({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4M11 8v6M8 11h6" />
    </svg>
  );
}

export function IconZoomOut({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4M8 11h6" />
    </svg>
  );
}

export function IconDownload({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M12 4v11m0 0l-4-4m4 4l4-4M4 18h16" />
    </svg>
  );
}

export function IconFolderOpen({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  );
}

export function IconSaveJson({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M5 4h11l3 3v13H5V4z" />
      <path d="M8 4v5h7V4M8 20v-6h8v6" />
    </svg>
  );
}

export function IconSun({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="#f59e0b" {...rest}>
      <circle cx="12" cy="12" r="4" fill="#fde047" fillOpacity={0.35} />
      <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4" />
    </svg>
  );
}

export function IconMoon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="#6366f1" {...rest}>
      <path
        d="M20 14.5A8 8 0 0 1 9.5 4a7.5 7.5 0 1 0 10.5 10.5z"
        fill="#818cf8"
        fillOpacity={0.25}
      />
    </svg>
  );
}

export function IconToolsTab({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M14.5 4.5a4 4 0 0 0-4.9 4.9L4 15v5h5l5.6-5.6a4 4 0 0 0 4.9-4.9l-2.3 2.3-2.5-2.5 2.3-2.3-.5-.5z"
        fill="#2563eb"
        fillOpacity={0.2}
        stroke="#2563eb"
      />
    </svg>
  );
}

export function IconBackgroundTab({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <rect
        x="3.5"
        y="4"
        width="17"
        height="16"
        rx="2.5"
        fill="#10b981"
        fillOpacity={0.2}
        stroke="#059669"
      />
      <path d="M4 16l4.5-4.5 3.5 3.5 3-3 5 4" stroke="#059669" />
    </svg>
  );
}

export function IconStickerTab({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="#f59e0b"
        fillOpacity={0.22}
        stroke="#d97706"
      />
      <path d="M9 10h.01M15 10h.01M8.8 14.2a4 4 0 0 0 6.4 0" stroke="#d97706" />
    </svg>
  );
}

export function IconWidgetTab({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill="#8b5cf6" fillOpacity={0.24} stroke="#7c3aed" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill="#0ea5e9" fillOpacity={0.24} stroke="#0284c7" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="#10b981" fillOpacity={0.24} stroke="#059669" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" fill="#f97316" fillOpacity={0.24} stroke="#ea580c" />
    </svg>
  );
}

export function IconGrid({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M9.5 3.5v17M14.5 3.5v17M3.5 9.5h17M3.5 14.5h17" />
    </svg>
  );
}

export function IconLock({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor" fillOpacity={0.14} />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function IconUnlock({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 7.5-1.9" />
    </svg>
  );
}

export function IconCopy({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="8" y="8" width="11" height="12" rx="2" fill="currentColor" fillOpacity={0.12} />
      <path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

export function IconLayers({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M12 3l8 4.5-8 4.5-8-4.5L12 3z" fill="currentColor" fillOpacity={0.16} />
      <path d="M4 12l8 4.5 8-4.5M4 16.5l8 4.5 8-4.5" />
    </svg>
  );
}

export function IconRotateOrientation({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="4" y="6" width="11" height="14" rx="2" fill="currentColor" fillOpacity={0.12} />
      <path d="M17 4a4 4 0 0 1 3 3.8M18.5 3L17 4.5l2 1.2" />
    </svg>
  );
}

export function IconImage({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
      <path d="M4 17l4.5-4.5 3.5 3 3-3 5 4.5" />
    </svg>
  );
}

export function IconClose({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconCheck({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

export function IconInstall({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <rect x="4" y="3.5" width="16" height="17" rx="3" fill="currentColor" fillOpacity={0.14} />
      <path d="M12 7v7.5m0 0l-3-3m3 3l3-3M8 17.5h8" />
    </svg>
  );
}

export function IconWifiOff({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...base(size)} stroke="currentColor" {...rest}>
      <path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.6M15.8 10.6A10 10 0 0 1 19 13M12 19.5h.01" />
    </svg>
  );
}

export function IconPdf({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path
        d="M6 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20V5A1.5 1.5 0 0 1 6 3.5z"
        fill="#ef4444"
        fillOpacity={0.18}
        stroke="#dc2626"
      />
      <path d="M14 3.5V8h4" stroke="#dc2626" />
      <path d="M8.5 14h2a1.2 1.2 0 0 0 0-2.4h-2V16M13.5 11.6V16m0-4.4h1.4a1.6 1.6 0 0 1 0 3.2h-1.4" stroke="#dc2626" />
    </svg>
  );
}
