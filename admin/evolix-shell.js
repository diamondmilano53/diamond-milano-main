/* Diamond Milano admin shell. Existing controllers retain ownership of records and writes. */
(function () {
  'use strict';
  const groups = [
    ['overview', 'Overview', 'نظرة عامة', ['dashboard']],
    ['sales', 'Sales', 'المبيعات', ['orders', 'returns', 'customers']],
    ['catalogue', 'Catalogue', 'الكتالوج', ['products', 'inventory', 'listing-count', 'categories', 'brands', 'images']],
    ['storefront', 'Storefront & marketing', 'المتجر والتسويق', ['storefront-editor', 'growth', 'discounts', 'content', 'banners', 'online-store', 'markets', 'translations']],
    ['insights', 'Insights', 'التقارير', ['analytics', 'page-visits']],
    ['administration', 'Administration', 'الإدارة', ['settings', 'integrations', 'staff', 'audit', 'backup']]
  ];
  const labels = {
    dashboard: ['Home', 'الرئيسية'], workspace: ['Home', 'الرئيسية'], orders: ['Orders', 'الطلبات'], returns: ['Returns', 'المرتجعات'], customers: ['Customers', 'العملاء'],
    products: ['Products', 'المنتجات'], inventory: ['Inventory', 'المخزون'], 'listing-count': ['Listing health', 'اكتمال القوائم'],
    categories: ['Categories', 'الفئات'], brands: ['Brands', 'العلامات التجارية'], images: ['Image library', 'مكتبة الصور'],
    growth: ['Growth', 'التسويق'], discounts: ['Discounts', 'الخصومات'], content: ['Content', 'المحتوى'], banners: ['Banners', 'اللافتات'],
    'storefront-editor':['Storefront editor','محرر واجهة المتجر'], 'online-store': ['Online store', 'المتجر الإلكتروني'], markets: ['Markets', 'الأسواق'], translations: ['Translations', 'الترجمات'],
    analytics: ['Analytics', 'التحليلات'], 'page-visits': ['Page visits', 'زيارات الصفحات'], settings: ['Settings', 'الإعدادات'],
    integrations: ['Integrations', 'التكاملات'], staff: ['Users & staff', 'المستخدمون والموظفون'], audit: ['Activity log', 'سجل النشاط'],
    backup: ['Backups', 'النسخ الاحتياطية'], account: ['My account', 'حسابي']
  };
  const descriptions = {
    dashboard: ['Your store at a glance. Review the work that needs your attention.', 'متجرك في لمحة. راجع المهام التي تحتاج إلى اهتمامك.'],
    orders: ['Review customer requests, confirmation and delivery in one place.', 'راجع طلبات العملاء والتأكيد والتسليم في مكان واحد.'],
    products: ['Manage watch models and their exact colour finishes.', 'أدر موديلات الساعات وألوانها المحددة.'],
    inventory: ['Review recorded quantities by exact SKU. Unknown quantities remain separate.', 'راجع الكميات المسجلة لكل رمز منتج. تبقى الكميات غير المعروفة منفصلة.'],
    'listing-count': ['Find missing product information and listing exceptions.', 'راجع معلومات المنتجات الناقصة والملاحظات على القوائم.'],
    images: ['Find the correct product photographs and review their usage.', 'ابحث عن صور المنتجات الصحيحة وراجع مواضع استخدامها.'],
    analytics: ['Review recorded order activity and the coverage behind each report.', 'راجع نشاط الطلبات المسجل ونطاق البيانات في كل تقرير.'],
    'page-visits': ['Understand recorded store visits with your existing privacy settings.', 'راجع زيارات المتجر المسجلة وفق إعدادات الخصوصية الحالية.'],
    settings: ['Manage the store details used throughout Diamond Milano.', 'أدر بيانات المتجر المستخدمة في دايموند ميلانو.'],
    staff: ['Manage staff access using the existing account permissions.', 'أدر وصول الموظفين باستخدام صلاحيات الحساب الحالية.']
  };
  const paths = {
    menu: 'M4 6h16M4 12h16M4 18h16', close: 'M6 6l12 12M18 6 6 18', chevron: 'm9 5 7 7-7 7',
    search: 'm16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
    sun: 'M12 3V1m0 22v-2M3 12H1m22 0h-2M4.2 4.2 2.8 2.8m18.4 18.4-1.4-1.4M4.2 19.8l-1.4 1.4M21.2 2.8l-1.4 1.4M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    moon: 'M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15Z', refresh: 'M20 8a8 8 0 1 0 0 8M20 3v5h-5',
    user: 'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0Zm-4 15v-3a8 8 0 0 1 16 0v3',
    external: 'M14 3h7v7m0-7L10 14M10 3H3v18h18v-7', info: 'M12 11v6m0-10v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    box: 'm3 6 9-4 9 4v12l-9 4-9-4V6Zm0 0 9 4 9-4m-9 4v12', check: 'm5 12 4 4L19 6'
  };
  let initialized = false, locale = 'en', currentView = 'dashboard', currentAccount = null;
  let loadingTimer, lastFocus = null, observer, bodyObserver, dialogCounter = 0;
  const closedGroups = new Set();
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (_) { /* Preference is optional. */ } }
  };
  const $ = id => document.getElementById(id);
  const text = (en, ar) => locale === 'ar' ? ar : en;
  function make(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[name] || paths.info); svg.append(path); return svg;
  }
  function button(className, label, handler, glyph) {
    const control = make('button', className); control.type = 'button';
    if (glyph) control.append(icon(glyph));
    if (label) control.append(make('span', '', label));
    if (handler) control.addEventListener('click', handler);
    return control;
  }
  function context(value) {
    const previousView = currentView;
    if (typeof value === 'string') currentView = value;
    else if (value) {
      if (value.view || value.tab) currentView = value.view || value.tab;
      if (value.account) currentAccount = value.account;
    }
    if (typeof state !== 'undefined' && state.account) currentAccount = state.account;
    if (typeof tab !== 'undefined') currentView = tab;
    if (previousView !== currentView) {
      const group = groups.find(entry => entry[3].includes(currentView) || (currentView === 'workspace' && entry[0] === 'overview'));
      if (group) closedGroups.delete(group[0]);
    }
  }
  function pageLabel(view) { return (labels[view] || [view, view])[locale === 'ar' ? 1 : 0]; }
  function canView(view) {
    if (typeof window.DMAdminCanView === 'function') return window.DMAdminCanView(view, currentAccount);
    if (!currentAccount?.tabs) return false;
    if (view === 'workspace') return true;
    if (view === 'inventory') return currentAccount.tabs.includes('inventory') || currentAccount.tabs.includes('listing-count');
    return currentAccount.tabs.includes(view);
  }
  function navigate(view) {
    if (!canView(view)) return;
    if (typeof changeControlTab === 'function') changeControlTab(view);
  }
  function buildNavigation() {
    const nav = $('control-navigation'); if (!nav) return;
    const links = new Map([...document.querySelectorAll('[data-tab]')].map(link => [link.dataset.tab, link]));
    const home = make('a'); home.href = '?view=workspace'; home.dataset.tab = 'workspace';
    const homeIcon = make('span'); homeIcon.append(icon('box')); home.append(homeIcon, make('span', 'nav-label', 'Home'));
    home.addEventListener('click', event => { event.preventDefault(); navigate('workspace'); });
    links.set('workspace', home);
    if (!links.has('inventory')) {
      const link = make('a'); link.href = '?view=inventory'; link.dataset.tab = 'inventory';
      const glyph = make('span'); glyph.append(icon('box')); link.append(glyph, make('span', 'nav-label', 'Inventory'));
      // New destinations use their existing controller, including its permission and dirty-state checks.
      link.addEventListener('click', event => { event.preventDefault(); navigate('inventory'); });
      links.set('inventory', link);
    }
    for (const [key, en, ar, views] of groups) {
      const section = make('section', 'dmux-nav-group'); section.dataset.group = key;
      const toggle = button('dmux-group-toggle', text(en, ar));
      toggle.dataset.labelEn = en; toggle.dataset.labelAr = ar;
      const chevron = icon('chevron'); chevron.classList.add('dmux-group-chevron'); toggle.append(chevron);
      const list = make('div', 'dmux-nav-items'); list.id = 'dmux-nav-' + key;
      toggle.setAttribute('aria-controls', list.id);
      toggle.addEventListener('click', () => {
        closedGroups.has(key) ? closedGroups.delete(key) : closedGroups.add(key);
        storage.set('dm.admin.groups', JSON.stringify([...closedGroups])); syncGroups();
      });
      for (const view of key === 'overview' ? ['dashboard', 'workspace'] : views) {
        const link = links.get(view); if (!link) continue;
        // Settings/staff links also come from the legacy footer. Navigation
        // owns their presentation; do not retain standalone button styling.
        link.classList.remove('button', 'secondary');
        link.classList.add('dmux-nav-link'); link.title = pageLabel(view);
        if (!link.querySelector('svg')) { const glyph = make('span'); glyph.append(icon('info')); link.prepend(glyph); }
        if (!link.querySelector('.nav-label')) { link.replaceChildren(make('span', 'nav-label', pageLabel(view))); const glyph = make('span'); glyph.append(icon('info')); link.prepend(glyph); }
        list.append(link);
      }
      section.append(toggle, list); nav.append(section);
    }
  }
  function syncGroups() {
    const collapsed = document.body.classList.contains('sidebar-collapsed') && !matchMedia('(max-width:900px)').matches;
    for (const group of document.querySelectorAll('.dmux-nav-group')) {
      const links = [...group.querySelectorAll('[data-tab]')];
      group.hidden = !links.some(link => !link.hidden);
      const expanded = collapsed || !closedGroups.has(group.dataset.group);
      group.classList.toggle('dmux-group-collapsed', !expanded);
      group.querySelector('.dmux-group-toggle').setAttribute('aria-expanded', String(expanded));
      group.querySelector('.dmux-nav-items').hidden = !expanded;
    }
  }
  function sync(value) {
    if (!initialized) return; context(value);
    const permitted = currentAccount?.tabs;
    for (const link of document.querySelectorAll('[data-tab]')) {
      if (permitted) link.hidden = !canView(link.dataset.tab) || (link.dataset.tab === 'workspace' && permitted.includes('dashboard'));
      const title = pageLabel(link.dataset.tab); link.title = title;
      const label = link.querySelector('.nav-label'); if (label) label.textContent = title;
      else if (link.dataset.tab === 'account') link.textContent = title;
      link.setAttribute('aria-current', link.dataset.tab === currentView ? 'page' : 'false');
    }
    for (const toggle of document.querySelectorAll('.dmux-group-toggle')) toggle.firstElementChild.textContent = text(toggle.dataset.labelEn, toggle.dataset.labelAr);
    const group = groups.find(entry => entry[3].includes(currentView) || (currentView === 'workspace' && entry[0] === 'overview'));
    $('dmux-breadcrumb').textContent = text('Store management', 'إدارة المتجر') + (group ? ' / ' + text(group[1], group[2]) : '');
    $('page-title').textContent = pageLabel(currentView);
    const description = descriptions[currentView];
    $('dmux-page-summary').textContent = description ? text(...description) : '';
    $('dmux-page-summary').hidden = !description;
    $('dmux-account-name').textContent = currentAccount?.name || text('My account', 'حسابي');
    $('dmux-account-role').textContent = currentAccount?.roleLabel || text('Store management', 'إدارة المتجر');
    $('dmux-account-link').hidden = !!permitted && !permitted.includes('account');
    $('dmux-account-link').textContent = pageLabel('account');
    $('dmux-header-search').setAttribute('aria-label', text('Search permitted workspaces and products', 'البحث في الأقسام والمنتجات المسموح بها'));
    $('dmux-header-search').querySelector('span').textContent = text('Search', 'بحث');
    const sidebarSearch = $('admin-search').querySelector('.nav-label'); if (sidebarSearch) sidebarSearch.textContent = text('Search', 'بحث');
    $('dmux-language').textContent = locale === 'ar' ? 'English' : 'العربية';
    $('dmux-language').setAttribute('aria-label', text('Use Arabic workspace', 'استخدام لوحة التحكم باللغة الإنجليزية'));
    $('dmux-sidebar-close').setAttribute('aria-label', text('Close navigation', 'إغلاق التنقل'));
    $('toggle-nav').setAttribute('aria-label', text('Toggle navigation', 'فتح أو إغلاق التنقل'));
    const dark = document.documentElement.dataset.adminTheme === 'dark';
    $('toggle-theme').replaceChildren(icon(dark ? 'sun' : 'moon'));
    $('toggle-theme').setAttribute('aria-label', dark ? text('Use light theme', 'استخدام المظهر الفاتح') : text('Use dark theme', 'استخدام المظهر الداكن'));
    $('notifications').setAttribute('aria-label', text('Order notifications', 'إشعارات الطلبات'));
    $('dmux-menu-logout').textContent = text('Sign out', 'تسجيل الخروج');
    const logoutLabel = $('logout')?.querySelector('.nav-label'); if (logoutLabel) logoutLabel.textContent = text('Sign out', 'تسجيل الخروج');
    document.documentElement.lang = locale; document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    syncGroups();
  }
  function beforeRender(value) {
    if (!initialized) return; context(value); sync(); clearTimeout(loadingTimer);
    $('dmux-loading').hidden = true;
    loadingTimer = setTimeout(() => {
      $('dmux-loading').textContent = text('Loading workspace…', 'جارٍ تحميل القسم…'); $('dmux-loading').hidden = false;
    }, 180);
  }
  function afterRender(value) {
    if (!initialized) return; clearTimeout(loadingTimer); $('dmux-loading').hidden = true; sync(value);
    for (const heading of document.querySelectorAll('#panel table th')) if (!heading.hasAttribute('scope')) heading.scope = 'col';
    for (const field of document.querySelectorAll('#panel input,#panel textarea')) {
      const name = field.getAttribute('aria-label') || field.closest('label')?.textContent || '';
      if (/العربية|Arabic/.test(name)) { field.dir = 'rtl'; field.lang = 'ar'; }
    }
  }
  function setBusy(element, busy, label) {
    if (!element) return; element.setAttribute('aria-busy', String(!!busy));
    if (element.matches('button')) { element.disabled = !!busy; if (busy && label) { element.dataset.dmuxIdle = element.textContent; element.textContent = label; } else if (!busy && element.dataset.dmuxIdle) { element.textContent = element.dataset.dmuxIdle; delete element.dataset.dmuxIdle; } }
  }
  function stateView({type = 'empty', title, description, onRetry} = {}) {
    const box = make('section', 'dmux-state dmux-state-' + type);
    box.setAttribute('role', type === 'error' ? 'alert' : 'status'); box.append(icon(type === 'success' ? 'check' : 'info'));
    box.append(make('h2', '', title || text('No records to show', 'لا توجد سجلات لعرضها')));
    if (description) box.append(make('p', 'muted', description));
    if (onRetry) box.append(button('button secondary', text('Try again', 'حاول مرة أخرى'), onRetry, 'refresh'));
    return box;
  }
  function enhanceDialog(dialog, returnFocus) {
    if (dialog.dataset.dmuxDialog) return;
    dialog.dataset.dmuxDialog = 'true';
    const heading = dialog.querySelector('h2,h1');
    if (heading && !dialog.hasAttribute('aria-labelledby')) { if (!heading.id) heading.id = 'dmux-dialog-title-' + (++dialogCounter); dialog.setAttribute('aria-labelledby', heading.id); }
    const opener = returnFocus || lastFocus;
    dialog.addEventListener('close', () => { if (opener?.isConnected && !opener.closest('[inert]')) opener.focus({preventScroll: true}); }, {once: true});
  }
  function drawer({title, description, content, returnFocus, className = ''} = {}) {
    const dialog = make('dialog', 'control-dialog dmux-drawer ' + className), head = make('div', 'dmux-drawer-head');
    const heading = make('h2', '', title || text('Details', 'التفاصيل'));
    const closeControl = button('admin-icon', '', () => dialog.close(), 'close'); closeControl.setAttribute('aria-label', text('Close details', 'إغلاق التفاصيل'));
    head.append(heading, closeControl); dialog.append(head);
    if (description) dialog.append(make('p', 'muted', description));
    const body = make('div', 'dmux-drawer-body');
    for (const item of Array.isArray(content) ? content : [content]) if (item instanceof Node) body.append(item);
    dialog.append(body); enhanceDialog(dialog, returnFocus || document.activeElement);
    dialog.addEventListener('close', () => dialog.remove(), {once: true}); document.body.append(dialog); dialog.showModal();
    return {dialog, body, close: () => dialog.close()};
  }
  function confirmAction({title, description, content, confirmLabel, onConfirm, destructive = false, returnFocus} = {}) {
    return new Promise(resolve => {
      const actions = make('div', 'dmux-dialog-actions');
      const result = drawer({title: title || text('Confirm action', 'تأكيد الإجراء'), description, content: actions, returnFocus, className: 'dmux-confirm'});
      if(content instanceof Node)result.body.prepend(content);
      let confirmed = false;
      const cancel = button('button secondary', text('Cancel', 'إلغاء'), () => result.close());
      const submit = button('button' + (destructive ? ' danger' : ''), confirmLabel || text('Confirm', 'تأكيد'), async () => {
        setBusy(submit, true, text('Saving…', 'جارٍ الحفظ…')); cancel.disabled = true;
        try { if (onConfirm) await onConfirm(); confirmed = true; result.close(); }
        catch (error) {
          let message = result.body.querySelector('[role=alert]');
          if (!message) { message = make('p', 'dmux-inline-error'); message.setAttribute('role', 'alert'); result.body.prepend(message); }
          message.textContent = error?.message || text('This action could not be completed. Please try again.', 'تعذّر إكمال الإجراء. يرجى المحاولة مرة أخرى.');
        } finally { setBusy(submit, false); cancel.disabled = false; }
      });
      actions.append(cancel, submit); cancel.focus(); result.dialog.addEventListener('close', () => resolve(confirmed), {once: true});
    });
  }
  function init(options = {}) {
    if (initialized || !$('workspace') || !$('control-navigation')) return;
    initialized = true; document.body.classList.add('dmux-shell');
    locale = storage.get('dm.admin.locale') === 'ar' ? 'ar' : (options.locale === 'ar' ? 'ar' : 'en');
    try { const saved = JSON.parse(storage.get('dm.admin.groups') || '[]'); if (Array.isArray(saved)) saved.forEach(key => { if (groups.some(group => group[0] === key)) closedGroups.add(key); }); } catch (_) { /* Ignore invalid preferences. */ }
    context(options); buildNavigation();
    const sidebar = document.querySelector('.admin-sidebar'); sidebar.id = 'dmux-sidebar';
    $('toggle-nav').setAttribute('aria-controls', sidebar.id); $('toggle-nav').replaceChildren(icon('menu'));
    const closeControl = button('admin-icon dmux-sidebar-close', '', () => { if (typeof closeControlNavigation === 'function') closeControlNavigation(); }, 'close');
    closeControl.id = 'dmux-sidebar-close'; sidebar.prepend(closeControl);
    document.querySelector('.admin-brand-context').textContent = 'STORE MANAGEMENT';
    const topbar = document.querySelector('.admin-topbar'), title = $('page-title'), titleBlock = make('div', 'dmux-heading');
    const breadcrumb = make('p', 'dmux-breadcrumb'); breadcrumb.id = 'dmux-breadcrumb';
    title.before(titleBlock); titleBlock.append(breadcrumb, title);
    const summary = make('p', 'dmux-page-summary'); summary.id = 'dmux-page-summary'; topbar.after(summary);
    const loading = make('div', 'dmux-loading'); loading.id = 'dmux-loading'; loading.hidden = true; loading.setAttribute('role', 'status'); $('panel').before(loading);
    const right = document.querySelector('.topbar-right');
    const search = button('dmux-header-search', 'Search', () => $('admin-search').click(), 'search'); search.id = 'dmux-header-search'; search.append(make('kbd', '', /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'));
    right.prepend(search);
    const menu = make('details', 'dmux-account-menu'), menuToggle = make('summary', 'dmux-account-toggle');
    menuToggle.append(icon('user'), make('span', 'dmux-account-trigger-label', text('Account & tools', 'الحساب والأدوات')));
    const menuBody = make('div', 'dmux-account-popover');
    const identity = make('div', 'dmux-account-identity'), name = make('strong'), role = make('small'); name.id = 'dmux-account-name'; role.id = 'dmux-account-role'; identity.append(name, role);
    const account = button('dmux-menu-item', pageLabel('account'), () => { menu.open = false; navigate('account'); }); account.id = 'dmux-account-link';
    const language = button('dmux-menu-item', 'العربية', () => { locale = locale === 'ar' ? 'en' : 'ar'; storage.set('dm.admin.locale', locale); menu.open = false; sync(); document.dispatchEvent(new CustomEvent('dm:admin-locale',{detail:{locale}})); }); language.id = 'dmux-language';
    const logout = button('dmux-menu-item dmux-menu-signout', 'Sign out', () => { menu.open = false; $('logout').click(); }); logout.id = 'dmux-menu-logout';
    menuBody.append(identity, account, $('admin-refresh'), $('order-sound'), document.querySelector('.store-link'), language, logout); menu.append(menuToggle, menuBody); right.append(menu);
    // Keep original handlers and controls. The compact menu is only their responsive presentation.
    menu.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); menu.open = false; menuToggle.focus(); } });
    document.addEventListener('click', event => { if (!menu.contains(event.target)) menu.open = false; });
    document.addEventListener('focusin', event => { if (!event.target.closest('dialog')) lastFocus = event.target; });
    document.addEventListener('click', event => { if (event.target.closest('[data-tab]')) menu.open = false; });
    observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.target === $('panel') && record.attributeName === 'aria-busy') record.target.getAttribute('aria-busy') === 'true' ? beforeRender() : afterRender();
        if (record.target === document.documentElement) sync();
      }
    });
    observer.observe($('panel'), {attributes: true, attributeFilter: ['aria-busy']});
    observer.observe(document.documentElement, {attributes: true, attributeFilter: ['data-admin-theme']});
    bodyObserver = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') syncGroups();
        for (const added of record.addedNodes) if (added.nodeType === 1) { if (added.matches('dialog')) enhanceDialog(added); for (const dialog of added.querySelectorAll('dialog')) enhanceDialog(dialog); }
      }
    });
    bodyObserver.observe(document.body, {attributes: true, attributeFilter: ['class'], childList: true});
    window.addEventListener('resize', syncGroups); sync(options);
  }
  window.DMAdminUX = {init, sync, beforeRender, afterRender, drawer, confirm: confirmAction, stateView, setBusy, icon, text};
})();
