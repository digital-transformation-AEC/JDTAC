(function () {
  // Current issue filter
  const search = document.getElementById('paperSearch');
  const typeFilter = document.getElementById('typeFilter');
  const list = document.getElementById('paperList');
  const count = document.getElementById('paperCount');

  function applyFilter() {
    if (!list) return;
    const q = (search ? search.value : '').trim().toLowerCase();
    const type = typeFilter ? typeFilter.value : 'all';
    const items = Array.from(list.querySelectorAll('.paper-item'));
    let visible = 0;

    items.forEach((item) => {
      const hay = item.getAttribute('data-search') || item.textContent.toLowerCase();
      const itemType = item.getAttribute('data-type') || 'research';
      const matchQ = !q || hay.indexOf(q) !== -1;
      const matchType = type === 'all' || itemType === type;
      const show = matchQ && matchType;
      item.style.display = show ? '' : 'none';
      if (show) visible += 1;
    });

    if (count) {
      count.textContent = visible + (visible === 1 ? ' article' : ' articles');
    }
  }

  // Prefill search from query param (e.g., ?q=digital+twin)
  const params = new URLSearchParams(window.location.search);
  const qParam = params.get('q');
  if (search && qParam) search.value = qParam;

  if (search) search.addEventListener('input', applyFilter);
  if (typeFilter) typeFilter.addEventListener('change', applyFilter);
  if (list) applyFilter();

  // Active nav based on body data-page
  const page = document.body.getAttribute('data-page');
  if (page) {
    document.querySelectorAll('.nav-links a[data-nav]').forEach((a) => {
      if (a.getAttribute('data-nav') === page) a.classList.add('active');
    });
  }
})();
