(() => {
  document.documentElement.classList.add('has-js');
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  const desktopNav = matchMedia('(min-width: 48em)');
  const measureHeader = () => document.documentElement.style.setProperty('--header-height', `${header.getBoundingClientRect().height}px`);
  function closeMenu(returnFocus = false) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '開啟導覽選單');
    nav.classList.remove('is-open');
    if (returnFocus) toggle.focus();
    measureHeader();
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '關閉導覽選單' : '開啟導覽選單');
    nav.classList.toggle('is-open', open);
    measureHeader();
  });
  header.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(true); });
  nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  desktopNav.addEventListener('change', () => closeMenu());
  new ResizeObserver(measureHeader).observe(header);
  measureHeader();

  document.querySelectorAll('.post-body table').forEach(table => {
    const region = document.createElement('div');
    region.className = 'table-scroll';
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', '資料表，可橫向捲動');
    table.before(region); region.append(table);
  });
})();
