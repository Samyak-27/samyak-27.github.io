const menuToggle = document.querySelector('.menu-toggle');
const siteNavigation = document.querySelector('#site-navigation');

if (menuToggle && siteNavigation) {
  const mobileLayout = window.matchMedia('(max-width: 660px)');
  const closeMenu = (returnFocus = false) => {
    menuToggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) menuToggle.focus();
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
  });

  siteNavigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });

  mobileLayout.addEventListener('change', () => closeMenu());
  document.documentElement.classList.add('menu-ready');
}

const projectFilters = document.querySelector('.filters');

if (projectFilters) {
  const filterButtons = [...projectFilters.querySelectorAll('[data-filter]')];
  const projects = [...document.querySelectorAll('.project[data-category]')];
  const filterStatus = document.querySelector('[data-filter-status]');

  projectFilters.addEventListener('click', (event) => {
    const activeButton = event.target.closest('[data-filter]');
    if (!activeButton) return;

    const filter = activeButton.dataset.filter;
    let shown = 0;

    for (const project of projects) {
      project.hidden = filter !== 'all' && !project.dataset.category.split(' ').includes(filter);
      if (!project.hidden) shown += 1;
    }

    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button === activeButton));
    }

    filterStatus.textContent = `Showing ${shown} of ${projects.length} projects.`;
  });

  projectFilters.hidden = false;
}

const workshopGallery = document.querySelector('[data-workshop-gallery]');

if (workshopGallery) {
  const controls = workshopGallery.querySelector('[data-workshop-controls]');
  const buttons = [...controls.querySelectorAll('[data-workshop-target]')];
  const views = [...workshopGallery.querySelectorAll('[data-workshop-view]')];
  const status = controls.querySelector('[data-workshop-status]');

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-workshop-target]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;

    for (const view of views) view.hidden = view.dataset.workshopView !== button.dataset.workshopTarget;
    for (const candidate of buttons) candidate.setAttribute('aria-pressed', String(candidate === button));
    status.textContent = `${button.textContent.trim()} selected.`;
  });

  controls.hidden = false;
}
