// Small outline icons drawn for this page. 24×24, stroke = currentColor.
const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  home: svg('<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>'),
  food: svg('<path d="M4 12h16a8 8 0 0 1-16 0Z"/><path d="M9 8c0-1.5 1-2 1-3.5M13 8c0-1.5 1-2 1-3.5"/>'),
  barbell: svg('<path d="M2.5 12h19"/><rect x="5" y="7.5" width="2.5" height="9" rx="1"/><rect x="16.5" y="7.5" width="2.5" height="9" rx="1"/><path d="M3.5 9.5v5M20.5 9.5v5"/>'),
  history: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 5v4h4"/><path d="M12 8v4.5l3 2"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  moon: svg('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>'),
  auto: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none"/>'),
  scale: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 10a4.5 4.5 0 0 1 7 0"/><path d="M12 10l1.2-2"/>'),
  flame: svg('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.2 3.6-8.4 1.9 1.4 2.4 3.4 2.4 3.4s1.3-1.5 1.3-4.4c2.6 1.9 5.7 5.4 5.7 9.4 0 3.5-2.6 6.1-6.5 6.1Z"/>'),
  egg: svg('<path d="M12 3.5c3.4 0 6 5.2 6 9.2a6 6 0 0 1-12 0c0-4 2.6-9.2 6-9.2Z"/>'),
  walk: svg('<circle cx="13" cy="4.5" r="1.6"/><path d="m10.5 21 2-6-2.5-2.5.8-4.5 3.7 3 3 .5"/><path d="M10.8 8 7.5 9.5 6.5 13"/><path d="m12.5 15 3 6"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  muscle: svg('<path d="M5 15c2-6 5-9 8-9 1.6 0 2.5 1 2.5 2.2 0 1.6-1.6 2.3-3 2.3 1.8 1 5.5 1.5 6.5 4 .9 2.3-1 4.5-4 4.5H8.5C6.2 19 4.5 17.4 5 15Z"/>'),
  ruler: svg('<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>'),
};
