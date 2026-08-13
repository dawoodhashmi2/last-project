// Consistent 24px stroked line icons — no icon font dependency.
const base = (props) => ({
  width: props.size || 18,
  height: props.size || 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: props.stroke || 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: props.className,
});

export const IconSearch = (p) => (<svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>);
export const IconPin = (p) => (<svg {...base(p)}><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>);
export const IconStar = (p) => (<svg {...base(p)} fill={p.filled ? "currentColor" : "none"}><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z" /></svg>);
export const IconHeart = (p) => (<svg {...base(p)} fill={p.filled ? "currentColor" : "none"}><path d="M12 20s-7-4.4-7-9.4A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7 2.6c0 5-7 9.4-7 9.4Z" /></svg>);
export const IconCalendar = (p) => (<svg {...base(p)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>);
export const IconUser = (p) => (<svg {...base(p)}><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20c1.3-3.6 4-5.4 7.5-5.4S18.2 16.4 19.5 20" /></svg>);
export const IconBell = (p) => (<svg {...base(p)}><path d="M18 15V10a6 6 0 1 0-12 0v5l-1.5 2.5h15L18 15Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>);
export const IconArrow = (p) => (<svg {...base(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const IconChevron = (p) => (<svg {...base(p)}><path d="m6 9 6 6 6-6" /></svg>);
export const IconClose = (p) => (<svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IconFilter = (p) => (<svg {...base(p)}><path d="M4 6h16M7 12h10M10 18h4" /></svg>);
export const IconCheck = (p) => (<svg {...base(p)}><path d="m5 12.5 4.5 4.5L19 7" /></svg>);
export const IconWifi = (p) => (<svg {...base(p)}><path d="M2.5 9a15 15 0 0 1 19 0M6 12.5a10 10 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0" /><circle cx="12" cy="19.5" r="0.6" fill="currentColor" /></svg>);
export const IconBed = (p) => (<svg {...base(p)}><path d="M3 18v-8h13a4 4 0 0 1 4 4v4M3 14h17M3 18v2M20 18v2" /><circle cx="7.5" cy="12" r="1.6" /></svg>);
export const IconLogout = (p) => (<svg {...base(p)}><path d="M15 5V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1M10 12h11M18 9l3 3-3 3" /></svg>);
export const IconPlus = (p) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const IconTrash = (p) => (<svg {...base(p)}><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" /></svg>);
export const IconEdit = (p) => (<svg {...base(p)}><path d="M4 20h4l10-10-4-4L4 16v4ZM14 6l4 4" /></svg>);
export const IconShield = (p) => (<svg {...base(p)}><path d="M12 3 5 6v6c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6l-7-3Z" /></svg>);
