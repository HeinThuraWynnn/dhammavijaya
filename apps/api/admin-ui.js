export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[char]);

export function safeUrl(path, params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

export function youtubeHref(kind, id) {
  const safeId = encodeURIComponent(id ?? '');
  if (kind === 'video') return `https://www.youtube.com/watch?v=${safeId}`;
  if (kind === 'channel') return `https://www.youtube.com/channel/${safeId}`;
  return `https://www.youtube.com/playlist?list=${safeId}`;
}

export function youtubeEmbedSrc(kind, id) {
  const safeId = encodeURIComponent(id ?? '');
  if (kind === 'video') return `https://www.youtube-nocookie.com/embed/${safeId}?playsinline=1&rel=0`;
  const listId = kind === 'channel' ? `UU${safeId.slice(2)}` : safeId;
  return `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}&playsinline=1&rel=0`;
}

export const adminCopy = {
  en: {
    studioTitle: 'Dhamma Vijaya',
    studioSubtitle: 'CONTENT STUDIO',
    skipToContent: 'Skip to main content',
    openNav: 'Open navigation menu',
    closeNav: 'Close navigation menu',
    navWorkspace: 'WORKSPACE',
    navContent: 'CONTENT',
    navManagement: 'MANAGEMENT',
    navOverview: 'Overview',
    navReviewQueue: 'Review queue',
    navTeachings: 'Dhamma teachings',
    navBooks: 'Book library',
    navTalks: 'Dhamma talks',
    navMedia: 'Media & files',
    navUsers: 'Users & access',
    navAudit: 'Audit log',
    navSettings: 'System settings',
    roadmapTag: 'Roadmap',
    signOut: 'Sign out',
    breadcrumbWorkspace: 'Workspace',
    breadcrumbContent: 'Content',
    overviewTitle: 'Content overview',
    overviewSubtitle: 'Manage and review Dhamma resources.',
    addContent: '+ Add content',
    addBook: 'Add book',
    addTalk: 'Add Dhamma talk',
    cardBooks: 'Book records',
    cardTalks: 'Talk sources',
    cardTeachings: 'Teachings',
    cardReviewQueue: 'Review queue',
    unavailableLabel: 'Not tracked',
    readinessTitle: 'Content readiness',
    searchPlaceholder: 'Search content...',
    searchBooksPlaceholder: 'Search title, number, or PDF key...',
    searchTalksPlaceholder: 'Search title, YouTube ID, or record ID...',
    allTypes: 'All types',
    typeBooks: 'Books',
    typeTalks: 'Dhamma talks',
    allStatuses: 'All publication statuses',
    allLanguages: 'All languages',
    allTalkKinds: 'All source types',
    colCollection: 'Collection',
    colRecords: 'Records',
    colStatus: 'Publication status',
    colAction: 'Action',
    manageAction: 'Manage',
    myanmarBooks: 'Myanmar books',
    englishBooks: 'English books',
    youtubeSources: 'YouTube sources',
    releaseReadiness: 'Release readiness',
    viewChecks: 'View checks',
    noReadinessMatch: 'No collections match the current filter.',
    booksTitle: 'Book library',
    booksSubtitle: 'Manage Myanmar and English PDF/EPUB editions.',
    talksTitle: 'Dhamma talks',
    talksSubtitle: 'Manage YouTube channels, playlists, and individual talks.',
    newBookTitle: 'Add book',
    editBookTitle: 'Edit book',
    newTalkTitle: 'Add Dhamma talk',
    editTalkTitle: 'Edit Dhamma talk',
    backToBooks: 'Back to book library',
    backToTalks: 'Back to Dhamma talks',
    savedBanner: 'Catalog entry saved.',
    signedOutBanner: 'Signed out of admin session.',
    statusPublished: 'Published',
    statusPreview: 'Preview',
    statusDraft: 'Draft',
    langMyanmar: 'Myanmar',
    langEnglish: 'English',
    kindChannel: 'Channel',
    kindPlaylist: 'Playlist',
    kindVideo: 'Video',
    sortLabel: 'Sort',
    sortPosition: 'Position',
    sortNumber: 'Number',
    sortTitle: 'Title A–Z',
    sortStatus: 'Status',
    sortKind: 'Type',
    filterSubmit: 'Apply',
    resetFilters: 'Reset filters',
    saveChanges: 'Save changes',
    saveDraft: 'Save as draft',
    createEntry: 'Create entry',
    previewPdf: 'Open PDF',
    inlinePdfPreview: 'Inline PDF preview',
    loadInlinePdf: 'Load inline PDF preview',
    openYouTube: 'Open on YouTube',
    loadPlayerPreview: 'Load player preview',
    storageVerified: 'PDF verified in storage',
    storageMissing: 'PDF missing in storage',
    storagePending: 'Uploaded on save',
    loginTitle: 'Dhamma Vijaya Studio',
    loginSubtitle: 'CONTENT STUDIO',
    loginHeading: 'Administrator sign-in',
    loginBody: 'Sign in with an authorized administrator account to manage the Dhamma Vijaya catalog.',
    loginBodyLocal: 'Enter the local studio password to manage the development catalog on this device.',
    signInGoogle: 'Sign in with Google',
    signingIn: 'Redirecting to Google…',
    localAuthTitle: 'Local catalog authentication',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter administrator password',
    showPassword: 'Show',
    hidePassword: 'Hide',
    showPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
    signInButton: 'Sign in',
    signingInLocal: 'Signing in…',
    passwordRequired: 'Please enter the administrator password.',
    invalidPassword: 'Incorrect password. Please try again.',
    rateLimited: 'Too many failed sign-in attempts. Please wait a minute and try again.',
    sessionRequired: 'Sign in to access the Content Studio.',
    localConfigUnavailableTitle: 'Local setup required',
    localConfigUnavailableBody: 'Local administrator sign-in is not configured. Copy .dev.vars.example to .dev.vars at the repository root, set LOCAL_ADMIN_PASSWORD, and restart the dev server.',
    loopbackOnlyError: 'Local administrator access is restricted to direct loopback connections.',
  },
  my: {
    studioTitle: 'Dhamma Vijaya',
    studioSubtitle: 'CONTENT STUDIO',
    skipToContent: 'အဓိကအကြောင်းအရာသို့ ကျော်သွားရန်',
    openNav: 'မီနူး ဖွင့်ရန်',
    closeNav: 'မီနူး ပိတ်ရန်',
    navWorkspace: 'လုပ်ငန်းခွင်',
    navContent: 'အကြောင်းအရာ',
    navManagement: 'စီမံခန့်ခွဲမှု',
    navOverview: 'ခြုံငုံသုံးသပ်ချက်',
    navReviewQueue: 'စိစစ်ရန်တန်းစီ',
    navTeachings: 'ဓမ္မသင်ခန်းစာများ',
    navBooks: 'စာအုပ်တိုက်',
    navTalks: 'တရားတော်များ',
    navMedia: 'မီဒီယာနှင့် ဖိုင်များ',
    navUsers: 'အသုံးပြုသူနှင့် ခွင့်ပြုချက်',
    navAudit: 'မှတ်တမ်းစစ်ဆေးချက်',
    navSettings: 'စနစ်ဆက်တင်',
    roadmapTag: 'လာမည်',
    signOut: 'ထွက်မည်',
    breadcrumbWorkspace: 'လုပ်ငန်းခွင်',
    breadcrumbContent: 'အကြောင်းအရာ',
    overviewTitle: 'အကြောင်းအရာ ခြုံငုံသုံးသပ်ချက်',
    overviewSubtitle: 'ဓမ္မစာအုပ်နှင့် တရားတော်အရင်းအမြစ်များကို စီမံစိစစ်ရန်။',
    addContent: '+ အသစ်ထည့်ရန်',
    addBook: 'စာအုပ်အသစ်ထည့်ရန်',
    addTalk: 'တရားတော်အသစ်ထည့်ရန်',
    cardBooks: 'စာအုပ်မှတ်တမ်းများ',
    cardTalks: 'တရားတော်ရင်းမြစ်များ',
    cardTeachings: 'သင်ခန်းစာများ',
    cardReviewQueue: 'စိစစ်ရန်တန်းစီ',
    unavailableLabel: 'မမှတ်တမ်းတင်ထားပါ',
    readinessTitle: 'အကြောင်းအရာ အဆင်သင့်ဖြစ်မှု',
    searchPlaceholder: 'အကြောင်းအရာ ရှာရန်...',
    searchBooksPlaceholder: 'ခေါင်းစဉ်၊ နံပါတ် သို့မဟုတ် PDF key ရှာရန်...',
    searchTalksPlaceholder: 'ခေါင်းစဉ်၊ YouTube ID သို့မဟုတ် ID ရှာရန်...',
    allTypes: 'အမျိုးအစားအားလုံး',
    typeBooks: 'စာအုပ်များ',
    typeTalks: 'တရားတော်များ',
    allStatuses: 'ထုတ်ဝေမှုအခြေအနေအားလုံး',
    allLanguages: 'ဘာသာစကားအားလုံး',
    allTalkKinds: 'ရင်းမြစ်အမျိုးအစားအားလုံး',
    colCollection: 'စုစည်းမှု',
    colRecords: 'မှတ်တမ်း',
    colStatus: 'ထုတ်ဝေမှုအခြေအနေ',
    colAction: 'လုပ်ဆောင်ချက်',
    manageAction: 'စီမံရန်',
    myanmarBooks: 'မြန်မာစာအုပ်များ',
    englishBooks: 'အင်္ဂလိပ်စာအုပ်များ',
    youtubeSources: 'YouTube တရားတော်များ',
    releaseReadiness: 'ထုတ်ဝေရန် အဆင်သင့်ဖြစ်မှု',
    viewChecks: 'စစ်ဆေးချက်များကြည့်ရန်',
    noReadinessMatch: 'ရှာဖွေမှုနှင့် ကိုက်ညီသော စုစည်းမှု မရှိပါ။',
    booksTitle: 'စာအုပ်တိုက်',
    booksSubtitle: 'မြန်မာနှင့် အင်္ဂလိပ် PDF/EPUB စာအုပ်များကို စီမံရန်။',
    talksTitle: 'တရားတော်များ',
    talksSubtitle: 'YouTube ချန်နယ်၊ ပလေးလစ်နှင့် တရားတော်များကို စီမံရန်။',
    newBookTitle: 'စာအုပ်အသစ်ထည့်ရန်',
    editBookTitle: 'စာအုပ်ပြင်ဆင်ရန်',
    newTalkTitle: 'တရားတော်အသစ်ထည့်ရန်',
    editTalkTitle: 'တရားတော်ပြင်ဆင်ရန်',
    backToBooks: 'စာအုပ်တိုက်သို့ ပြန်သွားရန်',
    backToTalks: 'တရားတော်စာရင်းသို့ ပြန်သွားရန်',
    savedBanner: 'မှတ်တမ်းကို သိမ်းဆည်းပြီးပါပြီ။',
    signedOutBanner: 'စီမံခန့်ခွဲသူအကောင့်မှ ထွက်ပြီးပါပြီ။',
    statusPublished: 'ထုတ်ဝေပြီး',
    statusPreview: 'အစမ်းကြည့်',
    statusDraft: 'မူကြမ်း',
    langMyanmar: 'မြန်မာ',
    langEnglish: 'အင်္ဂလိပ်',
    kindChannel: 'ချန်နယ်',
    kindPlaylist: 'ပလေးလစ်',
    kindVideo: 'ဗီဒီယို',
    sortLabel: 'စီရန်',
    sortPosition: 'အစဉ်လိုက်',
    sortNumber: 'စာအုပ်နံပါတ်',
    sortTitle: 'ခေါင်းစဉ်',
    sortStatus: 'အခြေအနေ',
    sortKind: 'အမျိုးအစား',
    filterSubmit: 'စစ်ထုတ်ရန်',
    resetFilters: 'ပြန်လည်သတ်မှတ်ရန်',
    saveChanges: 'ပြင်ဆင်ချက်သိမ်းရန်',
    saveDraft: 'မူကြမ်းအဖြစ်သိမ်းရန်',
    createEntry: 'မှတ်တမ်းဖန်တီးရန်',
    previewPdf: 'PDF ဖွင့်ကြည့်ရန်',
    inlinePdfPreview: 'စာမျက်နှာတွင်း PDF အစမ်းကြည့်',
    loadInlinePdf: 'PDF အစမ်းကြည့်ဖွင့်ရန်',
    openYouTube: 'YouTube တွင် ဖွင့်ရန်',
    loadPlayerPreview: 'အစမ်းဖွင့်ကြည့်ရန်',
    storageVerified: 'PDF ဖိုင်ကို စစ်ဆေးအတည်ပြုပြီး',
    storageMissing: 'PDF ဖိုင် မတွေ့ရှိပါ',
    storagePending: 'သိမ်းဆည်းချိန်တွင် တင်မည်',
    loginTitle: 'Dhamma Vijaya Studio',
    loginSubtitle: 'CONTENT STUDIO',
    loginHeading: 'စီမံခန့်ခွဲသူ ဝင်ရောက်ရန်',
    loginBody: 'စာအုပ်နှင့် တရားတော်စာရင်းများကို စီမံရန် ခွင့်ပြုထားသော စီမံခန့်ခွဲသူအကောင့်ဖြင့် ဝင်ရောက်ပါ။',
    loginBodyLocal: 'ဤစက်ပေါ်ရှိ development စာရင်းများကို စီမံရန် local စီမံခန့်ခွဲသူ စကားဝှက်ကို ထည့်သွင်းပါ။',
    signInGoogle: 'Google ဖြင့် ဝင်ရောက်ရန်',
    signingIn: 'Google သို့ ချိတ်ဆက်နေသည်…',
    localAuthTitle: 'Local စီမံခန့်ခွဲမှု ဝင်ရောက်ခြင်း',
    passwordLabel: 'စကားဝှက်',
    passwordPlaceholder: 'စီမံခန့်ခွဲသူ စကားဝှက် ထည့်ပါ',
    showPassword: 'ပြရန်',
    hidePassword: 'ဝှက်ရန်',
    showPasswordLabel: 'စကားဝှက် ပြရန်',
    hidePasswordLabel: 'စကားဝှက် ဝှက်ရန်',
    signInButton: 'ဝင်ရောက်မည်',
    signingInLocal: 'ဝင်ရောက်နေသည်…',
    passwordRequired: 'စီမံခန့်ခွဲသူ စကားဝှက် ထည့်သွင်းပါ။',
    invalidPassword: 'စကားဝှက် မှားယွင်းနေပါသည်။ ထပ်မံကြိုးစားပါ။',
    rateLimited: 'ဝင်ရောက်ရန် ကြိုးစားမှု များလွန်းနေပါသည်။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားပါ။',
    sessionRequired: 'Content Studio ကို အသုံးပြုရန် ဝင်ရောက်ရန် လိုအပ်ပါသည်။',
    localConfigUnavailableTitle: 'Local ဆက်တင် ပြင်ဆင်ရန် လိုအပ်ပါသည်',
    localConfigUnavailableBody: 'Local စီမံခန့်ခွဲသူ ဝင်ရောက်မှု မသတ်မှတ်ရသေးပါ။ Repository root ရှိ .dev.vars.example ကို .dev.vars အဖြစ် ကူးယူ၍ LOCAL_ADMIN_PASSWORD သတ်မှတ်ပြီး dev server ကို ပြန်လည်စတင်ပါ။',
    loopbackOnlyError: 'Local စနစ်တွင် စီမံခန့်ခွဲမှုကို ဤစက်မှ တိုက်ရိုက်ချိတ်ဆက်မှု (loopback) အတွက်သာ ခွင့်ပြုထားပါသည်။',
  },
};

const icon = (paths, size = 18) =>
  `<svg class="nav-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

export const icons = {
  overview: icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  queue: icon('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  teachings: icon('<path d="M12 4.5c2.2 2.6 3.2 5.2 3.2 8.2s-1 5.4-3.2 6.8c-2.2-1.4-3.2-3.8-3.2-6.8s1-5.6 3.2-8.2Z"/><path d="M8.8 14c-2.3-1.3-4-3.4-4.5-6 2.6.4 4.5 1.9 5.4 3.9"/><path d="M15.2 14c2.3-1.3 4-3.4 4.5-6-2.6.4-4.5 1.9-5.4 3.9"/>'),
  books: icon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/>'),
  talks: icon('<rect x="3" y="5" width="18" height="14" rx="2.5"/><polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none"/>'),
  media: icon('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/>'),
  users: icon('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c1.2-2.6 3.2-3.8 5.5-3.8s4.3 1.2 5.5 3.8"/><path d="M16.5 11.5a2.5 2.5 0 1 0 0-5"/><path d="M17.5 15.5c1.7.4 3 1.5 3.8 3.5"/>'),
  audit: icon('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>'),
  settings: icon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.16.07.33.1.51.1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.26.39-1.51 1Z"/>'),
  menu: icon('<path d="M4 6h16M4 12h16M4 18h16"/>', 20),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>', 20),
  search: icon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 16),
  chevronRight: icon('<path d="M9 6l6 6-6 6"/>', 16),
  chevronLeft: icon('<path d="M15 6l-6 6 6 6"/>', 16),
  external: icon('<path d="M14 5h5v5M19 5l-8.5 8.5"/><path d="M18 13v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18V7.5A1.5 1.5 0 0 1 5.5 6h5"/>', 15),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 15),
  alert: icon('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5h.01"/>', 15),
  logout: icon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>', 16),
};

export const adminStyles = `
:root {
  --bg-canvas: #F8F5ED;
  --bg-surface: #FFFDF9;
  --bg-subtle: #F1EADF;
  --bg-tint: #EFE6D7;
  --bg-hover: #F5EFE4;
  --bg-warning: #F2E8D4;
  --bg-lotus-tint: #EDF2EA;
  --bg-danger-tint: #F9ECE9;
  --bg-overlay: rgba(48, 42, 36, 0.42);
  --ink-primary: #302A24;
  --ink-secondary: #5E5347;
  --ink-muted: #6B5E4F;
  --ink-inverse: #FFFDF9;
  --ink-lotus: #394A33;
  --ink-warning: #5A421C;
  --ink-danger: #8B3A2B;
  --accent-primary: #74502F;
  --accent-primary-hover: #5E3F24;
  --accent-lotus: #586B50;
  --border-subtle: #E3DBCE;
  --border-control: #8D7B66;
  --focus-ring: #74502F;
  --font-sans: "Noto Sans Myanmar", "Pyidaungsu", "Myanmar Sangam MN", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-pill: 999px;
  --shadow-menu: 0 8px 24px rgba(48, 42, 36, 0.12);
  color-scheme: light;
}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg-canvas); color: var(--ink-primary); font-family: var(--font-sans); font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased; overflow-x: clip; }
:lang(my) { line-height: 2 !important; }
:lang(my), :lang(my) * { letter-spacing: 0; }
a { color: var(--accent-primary); text-decoration: none; }
a:hover { text-decoration: underline; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }

.skip-link { position: absolute; left: -9999px; top: 8px; z-index: 100; background: var(--accent-primary); color: var(--ink-inverse); padding: 10px 16px; border-radius: var(--radius-md); font-weight: 600; }
.skip-link:focus { left: 16px; }

.studio-shell { display: flex; min-height: 100vh; width: 100%; overflow-x: clip; }
.studio-sidebar {
  width: 256px; min-width: 256px; background: var(--bg-surface); border-right: 1px solid var(--border-subtle);
  display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; overflow-y: auto; z-index: 40;
}
.sidebar-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 18px 18px 14px; }
.studio-brand { display: flex; align-items: center; gap: 11px; color: var(--ink-primary); text-decoration: none; min-width: 0; }
.studio-brand:hover { text-decoration: none; }
.studio-emblem { width: 34px; height: 34px; object-fit: contain; flex-shrink: 0; border-radius: 6px; }
.brand-text { display: flex; flex-direction: column; min-width: 0; }
.brand-title { font-size: 15px; font-weight: 700; line-height: 1.25; color: var(--ink-primary); }
.brand-sub { font-size: 10.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); margin-top: 2px; }
.drawer-close { display: none; width: 44px; height: 44px; align-items: center; justify-content: center; background: transparent; border: 1px solid transparent; border-radius: var(--radius-md); color: var(--ink-secondary); }

.sidebar-nav { padding: 4px 12px 16px; flex: 1; }
.nav-group { margin-top: 14px; }
.nav-group:first-child { margin-top: 6px; }
.nav-group-label { margin: 0 0 6px; padding: 0 10px; font-size: 11px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); }
.nav-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.nav-item {
  display: flex; align-items: center; gap: 9px; padding: 9px 10px; min-height: 40px; border-radius: var(--radius-md);
  font-size: 13.75px; font-weight: 500; color: var(--ink-secondary); text-decoration: none; transition: background 140ms ease-out, color 140ms ease-out;
}
a.nav-item:hover { background: var(--bg-hover); color: var(--ink-primary); text-decoration: none; }
a.nav-item[aria-current="page"] { background: var(--bg-tint); color: var(--ink-primary); font-weight: 600; }
.nav-item.is-unavailable { color: var(--ink-muted); cursor: default; }
.nav-icon { flex-shrink: 0; opacity: 0.85; }
.nav-item[aria-current="page"] .nav-icon { opacity: 1; }
.nav-label { flex: 1; min-width: 0; overflow-wrap: break-word; }
.nav-tag { font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: var(--radius-pill); background: var(--bg-subtle); color: var(--ink-secondary); border: 1px solid var(--border-subtle); }

.sidebar-footer { padding: 14px 16px; border-top: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 8px; background: var(--bg-surface); }
.account-summary { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.avatar-badge {
  width: 32px; height: 32px; border-radius: var(--radius-pill); background: var(--bg-tint); border: 1px solid var(--border-subtle);
  color: var(--ink-primary); display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex-shrink: 0;
}
.account-meta { min-width: 0; flex: 1; }
.account-name { font-size: 13px; font-weight: 600; color: var(--ink-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.account-role { font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.icon-btn {
  display: inline-flex; align-items: center; justify-content: center; min-width: 36px; min-height: 36px; padding: 6px;
  background: transparent; border: 1px solid transparent; border-radius: var(--radius-md); color: var(--ink-secondary);
}
.icon-btn:hover { background: var(--bg-hover); color: var(--ink-primary); border-color: var(--border-subtle); }

.studio-workspace { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.studio-header {
  height: 64px; min-height: 64px; background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle);
  padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 16px;
}
.header-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
.mobile-menu-btn {
  display: none; width: 44px; height: 44px; align-items: center; justify-content: center;
  background: var(--bg-surface); border: 1px solid var(--border-control); border-radius: var(--radius-md); color: var(--ink-primary);
}
.breadcrumbs { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--ink-muted); flex-wrap: wrap; }
.breadcrumbs a { color: var(--ink-secondary); font-weight: 500; }
.breadcrumbs [aria-current="page"] { color: var(--ink-primary); font-weight: 600; }
.header-right { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
.env-badge {
  display: inline-flex; align-items: center; padding: 5px 12px; border-radius: var(--radius-sm);
  background: var(--bg-subtle); border: 1px solid var(--border-subtle); color: var(--ink-secondary); font-size: 12.5px; font-weight: 600;
}
.lang-switch { display: inline-flex; align-items: center; gap: 4px; padding: 3px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); background: var(--bg-canvas); }
.lang-switch a {
  padding: 4px 8px; border-radius: 4px; font-size: 12.5px; font-weight: 600; color: var(--ink-secondary); text-decoration: none; min-height: 28px; display: inline-flex; align-items: center;
}
.lang-switch a[aria-current="true"] { background: var(--bg-surface); color: var(--ink-primary); border: 1px solid var(--border-subtle); }

.studio-main { padding: 28px 32px 48px; max-width: 1120px; width: 100%; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.page-title { margin: 0; font-size: clamp(22px, 2.5vw, 27px); font-weight: 700; line-height: 1.25; color: var(--ink-primary); letter-spacing: -0.015em; }
.page-subtitle { margin: 4px 0 0; font-size: 14px; color: var(--ink-muted); }
.count-pill { padding: 2px 10px; border-radius: var(--radius-pill); background: var(--bg-subtle); border: 1px solid var(--border-subtle); font-size: 12.5px; font-weight: 600; color: var(--ink-secondary); }

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 8px 16px;
  border-radius: var(--radius-md); font-size: 14px; font-weight: 600; border: 1px solid transparent; text-decoration: none; transition: background 140ms ease-out;
}
.btn:hover { text-decoration: none; }
.btn-primary { background: var(--accent-primary); color: var(--ink-inverse); }
.btn-primary:hover { background: var(--accent-primary-hover); }
.btn-secondary { background: var(--bg-surface); color: var(--ink-primary); border-color: var(--border-control); }
.btn-secondary:hover { background: var(--bg-hover); }
.btn-sm { min-height: 34px; padding: 5px 12px; font-size: 13px; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }

.action-menu { position: relative; }
.action-menu summary { list-style: none; cursor: pointer; }
.action-menu summary::-webkit-details-marker { display: none; }
.menu-popover {
  position: absolute; right: 0; top: calc(100% + 6px); min-width: 210px; background: var(--bg-surface);
  border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-menu); padding: 6px; z-index: 30;
}
.menu-item {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-md); color: var(--ink-primary); font-size: 14px; font-weight: 500;
}
.menu-item:hover { background: var(--bg-hover); text-decoration: none; }

.summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-top: 22px; }
.stat-card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); padding: 18px 20px; }
.stat-label { margin: 0 0 8px; font-size: 13px; font-weight: 500; color: var(--ink-secondary); }
.stat-value { margin: 0; font-size: clamp(26px, 2.8vw, 32px); font-weight: 700; line-height: 1.1; color: var(--ink-primary); font-variant-numeric: tabular-nums; }
.stat-note { margin: 6px 0 0; font-size: 12px; color: var(--ink-muted); }

.card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); padding: 20px 22px; margin-top: 20px; }
.card-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.card-title { margin: 0; font-size: 16px; font-weight: 600; color: var(--ink-primary); }

.filter-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.search-field { position: relative; flex: 1 1 240px; min-width: 200px; }
.search-field .nav-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-muted); pointer-events: none; }
.input, .select, .textarea {
  width: 100%; min-height: 40px; padding: 8px 12px; background: var(--bg-surface); border: 1px solid var(--border-control);
  border-radius: var(--radius-md); font-size: 14px; color: var(--ink-primary);
}
.search-field .input { padding-left: 36px; }
.filter-select { width: auto; min-width: 155px; flex: 0 1 auto; }

.table-wrap { width: 100%; overflow-x: auto; margin-top: 14px; }
.data-table { width: 100%; border-collapse: collapse; text-align: left; }
.data-table th {
  padding: 10px 12px; font-size: 12.5px; font-weight: 600; color: var(--ink-secondary);
  border-bottom: 1px solid var(--border-subtle); white-space: nowrap;
}
.data-table td { padding: 13px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; font-size: 14px; }
.data-table tbody tr:last-child td { border-bottom: 0; }
.data-table tbody tr:hover { background: #FAF6EE; }
.cell-num { font-variant-numeric: tabular-nums; font-weight: 500; }
.cell-right { text-align: right; }
.cell-center { text-align: center; }
.row-title { font-weight: 600; color: var(--ink-primary); overflow-wrap: break-word; }
.row-sub { font-size: 12.5px; color: var(--ink-muted); margin-top: 2px; overflow-wrap: anywhere; }
.row-untitled { font-style: italic; color: var(--ink-secondary); font-weight: 500; }

.status-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: var(--radius-sm);
  font-size: 12.5px; font-weight: 600; line-height: 1.35; border: 1px solid transparent; white-space: nowrap;
}
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
.status-published { background: var(--bg-lotus-tint); color: var(--ink-lotus); border-color: #C7D4C0; }
.status-preview { background: var(--bg-warning); color: var(--ink-warning); border-color: #E2D1B0; }
.status-draft { background: var(--bg-subtle); color: var(--ink-secondary); border-color: var(--border-subtle); }
.status-danger { background: var(--bg-danger-tint); color: var(--ink-danger); border-color: #E4C1B9; }
.status-group { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.row-actions { display: inline-flex; align-items: center; gap: 10px; justify-content: flex-end; flex-wrap: nowrap; white-space: nowrap; }
.action-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 600; color: var(--accent-primary); padding: 4px 6px; border-radius: 6px; white-space: nowrap; }
.action-link:hover { background: var(--bg-tint); text-decoration: none; }

.readiness-bar { margin-top: 16px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); }
.readiness-summary {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 22px;
  cursor: pointer; list-style: none; font-size: 15.5px; font-weight: 600; color: var(--ink-primary);
}
.readiness-summary::-webkit-details-marker { display: none; }
.readiness-action { display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 600; color: var(--ink-secondary); }
.readiness-body { padding: 4px 22px 20px; border-top: 1px solid var(--border-subtle); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; }
.check-item { padding-top: 12px; }
.check-label { font-size: 12.5px; font-weight: 600; color: var(--ink-secondary); margin-bottom: 4px; }
.check-detail { font-size: 13.5px; color: var(--ink-primary); }

.banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px;
  border-radius: var(--radius-md); border: 1px solid var(--border-subtle); margin-bottom: 18px; font-size: 14px; font-weight: 500;
}
.banner-success { background: var(--bg-lotus-tint); color: var(--ink-lotus); border-color: #C7D4C0; }
.banner-warning { background: var(--bg-warning); color: var(--ink-warning); border-color: #E2D1B0; }
.banner-error { background: var(--bg-danger-tint); color: var(--ink-danger); border-color: #E4C1B9; }

.editor-grid { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(280px, 1fr); gap: 20px; margin-top: 18px; align-items: start; }
.editor-panel { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); padding: 22px; }
.editor-sidebar { position: sticky; top: 20px; }
.form-stack { display: flex; flex-direction: column; gap: 16px; }
.form-row-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 13.5px; font-weight: 600; color: var(--ink-primary); }
.field-hint { font-size: 12.5px; color: var(--ink-muted); margin: 0; overflow-wrap: anywhere; }
.divider { border: 0; border-top: 1px solid var(--border-subtle); margin: 6px 0; }
.meta-list { margin: 0; display: grid; gap: 10px; }
.meta-pair { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; }
.meta-pair dt { color: var(--ink-muted); }
.meta-pair dd { margin: 0; font-weight: 600; color: var(--ink-primary); text-align: right; overflow-wrap: anywhere; }
.sidebar-actions { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
.preview-box { margin-top: 12px; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); overflow: hidden; background: var(--bg-canvas); }
.preview-frame { width: 100%; height: 420px; border: 0; display: block; background: #FFF; }
.video-frame { width: 100%; aspect-ratio: 16 / 9; border: 0; display: block; background: #1B1713; }
.empty-state { padding: 36px 20px; text-align: center; color: var(--ink-secondary); }
.empty-state p { margin: 6px 0 14px; color: var(--ink-muted); }

.login-page { min-height: 100vh; display: grid; place-items: center; padding: 24px 16px; background: var(--bg-canvas); }
.login-card { width: min(100%, 440px); background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 12px; padding: 28px 26px; }
.login-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.login-heading { margin: 0 0 8px; font-size: 22px; font-weight: 700; color: var(--ink-primary); }
.login-copy { margin: 0 0 20px; font-size: 14px; color: var(--ink-secondary); line-height: 1.6; }
.password-wrap { position: relative; display: flex; align-items: center; }
.password-input { padding-right: 78px; }
.password-toggle {
  position: absolute; right: 6px; min-height: 30px; min-width: 54px; padding: 4px 10px;
  border: 1px solid var(--border-subtle); border-radius: var(--radius-sm);
  background: var(--bg-subtle); color: var(--ink-secondary); font-size: 12.5px; font-weight: 600;
}
.password-toggle:hover { background: var(--bg-tint); color: var(--ink-primary); }
.input[aria-invalid="true"] { border-color: var(--ink-danger); }
.field-error { margin: 2px 0 0; font-size: 13px; font-weight: 600; color: var(--ink-danger); }
.login-footer { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; color: var(--ink-muted); gap: 8px; flex-wrap: wrap; }

.drawer-backdrop { display: none; position: fixed; inset: 0; background: var(--bg-overlay); z-index: 35; }
.drawer-backdrop.is-open { display: block; }

@media (max-width: 1120px) {
  .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 1023px) {
  .studio-sidebar { position: fixed; left: 0; top: 0; bottom: 0; transform: translateX(-100%); visibility: hidden; pointer-events: none; transition: transform 180ms ease-out, visibility 180ms ease-out; box-shadow: var(--shadow-menu); }
  .studio-sidebar.is-open { transform: translateX(0); visibility: visible; pointer-events: auto; }
  .drawer-close, .mobile-menu-btn { display: inline-flex; }
  .studio-header { padding: 0 16px; }
  .studio-main { padding: 20px 16px 40px; }
  .editor-grid { grid-template-columns: 1fr; }
  .editor-sidebar { position: static; }
  .readiness-body { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .filter-select { width: 100%; flex: 1 1 100%; }
  .form-row-2 { grid-template-columns: 1fr; }
  .responsive-table thead { display: none; }
  .responsive-table, .responsive-table tbody, .responsive-table tr, .responsive-table td { display: block; width: 100%; }
  .responsive-table tr { padding: 14px 0; border-bottom: 1px solid var(--border-subtle); }
  .responsive-table tr:last-child { border-bottom: 0; }
  .responsive-table td { padding: 4px 0; border-bottom: 0; text-align: left; }
  .responsive-table td::before { content: attr(data-label); display: inline-block; min-width: 96px; font-size: 12px; font-weight: 600; color: var(--ink-muted); margin-right: 8px; }
  .responsive-table td.cell-primary::before { display: none; }
  .row-actions { justify-content: flex-start; margin-top: 6px; flex-wrap: wrap; }
}
@media (max-width: 460px) {
  .summary-grid { gap: 12px; }
  .stat-card { padding: 14px 16px; }
  .env-badge { display: none; }
}
@media (max-width: 340px) {
  .summary-grid { grid-template-columns: 1fr; }
}
`;

export function statusPill(status, t) {
  const labels = {
    published: t.statusPublished,
    preview: t.statusPreview,
    draft: t.statusDraft,
  };
  const cls = status === 'published' ? 'status-published' : status === 'preview' ? 'status-preview' : 'status-draft';
  return `<span class="status-pill ${cls}"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(labels[status] ?? status)}</span>`;
}

export function withLang(requestUrl, nextLang) {
  if (!requestUrl) return nextLang === 'my' ? '?lang=my' : '?lang=en';
  const url = new URL(requestUrl);
  if (nextLang === 'my') url.searchParams.set('lang', 'my');
  else url.searchParams.delete('lang');
  const qs = url.searchParams.toString();
  return qs ? `${url.pathname}?${qs}` : url.pathname;
}

export function renderAdminShell({
  lang = 'en',
  requestUrl = '',
  pageTitle,
  breadcrumbs = [],
  activeNav = 'overview',
  email = '',
  role = '',
  environment = '',
  canLogout = true,
  banner = null,
  content = '',
}) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const navGroups = [
    {
      label: t.navWorkspace,
      items: [
        { id: 'overview', label: t.navOverview, icon: icons.overview, href: safeUrl('/admin', keepLang) },
        { id: 'queue', label: t.navReviewQueue, icon: icons.queue, unavailable: true },
      ],
    },
    {
      label: t.navContent,
      items: [
        { id: 'teachings', label: t.navTeachings, icon: icons.teachings, unavailable: true },
        { id: 'books', label: t.navBooks, icon: icons.books, href: safeUrl('/admin/books', keepLang) },
        { id: 'talks', label: t.navTalks, icon: icons.talks, href: safeUrl('/admin/talks', keepLang) },
        { id: 'media', label: t.navMedia, icon: icons.media, unavailable: true },
      ],
    },
    {
      label: t.navManagement,
      items: [
        { id: 'users', label: t.navUsers, icon: icons.users, unavailable: true },
        { id: 'audit', label: t.navAudit, icon: icons.audit, unavailable: true },
        { id: 'settings', label: t.navSettings, icon: icons.settings, unavailable: true },
      ],
    },
  ];
  const initial = (email.trim()[0] || 'A').toUpperCase();
  const breadcrumbHtml = breadcrumbs.map((crumb, index) => {
    const isLast = index === breadcrumbs.length - 1;
    const sep = index > 0 ? '<span aria-hidden="true">/</span>' : '';
    if (crumb.href && !isLast) return `${sep}<a href="${escapeHtml(crumb.href)}">${escapeHtml(crumb.label)}</a>`;
    return `${sep}<span ${isLast ? 'aria-current="page"' : ''}>${escapeHtml(crumb.label)}</span>`;
  }).join(' ');

  return `<!doctype html>
<html lang="${lang === 'my' ? 'my' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)} · ${escapeHtml(t.studioTitle)}</title>
  <link rel="icon" href="/favicon.png">
  <style>${adminStyles}</style>
  <script src="/admin-books.js" defer></script>
</head>
<body>
  <a href="#studio-main" class="skip-link">${escapeHtml(t.skipToContent)}</a>
  <div class="drawer-backdrop" data-drawer-backdrop></div>
  <div class="studio-shell">
    <aside class="studio-sidebar" id="studio-sidebar" aria-label="${escapeHtml(t.studioSubtitle)}">
      <div class="sidebar-head">
        <a class="studio-brand" href="${escapeHtml(safeUrl('/admin', keepLang))}">
          <img class="studio-emblem" src="/icon-192.png" alt="" width="34" height="34">
          <span class="brand-text">
            <span class="brand-title">${escapeHtml(t.studioTitle)}</span>
            <span class="brand-sub">${escapeHtml(t.studioSubtitle)}</span>
          </span>
        </a>
        <button type="button" class="drawer-close" data-drawer-close aria-label="${escapeHtml(t.closeNav)}">${icons.close}</button>
      </div>
      <nav class="sidebar-nav" aria-label="Studio">
        ${navGroups.map(group => `
          <div class="nav-group">
            <p class="nav-group-label">${escapeHtml(group.label)}</p>
            <ul class="nav-list">
              ${group.items.map(item => `
                <li>
                  ${item.unavailable
                    ? `<span class="nav-item is-unavailable" aria-disabled="true">${item.icon}<span class="nav-label">${escapeHtml(item.label)}</span><span class="nav-tag">${escapeHtml(t.roadmapTag)}</span></span>`
                    : `<a class="nav-item" href="${escapeHtml(item.href)}" ${activeNav === item.id ? 'aria-current="page"' : ''}>${item.icon}<span class="nav-label">${escapeHtml(item.label)}</span></a>`}
                </li>
              `).join('')}
            </ul>
          </div>
        `).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="account-summary">
          <span class="avatar-badge" aria-hidden="true">${escapeHtml(initial)}</span>
          <div class="account-meta">
            <div class="account-name" title="${escapeHtml(email)}">${escapeHtml(email)}</div>
            ${role ? `<div class="account-role">${escapeHtml(role)}</div>` : ''}
          </div>
        </div>
        ${canLogout ? `<form method="post" action="${escapeHtml(safeUrl('/admin/logout', keepLang))}">
          <button type="submit" class="icon-btn" title="${escapeHtml(t.signOut)}" aria-label="${escapeHtml(t.signOut)}">${icons.logout}</button>
        </form>` : ''}
      </div>
    </aside>
    <div class="studio-workspace">
      <header class="studio-header">
        <div class="header-left">
          <button type="button" class="mobile-menu-btn" data-drawer-open aria-controls="studio-sidebar" aria-expanded="false" aria-label="${escapeHtml(t.openNav)}">${icons.menu}</button>
          <nav class="breadcrumbs" aria-label="Breadcrumb">${breadcrumbHtml}</nav>
        </div>
        <div class="header-right">
          ${environment ? `<span class="env-badge">${escapeHtml(environment)}</span>` : ''}
          <div class="lang-switch" role="group" aria-label="Language">
            <a href="${escapeHtml(withLang(requestUrl, 'en'))}" data-lang-link="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
            <a href="${escapeHtml(withLang(requestUrl, 'my'))}" data-lang-link="my" ${lang === 'my' ? 'aria-current="true"' : ''}>MM</a>
          </div>
        </div>
      </header>
      <main id="studio-main" class="studio-main" tabindex="-1">
        ${banner ? `<div class="banner banner-${escapeHtml(banner.tone)}" role="${banner.tone === 'error' ? 'alert' : 'status'}">${escapeHtml(banner.message)}</div>` : ''}
        ${content}
      </main>
    </div>
  </div>
</body>
</html>`;
}

export function renderLoginScreen({
  lang = 'en',
  requestUrl = '',
  alert = null,
  fieldError = '',
  showGoogle = false,
  showLocalForm = false,
  environment = '',
  note = '',
}) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const alertRole = alert?.tone === 'error' || alert?.tone === 'warning' ? 'alert' : 'status';
  return `<!doctype html>
<html lang="${lang === 'my' ? 'my' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(t.loginHeading)} · ${escapeHtml(t.loginTitle)}</title>
  <link rel="icon" href="/favicon.png">
  <style>${adminStyles}</style>
  <script src="/admin-books.js" defer></script>
</head>
<body>
  <main class="login-page">
    <section class="login-card" aria-labelledby="login-heading">
      <div class="login-brand">
        <img class="studio-emblem" src="/icon-192.png" alt="" width="38" height="38">
        <span class="brand-text">
          <span class="brand-title">${escapeHtml(t.studioTitle)}</span>
          <span class="brand-sub">${escapeHtml(t.studioSubtitle)}</span>
        </span>
      </div>
      <h1 id="login-heading" class="login-heading">${escapeHtml(t.loginHeading)}</h1>
      <p class="login-copy">${escapeHtml(note || t.loginBody)}</p>
      ${alert ? `<div class="banner banner-${escapeHtml(alert.tone)}" role="${alertRole}" aria-live="polite">${escapeHtml(alert.message)}</div>` : ''}
      ${showLocalForm ? `<form method="post" action="/admin/login" class="form-stack" data-login-form novalidate>
        ${lang === 'my' ? '<input type="hidden" name="lang" value="my">' : ''}
        <div class="field">
          <label class="field-label" for="admin-password">${escapeHtml(t.passwordLabel)}</label>
          <div class="password-wrap">
            <input
              class="input password-input"
              id="admin-password"
              name="password"
              type="password"
              autocomplete="current-password"
              required
              aria-required="true"
              ${fieldError ? 'aria-invalid="true"' : ''}
              aria-describedby="admin-password-error"
              placeholder="${escapeHtml(t.passwordPlaceholder)}"
            >
            <button
              type="button"
              class="password-toggle"
              data-password-toggle
              data-show-label="${escapeHtml(t.showPassword)}"
              data-hide-label="${escapeHtml(t.hidePassword)}"
              data-show-aria="${escapeHtml(t.showPasswordLabel)}"
              data-hide-aria="${escapeHtml(t.hidePasswordLabel)}"
              aria-controls="admin-password"
              aria-pressed="false"
              aria-label="${escapeHtml(t.showPasswordLabel)}"
            >${escapeHtml(t.showPassword)}</button>
          </div>
          <p
            id="admin-password-error"
            class="field-error"
            role="alert"
            data-password-error
            data-empty-message="${escapeHtml(t.passwordRequired)}"
            ${fieldError ? '' : 'hidden'}
          >${escapeHtml(fieldError)}</p>
        </div>
        <button
          type="submit"
          class="btn btn-primary"
          style="width:100%"
          data-login-submit
          data-loading-text="${escapeHtml(t.signingInLocal)}"
        >${escapeHtml(t.signInButton)}</button>
      </form>` : ''}
      ${showGoogle ? `<a class="btn btn-primary" style="width:100%" href="/api/v1/auth/google?admin=1" data-login-btn data-loading-text="${escapeHtml(t.signingIn)}">${escapeHtml(t.signInGoogle)}</a>` : ''}
      <div class="login-footer">
        <span>${escapeHtml(environment || 'Dhamma Vijaya')}</span>
        <div class="lang-switch" role="group" aria-label="Language">
          <a href="${escapeHtml(withLang(requestUrl, 'en'))}" data-lang-link="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
          <a href="${escapeHtml(withLang(requestUrl, 'my'))}" data-lang-link="my" ${lang === 'my' ? 'aria-current="true"' : ''}>MM</a>
        </div>
      </div>
    </section>
  </main>
</body>
</html>`;
}
