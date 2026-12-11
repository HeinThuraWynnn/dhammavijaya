import React from 'react';

function Svg({ size = 20, className = '', children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ? `icon ${className}` : 'icon'}
    >
      {children}
    </svg>
  );
}

export function IconToday(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </Svg>
  );
}

export function IconLotus(props) {
  return (
    <Svg {...props}>
      <path d="M12 3c2.5 3 3.5 6 3.5 9.5S14 18.5 12 20c-2-1.5-3.5-4-3.5-7.5S9.5 6 12 3Z" />
      <path d="M8.5 13.5C6 12 4 9.5 3.5 6.5c3 .5 5.2 2.2 6.2 4.5" />
      <path d="M15.5 13.5C18 12 20 9.5 20.5 6.5c-3 .5-5.2 2.2-6.2 4.5" />
      <path d="M4.5 17.5c2.2.8 4.6.6 7.5-.5 2.9 1.1 5.3 1.3 7.5.5" />
    </Svg>
  );
}

export function IconDhamma(props) {
  return (
    <Svg {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5Z" />
    </Svg>
  );
}

export function IconEye(props) {
  return <Svg {...props}><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.6" /></Svg>;
}

export function IconJournal(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 8.5h6M9 12.5h6M9 16.5h4" />
    </Svg>
  );
}

export function IconAccount(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.6-3.1 4.2-4.5 7-4.5s5.4 1.4 7 4.5" />
    </Svg>
  );
}

export function IconClose(props) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function IconSitting(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="6" r="2.25" />
      <path d="M12 9.5v4.5M8 13l4-2 4 2M6.5 18.5c1.5-2 3.5-3 5.5-3s4 1 5.5 3" />
    </Svg>
  );
}

export function IconWalking(props) {
  return (
    <Svg {...props}>
      <circle cx="13" cy="5.5" r="2" />
      <path d="M12.5 8.5L10 14l-3 5.5M12.5 8.5l2.5 4.5 3 1M11.5 14l3 5.5" />
    </Svg>
  );
}

export function IconTalks(props) {
  return <Svg {...props}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v15h5.5a2.5 2.5 0 0 1 2.5 2.5v-15Z" /><path d="M7 7h2M7 10h2M15 7h2M15 10h2" /></Svg>;
}

export function IconOffline(props) {
  return (
    <Svg {...props}>
      <path d="M3 3l18 18" />
      <path d="M8.5 16.5a5 5 0 0 1 7 0M5.2 13.2a9.5 9.5 0 0 1 6.3-2.7M15.8 11.4a9.5 9.5 0 0 1 3 1.8" />
      <circle cx="12" cy="19.5" r="0.75" fill="currentColor" />
    </Svg>
  );
}

export function IconCheck(props) {
  return (
    <Svg {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function IconExternal(props) {
  return (
    <Svg {...props}>
      <path d="M14 5h5v5M19 5l-8.5 8.5" />
      <path d="M18 13v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18V7.5A1.5 1.5 0 0 1 5.5 6h5" />
    </Svg>
  );
}

export function IconPlay(props) {
  return (
    <Svg {...props}>
      <polygon points="8 5 19 12 8 19 8 5" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconNote(props) {
  return <Svg {...props}><path d="m14.5 6.5 3 3M5 19l4.2-.8L19 8.4a2.1 2.1 0 0 0-3-3L6.2 15.8 5 19Z" /></Svg>;
}
