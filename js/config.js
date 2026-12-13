/**
 * Shared Tailwind config & UI shell helpers for Pit Stop Pass.
 * Loaded synchronously before Tailwind CDN evaluates.
 */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'milestone-yellow': '#FFC21A',
        'on-milestone-yellow': '#1B1F24',
        'tarmac': '#1B1F24',
        'on-tarmac': '#F2F3EF',
        'chalk': '#F2F3EF',
        'on-chalk': '#1B1F24',
        'highway-green': '#0E7C52',
        'brake-red': '#D8432F',
        'primary': '#FFC21A',
        'on-primary': '#1B1F24',
        'primary-container': '#FFEFD4',
        'on-primary-container': '#3F2E00',
        'secondary': '#1B1F24',
        'on-secondary': '#FFFFFF',
        'secondary-container': '#E0E2E9',
        'on-secondary-container': '#181C21',
        'surface': '#F2F3EF',
        'on-surface': '#1B1F24',
        'surface-container': '#FFFFFF',
        'surface-container-low': '#E2E3DF',
        'surface-container-high': '#2D3136',
        'on-surface-variant': '#5D5F5C',
        'outline': '#AAACA8',
        'outline-variant': '#C5C7C3',
        'success': '#0E7C52',
        'on-success': '#FFFFFF',
        'success-container': '#D8F3E1',
        'on-success-container': '#0F3D1F',
        'error': '#D8432F',
        'on-error': '#FFFFFF',
        'error-container': '#FDE8E5',
        'on-error-container': '#7A1C10',
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '10px',
        'md': '12px',
        'lg': '16px',
        'xl': '20px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section': '40px',
        'page-margin': '32px',
      },
      fontFamily: {
        'display': ['"Big Shoulders Display"', '"Sofia Sans Condensed"', 'sans-serif'],
        'headline': ['"Big Shoulders Display"', '"Sofia Sans Condensed"', 'sans-serif'],
        'title': ['"Instrument Sans"', '"Afacad Flux"', 'sans-serif'],
        'body': ['"Instrument Sans"', '"Afacad Flux"', 'sans-serif'],
        'label': ['"Instrument Sans"', '"Afacad Flux"', 'sans-serif'],
        'mono': ['"JetBrains Mono"', '"Spline Sans Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['44px', { lineHeight: '48px', letterSpacing: '-0.5px', fontWeight: '800' }],
        'display-lg-mobile': ['32px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '800' }],
        'headline-lg': ['32px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '700' }],
        'title-lg': ['20px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '700' }],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '18px', letterSpacing: '0.2px', fontWeight: '600' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.4px', fontWeight: '600' }],
        'mono-md': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '220ms',
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
};

/**
 * Kilometre stone SVG logo mark from Pit Stop Pass brand guidelines.
 */
function getKilometreStoneLogoSvg(sizeClass = 'w-11 h-11') {
  return `
    <svg viewBox="0 0 44 44" class="${sizeClass} shrink-0" role="img" aria-label="Pit Stop Pass kilometre stone logo">
      <path d="M8 14 C8 6, 36 6, 36 14 L38 40 C38 41.5, 37 42, 35.5 42 L8.5 42 C7 42, 6 41.5, 6 40 Z" fill="#F2F3EF" stroke="#1B1F24" stroke-width="1.5"/>
      <path d="M8 14 C8 6, 36 6, 36 14 L36.6 20 L7.4 20 Z" fill="#FFC21A"/>
      <rect x="20.75" y="21" width="2.5" height="4.5" rx="1" fill="#1B1F24"/>
      <rect x="20.75" y="28" width="2.5" height="4.5" rx="1" fill="#1B1F24"/>
      <rect x="20.75" y="35" width="2.5" height="4.5" rx="1" fill="#1B1F24"/>
      <text x="22" y="16" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="7" fill="#1B1F24">PSP</text>
    </svg>
  `;
}

/**
 * Renders the shared Dark Tarmac sidebar into #app-sidebar.
 */
function renderSidebar(activePage, rider) {
  const container = document.getElementById('app-sidebar');
  if (!container) return;

  const navItems = [
    { id: 'dashboard', href: 'dashboard.html', icon: 'dashboard', label: 'Dashboard' },
    { id: 'planner', href: 'planner.html', icon: 'map', label: 'Trip Planner' },
    { id: 'history', href: 'trip-history.html', icon: 'history', label: 'Trip History' },
    { id: 'perks', href: 'perks.html', icon: 'confirmation_number', label: 'Pass & Perks' },
  ];

  const initials = (rider?.name || 'Aarav Mehta')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navLinksHtml = navItems
    .map((item) => {
      const isActive = item.id === activePage;
      const cls = isActive
        ? 'inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-milestone-yellow text-on-milestone-yellow font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap'
        : 'inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-on-tarmac hover:bg-surface-container-high font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap';
      const iconCls = isActive
        ? 'material-symbols-outlined text-title-md'
        : 'material-symbols-outlined text-title-md text-milestone-yellow';

      return `
        <a href="${item.href}" ${isActive ? 'aria-current="page"' : ''} class="${cls}">
          <span class="${iconCls}" aria-hidden="true">${item.icon}</span>
          <span>${item.label}</span>
        </a>
      `;
    })
    .join('');

  container.className =
    'bg-tarmac text-on-tarmac w-full lg:w-64 shrink-0 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-dashed border-milestone-yellow lg:min-h-screen';

  container.innerHTML = `
    <div class="flex flex-col">
      <div class="p-gutter-lg border-b border-surface-container-high">
        <a href="dashboard.html" class="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-milestone-yellow rounded">
          ${getKilometreStoneLogoSvg('w-11 h-11')}
          <div class="flex flex-col">
            <span class="font-headline text-title-lg text-milestone-yellow uppercase tracking-tight leading-none">Pit Stop Pass</span>
            <span class="font-mono text-mono-md text-outline leading-none mt-gutter-xs">INDIA HIGHWAY</span>
          </div>
        </a>
      </div>

      <nav aria-label="Primary" class="p-gutter-md flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto">
        ${navLinksHtml}
      </nav>
    </div>

    <div class="hidden lg:flex flex-col gap-gutter-md p-gutter-lg border-t border-surface-container-high">
      <div class="text-xs font-mono text-outline leading-snug">
        Plan the ride. Pick the stops. Pocket the perks.
      </div>
      <div class="flex items-center gap-gutter-sm">
        <div class="w-10 h-10 rounded-full bg-milestone-yellow text-on-milestone-yellow flex items-center justify-center font-headline text-title-lg shrink-0" aria-hidden="true">
          ${initials}
        </div>
        <div class="min-w-0">
          <p class="font-label text-label-lg text-on-tarmac leading-none truncate">${rider?.name || 'Aarav Mehta'}</p>
          <p class="font-mono text-mono-md text-outline leading-none mt-gutter-xs truncate">${rider?.plate || 'MH-02'} • ${rider?.homeCity || 'Mumbai'}</p>
        </div>
      </div>
    </div>
  `;
}
