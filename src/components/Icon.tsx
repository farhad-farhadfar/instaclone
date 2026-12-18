import type { CSSProperties } from 'react';

export type IconName =
  | 'home'
  | 'homeFill'
  | 'search'
  | 'explore'
  | 'exploreFill'
  | 'reels'
  | 'reelsFill'
  | 'plusSquare'
  | 'plus'
  | 'heart'
  | 'heartFill'
  | 'comment'
  | 'send'
  | 'bookmark'
  | 'bookmarkFill'
  | 'more'
  | 'grid'
  | 'tag'
  | 'camera'
  | 'video'
  | 'play'
  | 'pause'
  | 'volume'
  | 'mute'
  | 'music'
  | 'note'
  | 'message'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'close'
  | 'check'
  | 'checkCircle'
  | 'verified'
  | 'lock'
  | 'settings'
  | 'edit'
  | 'trash'
  | 'pin'
  | 'link'
  | 'copy'
  | 'share'
  | 'eye'
  | 'eyeOff'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'users'
  | 'refresh'
  | 'sparkle'
  | 'image'
  | 'flag'
  | 'archive'
  | 'userPlus'
  | 'at'
  | 'clock'
  | 'menu'
  | 'switch'
  | 'info'
  | 'logOut'
  | 'compass';

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 24, strokeWidth = 1.8, className, style }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none' as const,
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    style,
    'aria-hidden': true,
    focusable: false as const,
  };
  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3.2 10.6 12 3.3l8.8 7.3V19.6a1.4 1.4 0 0 1-1.4 1.4h-4.5v-6.2H9.1V21H4.6a1.4 1.4 0 0 1-1.4-1.4z" />
        </svg>
      );
    case 'homeFill':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M11.32 2.63a1.1 1.1 0 0 1 1.36 0l8.3 6.9a1.1 1.1 0 0 1 .42.86v9.01A2.4 2.4 0 0 1 19 21.8h-4.6a.8.8 0 0 1-.8-.8v-5.6a1.6 1.6 0 0 0-3.2 0V21a.8.8 0 0 1-.8.8H5A2.4 2.4 0 0 1 2.6 19.4V10.4a1.1 1.1 0 0 1 .42-.86z" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="10.6" cy="10.6" r="7.1" />
          <path d="m15.8 15.8 4.7 4.7" />
        </svg>
      );
    case 'explore':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.1" />
          <path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z" />
        </svg>
      );
    case 'exploreFill':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Zm3.95 5.85a.6.6 0 0 1 .74.74l-2.34 5.69a1.4 1.4 0 0 1-.77.77l-5.69 2.34a.6.6 0 0 1-.77-.77l2.34-5.69a1.4 1.4 0 0 1 .77-.77zm-2.08 3.88a1.2 1.2 0 1 1-1.7 1.69 1.2 1.2 0 0 1 1.7-1.7Z"
          />
        </svg>
      );
    case 'reels':
    case 'reelsFill':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="4.6" />
          <path d="M3.4 8.6h17.2M8.6 3.4 12 8.6M15 3.4l2.7 5.2" />
          <path d="M10.3 11.4v5.2l4.3-2.6z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'plusSquare':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <path d="M12 20.4S4.6 15.9 2.9 11.6C1.5 8.1 3.5 4.9 6.8 4.9c2 0 3.7 1.1 4.5 2.7l.7 1.4.7-1.4c.8-1.6 2.5-2.7 4.5-2.7 3.3 0 5.3 3.2 3.9 6.7C19.4 15.9 12 20.4 12 20.4z" />
        </svg>
      );
    case 'heartFill':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 20.9c-.3 0-.6-.1-.8-.3-.8-.5-7.3-4.7-9-9.1C.7 7.9 2.9 4.2 6.7 4.2c2.1 0 4 1.1 5.3 3 1.3-1.9 3.2-3 5.3-3 3.8 0 6 3.7 4.5 7.3-1.7 4.4-8.2 8.6-9 9.1-.2.2-.5.3-.8.3z" />
        </svg>
      );
    case 'comment':
      return (
        <svg {...common}>
          <path d="M20.8 11.6c0 4.5-3.9 8.1-8.8 8.1-1.2 0-2.4-.2-3.4-.6l-4.9 1.6 1.6-4.5c-.9-1.3-1.5-2.9-1.5-4.6 0-4.5 3.9-8.1 8.2-8.1s8.8 3.6 8.8 8.1z" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M20.6 3.4 3.4 10.1l6.3 2.8 2.8 6.3z" />
          <path d="M9.7 12.9 20.6 3.4" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg {...common}>
          <path d="M6 3.6h12a1 1 0 0 1 1 1V21l-7-4.3L5 21V4.6a1 1 0 0 1 1-1z" />
        </svg>
      );
    case 'bookmarkFill':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M6.4 2.8h11.2c1 0 1.8.8 1.8 1.8v16.1a.7.7 0 0 1-1.1.6L12 17.4l-6.3 3.9a.7.7 0 0 1-1.1-.6V4.6c0-1 .8-1.8 1.8-1.8z" />
        </svg>
      );
    case 'more':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <circle cx="5" cy="12" r="1.7" />
          <circle cx="12" cy="12" r="1.7" />
          <circle cx="19" cy="12" r="1.7" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <rect x="3.2" y="3.2" width="5.2" height="5.2" rx="1" />
          <rect x="9.4" y="3.2" width="5.2" height="5.2" rx="1" />
          <rect x="15.6" y="3.2" width="5.2" height="5.2" rx="1" />
          <rect x="3.2" y="9.4" width="5.2" height="5.2" rx="1" />
          <rect x="9.4" y="9.4" width="5.2" height="5.2" rx="1" />
          <rect x="15.6" y="9.4" width="5.2" height="5.2" rx="1" />
          <rect x="3.2" y="15.6" width="5.2" height="5.2" rx="1" />
          <rect x="9.4" y="15.6" width="5.2" height="5.2" rx="1" />
          <rect x="15.6" y="15.6" width="5.2" height="5.2" rx="1" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...common}>
          <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.5 13.5V3.5h10l7.1 7.1a2 2 0 0 1 0 2.8z" />
          <circle cx="7.8" cy="7.8" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...common}>
          <path d="M3 8.6a2 2 0 0 1 2-2h2.4l1.2-2h6.8l1.2 2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="13" r="3.6" />
        </svg>
      );
    case 'video':
      return (
        <svg {...common}>
          <rect x="3" y="6.4" width="13" height="11.2" rx="3" />
          <path d="m16 10.4 5-3v9.2l-5-3z" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M7.3 4.6a.9.9 0 0 1 1.36-.77l11 7.4a.9.9 0 0 1 0 1.54l-11 7.4A.9.9 0 0 1 7.3 19.4z" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <rect x="6" y="4.5" width="4.4" height="15" rx="1.4" />
          <rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4" />
        </svg>
      );
    case 'volume':
      return (
        <svg {...common}>
          <path d="M4 9.6h3.4L12 5.4v13.2l-4.6-4.2H4a1 1 0 0 1-1-1v-2.8a1 1 0 0 1 1-1z" />
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.4a8 8 0 0 1 0 11.2" />
        </svg>
      );
    case 'mute':
      return (
        <svg {...common}>
          <path d="M4 9.6h3.4L12 5.4v13.2l-4.6-4.2H4a1 1 0 0 1-1-1v-2.8a1 1 0 0 1 1-1z" />
          <path d="m16 9.6 5 4.8M21 9.6l-5 4.8" />
        </svg>
      );
    case 'music':
      return (
        <svg {...common}>
          <path d="M9 17.6V5.8l10-2v11.8" />
          <circle cx="6.6" cy="17.6" r="2.4" />
          <circle cx="16.6" cy="15.6" r="2.4" />
        </svg>
      );
    case 'note':
      return (
        <svg {...common}>
          <path d="M4.5 5.5a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v8.6l-5.9 5.4H6a1.5 1.5 0 0 1-1.5-1.5z" />
          <path d="M13.6 19.5v-4.4a1 1 0 0 1 1-1h4.9M8.2 9h7.6M8.2 12.4h4.4" />
        </svg>
      );
    case 'message':
      return (
        <svg {...common}>
          <path d="M20.5 11.4c0 4.4-3.8 7.9-8.5 7.9-1.2 0-2.3-.2-3.3-.6l-4.7 1.6 1.5-4.2c-1-1.3-1.6-2.9-1.6-4.7 0-4.4 3.8-7.9 8.1-7.9s8.5 3.5 8.5 7.9z" />
          <path d="m12.9 7.2-3.4 4.6h2.8l-1 4.4 3.5-4.9h-2.8z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'chevronLeft':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="m15 4.8-7.2 7.2L15 19.2" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="m9 4.8 7.2 7.2L9 19.2" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="m4.8 9 7.2 7.2L19.2 9" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="M5.6 5.6 18.4 18.4M18.4 5.6 5.6 18.4" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common} strokeWidth={2.2}>
          <path d="m4.6 12.6 5 5 9.8-11" />
        </svg>
      );
    case 'checkCircle':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.3 2.8 2.8 5.2-5.6" />
        </svg>
      );
    case 'verified':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 1.9l2.4 1.9 3-.3 1 2.9 2.7 1.4-.7 2.9.7 2.9-2.7 1.4-1 2.9-3-.3L12 22.1l-2.4-1.9-3 .3-1-2.9-2.7-1.4.7-2.9-.7-2.9 2.7-1.4 1-2.9 3 .3z" />
          <path d="m8.2 12.3 2.5 2.5 5-5.3" stroke="#fff" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6" />
          <path d="M8 10.4V8a4 4 0 0 1 8 0v2.4" />
          <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h4M12 12h8" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
          <circle cx="10" cy="12" r="2" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...common}>
          <path d="M4 20h4L19.6 8.4l-4-4L4 16z" />
          <path d="m13.6 6.4 4 4" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16M9.5 7V4.5h5V7M6.6 7l.8 12.1A1.6 1.6 0 0 0 9 20.6h6a1.6 1.6 0 0 0 1.6-1.5L17.4 7M10 11v5.6M14 11v5.6" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...common}>
          <path d="M9 3.8h6l-.8 5.3 3 3.3H6.8l3-3.3z" />
          <path d="M12 12.4v7.8" />
        </svg>
      );
    case 'link':
      return (
        <svg {...common}>
          <path d="M10.2 13.8a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.5 1.5" />
          <path d="M13.8 10.2a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.5-1.5" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...common}>
          <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.4" />
          <path d="M15.5 8.5V6.4A2.4 2.4 0 0 0 13.1 4H6.4A2.4 2.4 0 0 0 4 6.4v6.7a2.4 2.4 0 0 0 2.4 2.4h2.1" />
        </svg>
      );
    case 'share':
      return (
        <svg {...common}>
          <path d="M12 15.5V4.2m0 0L8 8.3m4-4.1 4 4.1M5 13.2v5.4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.4" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2.4 12S6 5.9 12 5.9 21.6 12 21.6 12 18 18.1 12 18.1 2.4 12 2.4 12z" />
          <circle cx="12" cy="12" r="2.9" />
        </svg>
      );
    case 'eyeOff':
      return (
        <svg {...common}>
          <path d="M3.5 3.5 20.5 20.5M9.9 6.2A9.6 9.6 0 0 1 12 5.9c6 0 9.6 6.1 9.6 6.1a17 17 0 0 1-2.7 3.5M6.3 7.9A16.8 16.8 0 0 0 2.4 12S6 18.1 12 18.1c1.2 0 2.3-.2 3.3-.6M10 10a2.9 2.9 0 0 0 4.1 4.1" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.6v2.2M12 19.2v2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.4 19.6 6 18M18 6l1.6-1.6" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M20.4 14.6A8.7 8.7 0 0 1 9.4 3.6a8.7 8.7 0 1 0 11 11z" />
        </svg>
      );
    case 'monitor':
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="18" height="12.5" rx="2" />
          <path d="M8.6 20.6h6.8M12 17v3.6" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8.4" r="3.4" />
          <path d="M2.8 19.8c.7-3.3 3.1-5.2 6.2-5.2s5.5 1.9 6.2 5.2" />
          <path d="M15.6 5.4a3.2 3.2 0 0 1 0 6.1M17.6 14.9c2 .6 3.3 2.3 3.8 4.9" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 12a8 8 0 1 1-2.4-5.7" />
          <path d="M20 4.8V10h-5.2" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 2.8l1.9 5.6 5.6 1.9-5.6 1.9L12 17.8l-1.9-5.6-5.6-1.9 5.6-1.9z" />
          <path d="M18.8 15.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
        </svg>
      );
    case 'image':
      return (
        <svg {...common}>
          <rect x="3" y="3.6" width="18" height="16.8" rx="3" />
          <circle cx="8.6" cy="8.9" r="1.6" />
          <path d="m3.5 17 5.3-5 4 3.7 3-2.7 4.7 4.3" />
        </svg>
      );
    case 'flag':
      return (
        <svg {...common}>
          <path d="M5.4 21V4.2h9.8l-1.5 3.5 1.5 3.5H5.4" />
          <path d="M5.4 4.2V21" />
        </svg>
      );
    case 'archive':
      return (
        <svg {...common}>
          <rect x="3.2" y="4" width="17.6" height="4.4" rx="1.3" />
          <path d="M5 8.4v10a1.6 1.6 0 0 0 1.6 1.6h10.8a1.6 1.6 0 0 0 1.6-1.6v-10M10 12.6h4" />
        </svg>
      );
    case 'userPlus':
      return (
        <svg {...common}>
          <circle cx="10" cy="8.2" r="3.6" />
          <path d="M3.4 20c.8-3.4 3.3-5.3 6.6-5.3 1.5 0 2.8.4 3.9 1.1M18.6 9v6M15.6 12h6" />
        </svg>
      );
    case 'at':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.9" />
          <path d="M15.9 8.4v4.6a2.3 2.3 0 0 0 4.6 0v-1a8.5 8.5 0 1 0-3.5 6.9" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.8" />
          <path d="M12 7.2V12l3.3 2" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common} strokeWidth={2}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case 'switch':
      return (
        <svg {...common}>
          <path d="M7.6 3.6 3.8 7.4l3.8 3.8M3.8 7.4h13.4M16.4 20.4l3.8-3.8-3.8-3.8M20.2 16.6H6.8" />
        </svg>
      );
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.6" />
          <circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'logOut':
      return (
        <svg {...common}>
          <path d="M10 4.2H5.8A1.8 1.8 0 0 0 4 6v12a1.8 1.8 0 0 0 1.8 1.8H10" />
          <path d="m15 8 4 4-4 4M19 12H9" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.1" />
          <path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z" />
        </svg>
      );
    default:
      return null;
  }
}
