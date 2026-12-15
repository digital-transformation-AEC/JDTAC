(function () {
  // Simple front-end gate (UX only). Real access control is the GitHub token permission.
  const PASS = 'jdtac-admin-2026';

  const gateCard = document.getElementById('gateCard');
  const adminCard = document.getElementById('adminCard');
  const passInput = document.getElementById('adminPass');
  const loginBtn = document.getElementById('loginBtn');
  const gateMsg = document.getElementById('gateMsg');

  const repoOwner = document.getElementById('repoOwner');
  const repoName = document.getElementById('repoName');
  const repoBranch = document.getElementById('repoBranch');
  const ghToken = document.getElementById('ghToken');
  const searchInput = document.getElementById('paperSearchAdmin');
  const listEl = document.getElementById('paperPickList');
  const selectedLabel = document.getElementById('selectedLabel');
  const targetPath = document.getElementById('targetPath');
  const fileStatus = document.getElementById('fileStatus');
  const pdfFile = document.getElementById('pdfFile');
  const uploadBtn = document.getElementById('uploadBtn');
  const checkBtn = document.getElementById('checkBtn');
  const openFileBtn = document.getElementById('openFileBtn');
  const uploadMsg = document.getElementById('uploadMsg');

  let papers = [];
  let selected = null;

  function showMsg(el, text, kind) {
    el.className = 'admin-msg ' + (kind || 'info');
    el.textContent = text;
    el.style.display = 'block';
  }
  function hideMsg(el) { el.style.display = 'none'; el.textContent = ''; }

  function selectedId() {
    if (!selected) return null;
    return selected.id || (selected.year + '_' + String(selected.number).padStart(2, '0'));
  }

  function paperPath() {
    const id = selectedId();
    return id ? ('papers/' + id + '.pdf') : null;
  }

  function setStatus(text, kind) {
    fileStatus.textContent = text;
    fileStatus.className = 'status-pill ' + (kind || 'missing');
  }

  function renderList(filter) {
    const q = (filter || '').trim().toLowerCase();
    listEl.innerHTML = '';
    const filtered = papers.filter(p => {
      if (!q) return true;
      const hay = (p.id + ' ' + p.year + ' ' + p.number + ' ' + p.title + ' ' + (p.authors || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 400);

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'paper-pick';
      empty.textContent = 'No articles found.';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(p => {
      const id = p.id || (p.year + '_' + String(p.number).padStart(2, '0'));
      const div = document.createElement('div');
      div.className = 'paper-pick' + (selected && selectedId() === id ? ' selected' : '');
      div.innerHTML = '<span class="pp-id">' + escapeHtml(id) + '</span>' +
        '<span class="pp-title">' + escapeHtml(p.title) + '</span>' +
        '<span class="pp-meta">' + escapeHtml(String(p.year)) + ' &middot; #' + escapeHtml(String(p.number)) + (p.authors ? ' &middot; ' + escapeHtml(p.authors) : '') + '</span>';
      div.addEventListener('click', function () {
        selected = p;
        selectedLabel.textContent = id + ' — ' + p.title;
        targetPath.textContent = 'papers/' + id + '.pdf';
        setStatus('Not checked', 'missing');
        openFileBtn.style.display = 'none';
        hideMsg(uploadMsg);
        renderList(searchInput.value);
        checkCurrentFile();
      });
      listEl.appendChild(div);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function loadPapers() {
    const res = await fetch('assets/js/papers-index.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Could not load papers index (' + res.status + ')');
    papers = await res.json();
    // sort newest first
    papers.sort((a, b) => (b.year - a.year) || (b.number - a.number));
    renderList('');
  }

  function unlock() {
    gateCard.classList.add('hidden');
    adminCard.classList.remove('hidden');
    loadPapers().catch(err => showMsg(uploadMsg, err.message, 'err'));
  }

  loginBtn.addEventListener('click', function () {
    if (passInput.value === PASS) {
      hideMsg(gateMsg);
      unlock();
    } else {
      showMsg(gateMsg, 'Incorrect password.', 'err');
    }
  });
  passInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') loginBtn.click();
  });

  searchInput.addEventListener('input', function () { renderList(searchInput.value); });

  function repoInfo() {
    return {
      owner: repoOwner.value.trim(),
      repo: repoName.value.trim(),
      branch: repoBranch.value.trim() || 'main'
    };
  }

  async function checkCurrentFile() {
    const path = paperPath();
    if (!path) return;
    const r = repoInfo();
    const rawUrl = 'https://raw.githubusercontent.com/' + encodeURIComponent(r.owner) + '/' + encodeURIComponent(r.repo) + '/' + encodeURIComponent(r.branch) + '/' + path;
    const pageUrl = 'https://github.com/' + encodeURIComponent(r.owner) + '/' + encodeURIComponent(r.repo) + '/blob/' + encodeURIComponent(r.branch) + '/' + path;
    setStatus('Checking...', 'missing');
    try {
      const res = await fetch(rawUrl, { method: 'HEAD', cache: 'no-store' });
      if (res.ok) {
        setStatus('PDF available', 'available');
        openFileBtn.href = rawUrl;
        openFileBtn.style.display = 'inline-block';
      } else {
        setStatus('No PDF uploaded yet', 'missing');
        openFileBtn.href = pageUrl;
        openFileBtn.style.display = 'none';
      }
    } catch (e) {
      // CORS/HEAD issue on some browsers; fall back to GET
      try {
        const res2 = await fetch(rawUrl, { method: 'GET', cache: 'no-store' });
        if (res2.ok) {
          setStatus('PDF available', 'available');
          openFileBtn.href = rawUrl;
          openFileBtn.style.display = 'inline-block';
        } else {
          setStatus('No PDF uploaded yet', 'missing');
          openFileBtn.style.display = 'none';
        }
      } catch (e2) {
        setStatus('Could not check (network/CORS)', 'missing');
        openFileBtn.style.display = 'none';
      }
    }
  }

  checkBtn.addEventListener('click', function () {
    hideMsg(uploadMsg);
    if (!selected) { showMsg(uploadMsg, 'Select an article first.', 'err'); return; }
    checkCurrentFile();
  });

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = function () {
        const result = String(reader.result || '');
        const base64 = result.split(',')[1];
        if (!base64) { reject(new Error('Could not read file.')); return; }
        resolve(base64);
      };
      reader.onerror = function () { reject(new Error('Failed to read file.')); };
      reader.readAsDataURL(file);
    });
  }

  async function getExistingSha(owner, repo, path, token) {
    const url = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(url, {
      headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' }
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      const t = await res.text();
      throw new Error('GitHub lookup failed (' + res.status + '): ' + t.slice(0, 200));
    }
    const data = await res.json();
    return data.sha || null;
  }

  async function uploadToGitHub() {
    hideMsg(uploadMsg);
    if (!selected) { showMsg(uploadMsg, 'Select an article first.', 'err'); return; }
    const file = pdfFile.files && pdfFile.files[0];
    if (!file) { showMsg(uploadMsg, 'Choose a PDF file to upload.', 'err'); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { showMsg(uploadMsg, 'The selected file must be a PDF.', 'err'); return; }

    const token = ghToken.value.trim();
    if (!token) { showMsg(uploadMsg, 'Enter your GitHub Personal Access Token.', 'err'); return; }

    const r = repoInfo();
    if (!r.owner || !r.repo) { showMsg(uploadMsg, 'Repository owner and name are required.', 'err'); return; }

    const path = paperPath();
    uploadBtn.disabled = true;
    uploadBtn.textContent = 'Uploading...';
    showMsg(uploadMsg, 'Reading file and uploading to GitHub...', 'info');

    try {
      const content = await readFileAsBase64(file);
      const sha = await getExistingSha(r.owner, r.repo, path, token);
      const url = 'https://api.github.com/repos/' + encodeURIComponent(r.owner) + '/' + encodeURIComponent(r.repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/');
      const body = {
        message: (sha ? 'Update' : 'Add') + ' PDF for ' + selectedId(),
        content: content,
        branch: r.branch
      };
      if (sha) body.sha = sha;

      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (data && data.message) ? data.message : ('HTTP ' + res.status);
        throw new Error('Upload failed: ' + msg);
      }

      const rawUrl = 'https://raw.githubusercontent.com/' + encodeURIComponent(r.owner) + '/' + encodeURIComponent(r.repo) + '/' + encodeURIComponent(r.branch) + '/' + path;
      showMsg(uploadMsg, 'Uploaded successfully. The “Download full text” button will serve this file (GitHub Pages may take ~1 minute to update).', 'ok');
      setStatus('PDF available', 'available');
      openFileBtn.href = rawUrl;
      openFileBtn.style.display = 'inline-block';
      pdfFile.value = '';
    } catch (err) {
      showMsg(uploadMsg, err.message || 'Upload failed.', 'err');
    } finally {
      uploadBtn.disabled = false;
      uploadBtn.textContent = 'Upload PDF to GitHub';
    }
  }

  uploadBtn.addEventListener('click', uploadToGitHub);
})();
