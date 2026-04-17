type P = React.SVGProps<SVGSVGElement>;
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  width: 16,
  height: 16,
};

export const Icon = {
  Plug: (p: P) => (
    <svg {...base} {...p}><path d="M9 2v6" /><path d="M15 2v6" /><path d="M6 10h12v4a6 6 0 0 1-12 0Z" /><path d="M12 20v2" /></svg>
  ),
  Trash: (p: P) => (
    <svg {...base} {...p}><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
  ),
  Plus: (p: P) => (<svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>),
  Refresh: (p: P) => (<svg {...base} {...p}><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16" /><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8" /><path d="M21 3v5h-5" /><path d="M3 21v-5h5" /></svg>),
  Search: (p: P) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>),
  Save: (p: P) => (<svg {...base} {...p}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-8H7v8" /><path d="M7 3v5h8" /></svg>),
  Clock: (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>),
  Edit: (p: P) => (<svg {...base} {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" /></svg>),
  X: (p: P) => (<svg {...base} {...p}><path d="M18 6 6 18M6 6l12 12" /></svg>),
  Terminal: (p: P) => (<svg {...base} {...p}><path d="m4 17 6-6-6-6" /><path d="M12 19h8" /></svg>),
  Info: (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>),
  Database: (p: P) => (<svg {...base} {...p}><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v6a9 3 0 0 0 18 0V5" /><path d="M3 11v6a9 3 0 0 0 18 0v-6" /></svg>),
  ChevronRight: (p: P) => (<svg {...base} {...p}><path d="m9 18 6-6-6-6" /></svg>),
  Copy: (p: P) => (<svg {...base} {...p}><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>),
};
