const library = document.querySelector('.library-section');
const libraryControls = library?.querySelector('[data-library-controls]');
const librarySearch = libraryControls?.querySelector('#library-search');
const libraryField = libraryControls?.querySelector('#library-field');
const libraryReset = libraryControls?.querySelector('[data-library-reset]');
const libraryStatus = library?.querySelector('[data-library-status]');
const libraryEmpty = library?.querySelector('[data-library-empty]');

if (libraryControls && librarySearch && libraryField && libraryReset && libraryStatus && libraryEmpty) {
  const normalizeSearch = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const cards = [...library.querySelectorAll('.library-grid > li[data-field]')].map((card) => ({
    card,
    field: card.dataset.field,
    text: normalizeSearch(`${card.textContent} ${card.dataset.keywords ?? ''}`),
  }));

  const filterLibrary = () => {
    const terms = normalizeSearch(librarySearch.value).split(/\s+/).filter(Boolean);
    const field = libraryField.value;
    let shown = 0;

    for (const project of cards) {
      const matchesField = field === 'all' || project.field === field;
      const matchesSearch = terms.every((term) => project.text.includes(term));
      project.card.hidden = !matchesField || !matchesSearch;
      if (!project.card.hidden) shown += 1;
    }

    libraryStatus.textContent = `Showing ${shown} of ${cards.length} projects.`;
    libraryEmpty.hidden = shown > 0;
  };

  librarySearch.addEventListener('input', filterLibrary);
  libraryField.addEventListener('change', filterLibrary);
  libraryControls.addEventListener('submit', (event) => event.preventDefault());
  libraryReset.addEventListener('click', () => {
    libraryControls.reset();
    filterLibrary();
    librarySearch.focus();
  });

  filterLibrary();
  libraryControls.hidden = false;
}
