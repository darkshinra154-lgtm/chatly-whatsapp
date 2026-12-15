/**
 * WhatsApp-style icon set (rounded outline strokes, 24×24 grid).
 * Hand-drawn to match WhatsApp's visual language without copying proprietary assets.
 */

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function Svg({ size = 24, className = '', style, children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" {...base} {...rest}>
      {children}
    </svg>
  );
}

export function IconChats(props) {
  return (
    <Svg {...props}>
      <path d="M12 2.6c-5.4 0-9.4 3.9-9.4 8.9 0 2.7 1.2 5 3.2 6.7l-1 3.9a.5.5 0 0 0 .7.6l3.9-1.7c.8.2 1.7.4 2.6.4 5.4 0 9.4-3.9 9.4-8.9S17.4 2.6 12 2.6Z" />
    </Svg>
  );
}

export function IconStatus(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9.3" strokeDasharray="3.4 2.6" />
      <circle cx="12" cy="12" r="4.6" />
    </Svg>
  );
}

export function IconCalls(props) {
  return (
    <Svg {...props}>
      <path d="M6.8 3.4c.5-.5 1.3-.5 1.8 0l2.1 2.1c.5.5.5 1.3 0 1.8L9 9a12.5 12.5 0 0 0 6 6l1.7-1.7c.5-.5 1.3-.5 1.8 0l2.1 2.1c.5.5.5 1.3 0 1.8l-1.2 1.2c-1 1-2.5 1.4-3.9.9a21.6 21.6 0 0 1-11.8-11.8c-.5-1.4-.1-2.9.9-3.9l1.2-1.2Z" />
    </Svg>
  );
}

export function IconNewChat(props) {
  return (
    <Svg {...props}>
      <path d="M12 3.1c-5.1 0-8.9 3.7-8.9 8.4 0 2.5 1.1 4.7 3 6.3l-.9 3.6a.45.45 0 0 0 .65.55l3.7-1.6c.8.2 1.6.3 2.5.3 5.1 0 8.9-3.7 8.9-8.4 0-.9-.1-1.7-.4-2.5" />
      <path d="M18.6 2.6 21.4 5.4 14.9 11.9 11.6 12.4 12.1 9.1 18.6 2.6Z" />
    </Svg>
  );
}

export function IconSearch(props) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m20.5 20.5-4.8-4.8" />
    </Svg>
  );
}

export function IconMenu(props) {
  return (
    <Svg {...props} strokeWidth={0} fill="currentColor" stroke="none">
      <circle cx="12" cy="5" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="12" cy="19" r="1.7" />
    </Svg>
  );
}

export function IconEmoji(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9.3" />
      <path d="M8.2 14.2c.9 1.3 2.2 2.1 3.8 2.1s2.9-.8 3.8-2.1" />
      <path d="M9 9.6h.01" strokeWidth={2.2} />
      <path d="M15 9.6h.01" strokeWidth={2.2} />
    </Svg>
  );
}

export function IconAttach(props) {
  return (
    <Svg {...props}>
      <path d="m17.5 6.5-8.6 8.6a2.6 2.6 0 0 0 3.7 3.7l8.2-8.3a4.9 4.9 0 0 0-7-7L5 12.4a7 7 0 0 0 10 10l6.6-6.7" transform="scale(.86) translate(1.8 1.6)" />
    </Svg>
  );
}

export function IconMic(props) {
  return (
    <Svg {...props}>
      <rect x="9" y="2.5" width="6" height="12" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3.5" />
    </Svg>
  );
}

export function IconSend(props) {
  return (
    <Svg {...props} fill="currentColor" stroke="none">
      <path d="M3.4 20.4 21.9 12 3.4 3.6l-.01 6.6L15.5 12 3.39 13.8 3.4 20.4Z" />
    </Svg>
  );
}

export function IconVideo(props) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="6" width="13" height="12" rx="3" />
      <path d="m15.5 10.5 4.6-2.9a.6.6 0 0 1 .9.5v7.8a.6.6 0 0 1-.9.5l-4.6-2.9" />
    </Svg>
  );
}

export function IconPhone(props) {
  return (
    <Svg {...props}>
      <path d="M5.5 3.5 8 3c.5-.05 1 .25 1.2.7l1.4 3.1c.2.45.1 1-.25 1.35l-1.6 1.6a14.5 14.5 0 0 0 5.5 5.5l1.6-1.6c.35-.35.9-.45 1.35-.25l3.1 1.4c.45.2.75.7.7 1.2l-.5 2.5c-.15.75-.8 1.3-1.6 1.3C10.9 19.7 4.3 13.1 4.2 5.1c0-.8.55-1.45 1.3-1.6Z" />
    </Svg>
  );
}

export function IconLock(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}

export function IconArchive(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="3.5" width="18" height="4.5" rx="1.3" />
      <path d="M4.8 8v9.7A2.8 2.8 0 0 0 7.6 20.5h8.8a2.8 2.8 0 0 0 2.8-2.8V8" />
      <path d="M9.8 12.2h4.4" />
    </Svg>
  );
}

export function IconStar(props) {
  return (
    <Svg {...props}>
      <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.6l6.1-.8L12 3.2Z" />
    </Svg>
  );
}

export function IconBell(props) {
  return (
    <Svg {...props}>
      <path d="M18 10.4a6 6 0 1 0-12 0c0 4.2-1.8 5.8-1.8 5.8h15.6S18 14.6 18 10.4Z" />
      <path d="M10 19.3a2.2 2.2 0 0 0 4 0" />
    </Svg>
  );
}

export function IconBellOff(props) {
  return (
    <Svg {...props}>
      <path d="M18 10.4a6 6 0 0 0-9.4-5M6.2 6.3a6 6 0 0 0-.2 4.1c0 4.2-1.8 5.8-1.8 5.8h12.5" />
      <path d="M10 19.3a2.2 2.2 0 0 0 4 0" />
      <path d="m3.5 3.5 17 17" />
    </Svg>
  );
}

export function IconSettings(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 13.5c.1-.5.1-1 .1-1.5s0-1-.1-1.5l2-1.6a.5.5 0 0 0 .1-.6l-1.9-3.3a.5.5 0 0 0-.6-.2l-2.4 1a7.6 7.6 0 0 0-2.6-1.5l-.4-2.5a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.4 2.5c-.9.4-1.8.9-2.6 1.5l-2.4-1a.5.5 0 0 0-.6.2L1.9 8.3a.5.5 0 0 0 .1.6l2 1.6c-.1.5-.1 1-.1 1.5s0 1 .1 1.5l-2 1.6a.5.5 0 0 0-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.8.6 1.7 1.1 2.6 1.5l.4 2.5c0 .2.2.4.5.4h3.8c.2 0 .5-.2.5-.4l.4-2.5c.9-.4 1.8-.9 2.6-1.5l2.4 1c.2.1.5 0 .6-.2l1.9-3.3a.5.5 0 0 0-.1-.6l-2-1.6Z" transform="translate(0.6 0)" />
    </Svg>
  );
}

export function IconCamera(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 8.2A2.2 2.2 0 0 1 5.7 6h1.9l1.3-1.9c.2-.35.6-.6 1-.6h4.2c.4 0 .8.25 1 .6L16.4 6h1.9a2.2 2.2 0 0 1 2.2 2.2v9.6a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2V8.2Z" />
      <circle cx="12" cy="12.8" r="3.6" />
    </Svg>
  );
}

export function IconImage(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.8" />
      <path d="m4.5 17.5 4.6-4.6a1.4 1.4 0 0 1 2 0l6.4 6.4" />
    </Svg>
  );
}

export function IconDoc(props) {
  return (
    <Svg {...props}>
      <path d="M6 2.8h8L19.5 8v11.4A1.8 1.8 0 0 1 17.7 21H6a1.8 1.8 0 0 1-1.8-1.8V4.6C4.2 3.6 5 2.8 6 2.8Z" />
      <path d="M14 3v5h5" />
    </Svg>
  );
}

export function IconHeadphones(props) {
  return (
    <Svg {...props}>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="14" width="4.5" height="6.5" rx="2" />
      <rect x="16.5" y="14" width="4.5" height="6.5" rx="2" />
    </Svg>
  );
}

export function IconPin(props) {
  return (
    <Svg {...props}>
      <path d="M9 3.5h6M12 3.5v7.5M12 11l-4 4v2h8v-2l-4-4ZM12 17v4" transform="rotate(45 12 12)" />
    </Svg>
  );
}

export function IconTrash(props) {
  return (
    <Svg {...props}>
      <path d="M4 6.5h16M9.5 6.5V4.6c0-.6.5-1.1 1.1-1.1h2.8c.6 0 1.1.5 1.1 1.1v1.9M6.2 6.5l.8 13a1.8 1.8 0 0 0 1.8 1.7h6.4a1.8 1.8 0 0 0 1.8-1.7l.8-13" />
    </Svg>
  );
}

export function IconChannel(props) {
  return (
    <Svg {...props}>
      <path d="M14.2 4.6 6.7 9.2H4.5A1.5 1.5 0 0 0 3 10.7v2.6a1.5 1.5 0 0 0 1.5 1.5h2.2l7.5 4.6a.75.75 0 0 0 1.1-.65V5.25a.75.75 0 0 0-1.1-.65Z" />
      <path d="M18.5 9a4.5 4.5 0 0 1 0 6" />
    </Svg>
  );
}

/** Curved bubble tail, WhatsApp-style. Fill matches the bubble colour. */
export function BubbleTail({ mine = false, className = '', style }) {
  return (
    <svg
      viewBox="0 0 8 13"
      width="8"
      height="13"
      className={`absolute top-0 ${mine ? '-right-[7px]' : '-left-[7px]'} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d={mine ? 'M0 0C4.1 0 3.6 2.6 4.3 5.1 5 7.9 6.7 11 8 13L0 13Z' : 'M8 0C3.9 0 4.4 2.6 3.7 5.1 3 7.9 1.3 11 0 13L8 13Z'}
      />
    </svg>
  );
}
