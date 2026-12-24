// idotbig - Shared interactive wiring
window.$idotbig = window.$idotbig || {};

/* Drawer toggle state management (elements are created dynamically if missing) */
(function initDrawer() {
  let btn = document.querySelector('.tab-btn');
  let drawer = document.getElementById('trust-drawer') || document.getElementById('drawer');
  let backdrop = document.getElementById('backdrop');

  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab-btn';
    btn.id = 'tab-btn';
    btn.setAttribute('aria-controls', 'trust-drawer');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open trust links');
    btn.textContent = '+';
    document.body.appendChild(btn);
  }

  if (!drawer) {
    drawer = document.createElement('nav');
    drawer.id = 'trust-drawer';
    drawer.className = 'drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-labelledby', 'tab-btn');
    drawer.setAttribute('aria-label', 'Trust links');

    const segs = window.location.pathname.split('/').filter(Boolean);
    let base = 0;
    if (segs[0] === 'idotbig') base = 1;
    let dirs = segs.slice();
    if (dirs.length && /\.[a-z0-9]+$/i.test(dirs[dirs.length - 1])) dirs.pop();
    const depth = Math.max(0, dirs.length - base);
    const prefix = depth > 0 ? '../'.repeat(depth) : '';

    drawer.innerHTML =
      '<a href="' + prefix + 'index.html">Home</a>' +
      '<a href="' + prefix + 'news-views/index.html">News &amp; Views</a>' +
      '<a href="' + prefix + 'raakas-dohe/index.html">Raakas Dohe</a>' +
      '<a href="' + prefix + 'about/">About</a>' +
      '<a href="' + prefix + 'contact/">Contact</a>';
    document.body.appendChild(drawer);
  }

  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.id = 'backdrop';
    document.body.appendChild(backdrop);
  }

  function openDrawer() {
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('open');
    drawer.classList.add('open');
    backdrop.classList.add('show');
    btn.textContent = '+';
  }

  function closeDrawer() {
    btn.setAttribute('aria-expanded', 'false');
    btn.classList.remove('open');
    drawer.classList.remove('open');
    backdrop.classList.remove('show');
    btn.textContent = '+';
  }

  btn.addEventListener('click', function() {
    drawer.classList.contains('open') ? closeDrawer() : openDrawer();
  });
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeDrawer();
  });
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
})();

function escapeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

window.$idotbig.shareTile = function(item) {
  const title = item.title || item.label || item.headlineValue || 'idotbig';
  const overview = item.overview || item.subtitle || '';
  const pageUrl = window.location.origin + window.location.pathname;
  const itemUrl = item.url || pageUrl;
  if (navigator && navigator.share) {
    navigator.share({ title, text: title + (overview ? ' - ' + overview : ''), url: itemUrl })
      .catch(() => {});
  } else if (navigator && navigator.clipboard) {
    navigator.clipboard.writeText(itemUrl).then(() => {
      const shareBtn = document.querySelector('.share-tile');
      if (shareBtn) {
        const orig = shareBtn.textContent;
        shareBtn.textContent = 'Copied!';
        setTimeout(() => { shareBtn.textContent = orig; }, 1500);
      }
    }).catch(() => {});
  }
};

window.$idotbig.fetchJSON = function(url) {
  return fetch(url).then(r => r.ok ? r.json() : []).catch(() => []);
};

window.$idotbig.renderTiles = function(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  const badgeMap = { free: 'badge-free', '200': 'badge-200', '500': 'badge-500', exam: 'badge-exam', tool: 'badge-tool' };

  (data || []).forEach(t => {
    const sizeClass = t.size || 'sm';
    const badgeCls = badgeMap[t.badgeType] || 'badge-free';
    const access = t.access || (t.badgeType === '200' || t.badgeType === '500' ? 'paid' : 'free');
    const isComingSoon = t.comingSoon === true || !t.url || t.url === '#';
    const tile = document.createElement('div');
    tile.className = 'tile tile-' + sizeClass + ' ' + badgeCls + (isComingSoon ? ' coming-soon' : '');
    tile.dataset.tab = t.tab || '';
    if (t.stage) tile.dataset.stage = t.stage;

    if (isComingSoon) {
      tile.innerHTML = `<div class="card"><h3>${escapeText(t.title)}</h3><p>${escapeText(t.subtitle)}</p><div class="action"><span class="btn btn-ghost coming-soon-btn">Coming Soon</span></div></div>`;
      tile.addEventListener('click', function(e) {
        e.preventDefault();
        window.$idotbig.showToast('Coming soon: ' + (t.title || 'Update'));
      });
    } else {
      const targetUrl = access === 'paid' ? (t.superProfileUrl || t.url) : t.url;
      const accessLabel = access === 'paid' ? 'Paid' : 'Free';
      tile.innerHTML = `<div class="card"><h3>${escapeText(t.title)}</h3><p>${escapeText(t.subtitle)}</p><span class="pill-access access-${access}">${accessLabel}</span><div class="action"><span class="btn btn-ghost" data-url="${escapeText(targetUrl)}">${escapeText(t.actionText || 'Open')}</span>&middot;<button type="button" class="btn btn-ghost share-tile" title="Share">Share</button></div></div>`;
      const actionBtn = tile.querySelector('.btn:not(.share-tile)');
      if (actionBtn) actionBtn.addEventListener('click', function() { window.location.href = actionBtn.getAttribute('data-url'); });
      const sb = tile.querySelector('.share-tile');
      if (sb) sb.addEventListener('click', function(e) { e.stopPropagation(); window.$idotbig.shareTile(t); });
    }
    container.appendChild(tile);
  });

  if (!data || data.length === 0) window.$idotbig.showComingSoonPlaceholder(containerId);
};

window.$idotbig.showComingSoonPlaceholder = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container || container.querySelector('.coming-soon-placeholder')) return;
  const ph = document.createElement('div');
  ph.className = 'tile tile-wide coming-soon-placeholder';
  ph.innerHTML = `<div class="card coming-soon-card"><h3>Coming Soon</h3><p>No items match the current filters. New content arrives soon.</p><div class="action"><button type="button" class="btn btn-primary show-all-btn">Show All</button></div></div>`;
  ph.querySelector('.show-all-btn').addEventListener('click', function() { window.$idotbig.resetFilters(); });
  container.appendChild(ph);
};

window.$idotbig.showToast = function(msg) {
  let t = document.getElementById('idotbig-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'idotbig-toast';
    t.style.cssText = 'position:fixed; bottom:16px; left:50%; transform:translateX(-50%); background:var(--ink); color:var(--canvas); padding:8px 16px; border-radius:var(--radius); z-index:2200; font-size:0.875rem; display:none; pointer-events:none;';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(t._timer);
  t._timer = setTimeout(function() { t.style.display = 'none'; }, 2000);
};

window.$idotbig.resetFilters = function() {
  const pills = document.querySelectorAll('.pill');
  for (let i = 0; i < pills.length; i += 1) pills[i].classList.remove('active');
  const all = document.querySelector('.pill[data-tab="All"]');
  if (all) all.classList.add('active');
  else if (pills.length) pills[0].classList.add('active');
  const sel = document.getElementById('stageSelect');
  if (sel) { sel.value = 'all'; sel.dispatchEvent(new Event('change')); }
};

window.$idotbig.renderCategories = function(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  const badgeMap = { free: 'badge-free', '200': 'badge-200', '500': 'badge-500', exam: 'badge-exam', tool: 'badge-tool', stat: 'badge-tool' };

  (data || []).forEach(t => {
    const sizeClass = t.size || 'wide';
    const badgeCls = badgeMap[t.badgeType] || 'badge-free';
    const access = t.access || (t.badgeType === '200' || t.badgeType === '500' ? 'paid' : 'free');
    const accessLabel = access === 'paid' ? 'Paid' : 'Free';
    const tile = document.createElement('div');
    tile.className = 'tile tile-' + sizeClass + ' ' + badgeCls + ' category-tile';
    tile.style.cursor = 'pointer';
    const monogram = (t.title || '?').charAt(0);
    tile.innerHTML = `
      <div class="category-monogram">${escapeText(monogram)}</div>
      <div class="category-badge">${escapeText(t.badge)}</div>
      <h3>${escapeText(t.title)}</h3>
      <p class="category-tagline">${escapeText(t.tagline)}</p>
      <span class="pill-access access-${access}">${accessLabel}</span>
      <button type="button" class="btn btn-ghost share-tile" title="Share" style="margin-top:var(--space-2); width:auto">Share</button>
    `;
    tile.addEventListener('click', function() { window.location.href = t.url; });
    const sb = tile.querySelector('.share-tile');
    if (sb) {
      sb.addEventListener('click', function(e) {
        e.stopPropagation();
        window.$idotbig.shareItem(t, t.tab || '');
      });
    }
    container.appendChild(tile);
  });
};

window.$idotbig.renderStats = function(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  (data || []).forEach(t => {
    const tile = document.createElement('div');
    tile.className = `tile tile-${t.size || 'sm'}`;
    tile.id = `stat-${t.id}`;
    tile.dataset.tab = t.tab || '';
    tile.innerHTML = `
      <div class="card">
        <h3 style="margin:0 0 var(--space-2); font-size:1.5rem; color:var(--accent)">${escapeText(t.headlineValue)}</h3>
        <p style="margin:0 0 var(--space-2);">${escapeText(t.title)}</p>
        <p style="margin:0 0 var(--space-2); font-size:0.875rem; color:var(--ink-soft)">${escapeText(t.subtitle)}</p>
        <p style="margin:0; font-size:0.8rem; color:var(--ink-soft)">${escapeText(t.sourceNote)}</p>
        <div class="action">
          <button type="button" class="btn btn-secondary share-btn" style="width:auto">Share</button>
          <button type="button" class="btn btn-ghost copy-btn" style="width:auto">Copy Post</button>
        </div>
      </div>`;
    const shareBtn = tile.querySelector('.share-btn');
    const copyBtn = tile.querySelector('.copy-btn');
    shareBtn.addEventListener('click', () => {
      window.$idotbig.shareItem({ title: t.title, subtitle: t.subtitle, overview: t.shareCaption, url: t.url }, t.tab || '');
    });
    copyBtn.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}${t.url || ''}`;
      const text = `${t.shareCaption || t.title}\n${url}`;
      navigator.clipboard.writeText(text).then(() => {
        const orig = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = orig; }, 1500);
      });
    });
    container.appendChild(tile);
  });
};

window.$idotbig.applyTabFilter = function(tilesContainerId, pillContainerId) {
  const pills = document.querySelectorAll(`${pillContainerId} .pill`);
  const update = function() {
    const tiles = document.querySelectorAll(`#${tilesContainerId} .tile:not(.coming-soon-placeholder)`);
    let active = null;
    for (let i = 0; i < pills.length; i += 1) {
      if (pills[i].classList.contains('active')) { active = pills[i]; break; }
    }
    const target = active ? active.dataset.tab : 'All';
    let visible = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      const show = (target === 'All' || tiles[i].dataset.tab === target);
      tiles[i].style.display = show ? '' : 'none';
      if (show) visible += 1;
    }
    const ph = document.querySelector(`#${tilesContainerId} .coming-soon-placeholder`);
    if (ph) ph.style.display = visible ? 'none' : '';
  };
  for (let pi = 0; pi < pills.length; pi += 1) {
    pills[pi].addEventListener('click', function() {
      for (let pj = 0; pj < pills.length; pj += 1) pills[pj].classList.remove('active');
      pills[pi].classList.add('active');
      update();
    });
  }
  update();
};

window.$idotbig.applyFilters = function(tilesContainerId, pillContainerId, stageSelectorId) {
  const pills = document.querySelectorAll(pillContainerId + ' .pill');
  const stageSel = document.getElementById(stageSelectorId.replace('#', ''));
  const tilesEl = document.getElementById(tilesContainerId);
  if (!tilesEl) return;

  const update = function() {
    let activeTab = null;
    for (let i = 0; i < pills.length; i += 1) {
      if (pills[i].classList.contains('active')) { activeTab = pills[i]; break; }
    }
    const targetTab = activeTab ? activeTab.dataset.tab : 'All';
    const targetStage = stageSel ? (stageSel.value || 'all') : 'all';
    let visibleCount = 0;
    for (let ti = 0; ti < tilesEl.children.length; ti += 1) {
      const t = tilesEl.children[ti];
      if (t.classList.contains('coming-soon-placeholder')) continue;
      const tabOk = (targetTab === 'All' || t.dataset.tab === targetTab);
      const stageOk = (targetStage === 'all' || (t.dataset.stage && t.dataset.stage === targetStage));
      t.style.display = (tabOk && stageOk) ? '' : 'none';
      if (tabOk && stageOk) visibleCount += 1;
    }
    const ph = tilesEl.querySelector('.coming-soon-placeholder');
    if (ph) ph.style.display = visibleCount ? 'none' : '';
  };

  for (let pi = 0; pi < pills.length; pi += 1) {
    pills[pi].addEventListener('click', function() {
      for (let pj = 0; pj < pills.length; pj += 1) pills[pj].classList.remove('active');
      pills[pi].classList.add('active');
      update();
    });
  }
  if (stageSel) stageSel.addEventListener('change', update);
  update();
};

/* -- Modal helpers (single source of truth for #privacy, #terms, #refund, etc.) -- */
function syncBodyModalLock() {
  const anyOpen = Array.from(document.querySelectorAll('.modal[open], .modal.open, .share-modal[open]')).some(
    m => getComputedStyle(m).display !== 'none'
  );
  document.body.classList.toggle('modal-open', anyOpen);
  document.body.style.overflow = anyOpen ? 'hidden' : '';
  document.documentElement.style.overflow = anyOpen ? 'hidden' : '';
}

window.$idotbig.openModal = function(target) {
  const m = typeof target === 'string' ? document.getElementById(target) : target;
  if (!m) return;
  m.style.display = '';
  m.setAttribute('open', '');
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  syncBodyModalLock();
};

window.$idotbig.closeModal = function(target) {
  const m = typeof target === 'string' ? document.getElementById(target) : target;
  if (!m) return;
  m.removeAttribute('open');
  m.classList.remove('open', 'is-open', 'active');
  m.setAttribute('aria-hidden', 'true');
  m.style.display = 'none';
  syncBodyModalLock();
};

document.addEventListener('click', function(e) {
  const closeTrigger = e.target.closest('.modal .modal-close, .modal .modal-close-btn, .modal .btn, .modal .modal-bg');
  if (closeTrigger) {
    const modal = closeTrigger.closest('.modal');
    if (modal) {
      e.preventDefault();
      e.stopPropagation();
      window.$idotbig.closeModal(modal);
      return;
    }
  }
  const modalBackdrop = e.target.classList && e.target.classList.contains('modal') ? e.target : null;
  if (modalBackdrop && modalBackdrop.hasAttribute('open')) {
    window.$idotbig.closeModal(modalBackdrop);
  }
});

document.addEventListener('keydown', function(e) {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.modal[open], .modal.open, .share-modal[open]').forEach(function(m) {
    if (typeof m.close === 'function') m.close();
    else window.$idotbig.closeModal(m);
  });
});

window.$idotbig.setActiveNav = function() {
  const links = document.querySelectorAll('.main-nav a, .topbar a');
  const curPath = window.location.pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  for (let i = 0; i < links.length; i += 1) {
    const href = links[i].getAttribute('href');
    if (!href) continue;
    const resolved = new URL(href, window.location.href).pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
    links[i].classList.toggle('active', resolved === curPath);
  }
};
window.$idotbig.setActiveNav();

/* -- Search helpers -- */
window.$idotbig.searchItems = function(data, query) {
  if (!query || !query.trim()) return [];
  const q = query.toLowerCase().trim();
  return (data || []).filter(item => {
    const hay = [item.title, item.subtitle, item.overview, item.tag, item.badge, item.details, item.headlineValue, item.meaning, item.translation, item.doha]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  });
};

window.$idotbig.initSearch = function(options) {
  const input = document.getElementById(options.inputId);
  const results = document.getElementById(options.resultsId);
  if (!input || !results) return;

  if (typeof results._idotbigSearchCleanup === 'function') {
    results._idotbigSearchCleanup();
  }

  const data = options.data || [];
  const onResultClick = options.onResultClick || function(item) {
    if (item.url && item.url !== '#') window.location.href = item.url;
  };
  const emptyMsg = options.emptyMessage || 'No matches found.';
  const clearBtn =
    document.getElementById(options.inputId.replace('Input', 'Clear')) ||
    document.getElementById(options.inputId.replace(/-input$/, '-clear'));
  const wrapper = input.closest('.search-wrapper') || input.parentElement;

  let currentMatches = [];
  let pendingSelectIndex = null;
  let releaseTimer = null;
  let debounceTimer = null;

  const hideResults = function() {
    results.style.display = 'none';
  };

  const scheduleRelease = function() {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(function() {
      pendingSelectIndex = null;
    }, 300);
  };

  const render = function() {
    const q = input.value.trim();
    if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';
    if (!q) {
      currentMatches = [];
      results.innerHTML = '';
      hideResults();
      return;
    }

    currentMatches = window.$idotbig.searchItems(data, q);
    results.style.display = 'block';

    if (!currentMatches.length) {
      results.innerHTML = '<div class="search-empty">' + escapeText(emptyMsg) + '</div>';
      return;
    }

    let html = '';
    if (options.groupByCategory) {
      const groups = [];
      const order = {};
      currentMatches.forEach(function(item) {
        const cat = item._category || 'Other';
        if (!(cat in order)) { order[cat] = groups.length; groups.push({ name: cat, items: [] }); }
        groups[order[cat]].items.push(item);
      });
      groups.forEach(function(g) {
        html += '<div class="search-category">' + escapeText(g.name) + '</div>';
        html += g.items.map(function(item) {
          const title = item.title || item.headlineValue || item.label || 'Untitled';
          const preview = item.subtitle || item.overview || item.tag || '';
          const flatIdx = currentMatches.indexOf(item);
          return '<div class="search-result" data-index="' + flatIdx + '" role="option" tabindex="0">' +
            '<span class="title">' + escapeText(title) + '</span>' +
            (preview ? '<span class="preview">' + escapeText(preview) + '</span>' : '') +
            '</div>';
        }).join('');
      });
    } else {
      html += currentMatches.map(function(item, idx) {
        const title = item.title || item.headlineValue || item.label || 'Untitled';
        const preview = item.subtitle || item.overview || item.tag || '';
        return '<div class="search-result" data-index="' + idx + '" role="option" tabindex="0">' +
          '<span class="title">' + escapeText(title) + '</span>' +
          (preview ? '<span class="preview">' + escapeText(preview) + '</span>' : '') +
          '</div>';
      }).join('');
    }

    results.innerHTML = html;
  };

  const commitSelection = function(idx) {
    const hrefBefore = window.location.href;
    const item = currentMatches[idx];
    clearTimeout(debounceTimer);
    clearTimeout(releaseTimer);
    pendingSelectIndex = null;
    if (!item) {
      hideResults();
      return;
    }
    try {
      onResultClick(item);
    } catch (e) {
      // ignore callback errors; still attempt UI cleanup below
    }
    // Only hide results if no navigation was triggered by onResultClick
    if (window.location.href === hrefBefore) {
      hideResults();
    }
  };

  const markSelecting = function(e) {
    const el = e.target && e.target.closest ? e.target.closest('.search-result') : null;
    if (!el) return;
    const idx = parseInt(el.dataset.index, 10);
    if (!Number.isNaN(idx)) {
      pendingSelectIndex = idx;
    }
    clearTimeout(releaseTimer);
  };

  const handleResultClick = function(e) {
    const el = e.target && e.target.closest ? e.target.closest('.search-result') : null;
    if (!el) return;
    const idx = parseInt(el.dataset.index, 10);
    commitSelection(Number.isNaN(idx) ? pendingSelectIndex : idx);
  };

  const handleResultKeydown = function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      const el = e.target && e.target.closest ? e.target.closest('.search-result') : null;
      if (!el) return;
      e.preventDefault();
      const idx = parseInt(el.dataset.index, 10);
      commitSelection(idx);
    }
  };

  const handleClearClick = function(e) {
    e.preventDefault();
    e.stopPropagation();
    clearTimeout(debounceTimer);
    pendingSelectIndex = null;
    input.value = '';
    render();
    input.focus();
  };

  const handleInputFocus = function() {
    if (input.value.trim()) render();
  };

  const handleInputChange = function() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 150);
  };

  const handleInputKeydown = function(e) {
    if (e.key === 'Enter') {
      const first = results.querySelector('.search-result');
      if (first) {
        e.preventDefault();
        const idx = parseInt(first.dataset.index, 10);
        commitSelection(idx);
      }
    }
    if (e.key === 'Escape') {
      clearTimeout(debounceTimer);
      pendingSelectIndex = null;
      input.value = '';
      render();
    }
  };

  const handleWindowPointerUp = function() {
    if (pendingSelectIndex !== null) scheduleRelease();
  };

  const handleDocumentClickCapture = function(e) {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const inside = wrapper
      ? (wrapper.contains(e.target) || path.includes(wrapper))
      : (input.contains(e.target) || results.contains(e.target) || path.includes(input) || path.includes(results));

    if (!inside) {
      hideResults();
    }
  };

  results.addEventListener('pointerdown', markSelecting, true);
  results.addEventListener('mousedown', markSelecting, true);
  results.addEventListener('click', handleResultClick);
  results.addEventListener('keydown', handleResultKeydown);
  if (clearBtn) clearBtn.addEventListener('click', handleClearClick);
  input.addEventListener('focus', handleInputFocus);
  input.addEventListener('input', handleInputChange);
  input.addEventListener('keydown', handleInputKeydown);
  window.addEventListener('pointerup', handleWindowPointerUp);
  document.addEventListener('click', handleDocumentClickCapture, true);

  results._idotbigSearchCleanup = function() {
    clearTimeout(debounceTimer);
    clearTimeout(releaseTimer);
    results.removeEventListener('pointerdown', markSelecting, true);
    results.removeEventListener('mousedown', markSelecting, true);
    results.removeEventListener('click', handleResultClick);
    results.removeEventListener('keydown', handleResultKeydown);
    if (clearBtn) clearBtn.removeEventListener('click', handleClearClick);
    input.removeEventListener('focus', handleInputFocus);
    input.removeEventListener('input', handleInputChange);
    input.removeEventListener('keydown', handleInputKeydown);
    window.removeEventListener('pointerup', handleWindowPointerUp);
    document.removeEventListener('click', handleDocumentClickCapture, true);
  };

  return { render: render, hide: hideResults, input: input, results: results, destroy: results._idotbigSearchCleanup };
};

/* -- Share helper -- */
window.$idotbig.shareItem = function(item) {
  const title = item.title || item.label || item.headlineValue || 'idotbig';
  const overview = item.overview || item.subtitle || '';
  const pageUrl = window.location.origin + window.location.pathname;
  const itemUrl = item.url || pageUrl;
  const shareText = overview ? `${title} - ${overview}` : title;

  const opts = [
    { label: 'WhatsApp', icon: 'chat', url: `https://wa.me/?text=${encodeURIComponent(shareText + '\n' + itemUrl)}` },
    { label: 'Facebook', icon: 'facebook', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(itemUrl)}` },
    { label: 'X.com', icon: 'X', url: `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(itemUrl)}` },
    { label: 'YouTube', icon: 'play', url: item.youtubeUrl ? item.youtubeUrl : itemUrl },
    { label: 'Instagram', icon: 'photo', url: null, copy: true, hint: 'Link copied - open Instagram to share' },
    { label: 'Copy Link', icon: 'link', url: null, copy: true, copyText: itemUrl, hint: 'Link copied to clipboard' }
  ];

  let modal = document.getElementById('idotbig-share-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'idotbig-share-modal';
    modal.className = 'share-modal';
    modal.innerHTML = `
      <div class="share-modal-bg"></div>
      <div class="share-modal-box">
        <h3 style="margin:0 0 var(--space-3); font-size:1.1rem;">Share</h3>
        <div class="share-options" id="share-options"></div>
        <p id="share-hint" style="margin-top:var(--space-3); font-size:0.82rem; color:var(--ink-soft);"></p>
        <button type="button" class="btn btn-ghost share-close-btn" style="margin-top:var(--space-3); width:auto;">Close</button>
      </div>
    `;
    modal.close = function() {
      this.removeAttribute('open');
      syncBodyModalLock();
    };
    modal.querySelector('.share-modal-bg').addEventListener('click', () => modal.close());
    modal.querySelector('.share-close-btn').addEventListener('click', () => modal.close());
    document.body.appendChild(modal);
  }

  const container = modal.querySelector('#share-options');
  const hint = modal.querySelector('#share-hint');
  container.innerHTML = '';
  hint.textContent = '';

  opts.forEach(o => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'share-opt';
    btn.textContent = o.icon + ' ' + o.label;
    if (o.copy) {
      btn.onclick = () => {
        navigator.clipboard.writeText(o.copyText || itemUrl).then(() => {
          hint.textContent = o.hint || 'Link copied';
          setTimeout(() => { hint.textContent = ''; modal.close(); }, 900);
        }).catch(() => modal.close());
      };
    } else {
      btn.onclick = () => {
        window.open(o.url, '_blank', 'noopener');
        modal.close();
      };
    }
    container.appendChild(btn);
  });

  modal.setAttribute('open', '');
  syncBodyModalLock();
};