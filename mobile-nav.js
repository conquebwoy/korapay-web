(() => {
  const sidebar = document.querySelector('.sidebar, .admin-sidebar');
  const toggle = document.querySelector('.mobile-menu-toggle');
  const closeButton = document.querySelector('.mobile-menu-close');
  const overlay = document.querySelector('[data-nav-overlay]');
  if (!sidebar || !toggle || !closeButton || !overlay) return;
  const mobile = window.matchMedia('(max-width: 850px)');

  function setOpen(open) {
    const shouldOpen = Boolean(open && mobile.matches);
    sidebar.classList.toggle('is-open', shouldOpen);
    overlay.hidden = !shouldOpen;
    toggle.setAttribute('aria-expanded', String(shouldOpen));
    document.body.classList.toggle('nav-drawer-open', shouldOpen);
  }
  toggle.addEventListener('click', () => setOpen(!sidebar.classList.contains('is-open')));
  closeButton.addEventListener('click', () => setOpen(false));
  overlay.addEventListener('click', () => setOpen(false));
  sidebar.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
  const handleViewport = () => { if (!mobile.matches) setOpen(false); };
  if (mobile.addEventListener) mobile.addEventListener('change', handleViewport);
  else mobile.addListener(handleViewport);
  setOpen(false);
})();
