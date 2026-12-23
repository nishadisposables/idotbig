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
    const hay = [item.title, item.subtitle, item.overview, item.tag, item.badge, item.details, item.headlineValue, item.meaning, item.translation]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  });
};

window.$idotbig.initSearch = function(options) {
  const input = document.getElementById(options.inputId);
  const results = document.getElementById(options.resultsId);
  if (!input || !results) return;

  const data = options.data || [];
  const onResultClick = options.onResultClick || function(item) {
    if (item.url && item.url !== '#') window.location.href = item.url;
  };
  const emptyMsg = options.emptyMessage || 'No matches found.';
  const clearBtn = document.getElementById(options.inputId.replace('Input', 'Clear'));
  const wrapper = input.closest('.search-wrapper') || input.parentElement;
  let currentMatches = [];

  const hideResults = function() {
    results.style.display = 'none';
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

  // Prevent blur / outside click handlers from swallowing clicks on results
  results.addEventListener('mousedown', function(e) {
    if (e.target.closest('.search-result')) {
      e.preventDefault();
    }
  });

  // Event delegation on results so re-renders never orphan click listeners
  results.addEventListener('click', function(e) {
    const el = e.target.closest('.search-result');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    const idx = parseInt(el.dataset.index, 10);
    const item = currentMatches[idx];
    if (!item) return;
    hideResults();
    onResultClick(item);
  });

  results.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      const el = e.target.closest('.search-result');
      if (!el) return;
      e.preventDefault();
      el.click();
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      input.value = '';
      render();
      input.focus();
    });
  }

  input.addEventListener('focus', function() {
    if (input.value.trim()) render();
  });

  let debounceTimer;
  input.addEventListener('input', function() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 150);
  });

  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      const first = results.querySelector('.search-result');
      if (first) {
        e.preventDefault();
        first.click();
      }
    }
    if (e.key === 'Escape') {
      input.value = '';
      render();
    }
  });

  document.addEventListener('click', function(e) {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const inside = wrapper
      ? (wrapper.contains(e.target) || path.includes(wrapper))
      : (input.contains(e.target) || results.contains(e.target) || path.includes(input) || path.includes(results));
    if (!inside) hideResults();
  });

  return { render: render, hide: hideResults, input: input, results: results };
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

/* -- END CHUNK 1 -- */
// Tap-to-Speak ABC
(function() {
  const container = document.getElementById('tap-abc');
  if (!container) return;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const words = { A:'Apple', B:'Ball', C:'Cat', D:'Dog', E:'Egg', F:'Fish', G:'Goat', H:'House', I:'Ice', J:'Juice', K:'Kite', L:'Lamp', M:'Moon', N:'Nest', O:'Orange', P:'Pen', Q:'Queen', R:'Rose', S:'Sun', T:'Tree', U:'Umbrella', V:'Van', W:'Water', X:'Box', Y:'Yarn', Z:'Zebra' };
  const speak = (txt) => { if ('speechSynthesis' in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(txt)); };
  let lastClick = { time: 0, letter: null };
  const grid = document.createElement('div');
  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(44px, 1fr))';
  grid.style.gap = '4px';
  letters.forEach(l => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = l;
    btn.style.cssText = 'min-width:44px; min-height:44px; font-size:1.2rem;';
    btn.dataset.letter = l;
    btn.addEventListener('click', () => {
      const now = Date.now();
      if (lastClick.letter === l && now - lastClick.time < 300) speak(words[l]);
      else speak(l);
      lastClick = { time: now, letter: l };
    });
    grid.appendChild(btn);
  });
  container.appendChild(grid);
})();

// Colour Matcher top/bottom
(function() {
  const container = document.getElementById('colour-matcher');
  if (!container) return;
  const palette = ['#FFD1DC', '#FFFFFF', '#ADD8E6', '#87CEFA', '#F0E68C', '#98FB98', '#DDA0DD', '#FF69B4'];
  const mix = (c1, c2) => {
    const p1 = parseInt(c1.slice(1), 16), p2 = parseInt(c2.slice(1), 16);
    const r = Math.round(((p1 >> 16) + (p2 >> 16)) / 2);
    const g = Math.round(((p1 >> 8 & 255) + (p2 >> 8 & 255)) / 2);
    const b = Math.round(((p1 & 255) + (p2 & 255)) / 2);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  };
  const topSel = document.createElement('select');
  topSel.id = 'top-color';
  palette.forEach(c => topSel.add(new Option(c, c, false, c === '#FFFFFF')));
  const botSel = document.createElement('select');
  botSel.id = 'bottom-color';
  palette.forEach(c => botSel.add(new Option(c, c, false, c === '#FFD1DC')));
  topSel.style.width = botSel.style.width = '100%';
  topSel.style.marginBottom = '8px';
  const out = document.createElement('div');
  out.id = 'colour-result';
  out.style.cssText = 'padding:8px; border:1px solid var(--line); border-radius:8px; margin-top:8px;';
  function render() {
    const res = mix(topSel.value, botSel.value);
    out.innerHTML = `<strong>Mixed:</strong> <span style="display:inline-block;width:24px;height:24px;background:${res};vertical-align:middle;border:1px solid #999;margin-left:8px"></span> ${res}`;
  }
  topSel.onchange = render;
  botSel.onchange = render;
  container.append(topSel, botSel, out);
  render();
})();

// Puja Samagri Checklist
(function() {
  const container = document.getElementById('puja-checklist');
  if (!container) return;
  const items = ['Thakur Prasad', 'Aarti Sangrah', 'Puja Vidhi', 'Puja Samagri', 'Daily Ritual'];
  const list = document.createElement('ul');
  list.style.listStyle = 'none';
  list.style.padding = '0';
  items.forEach(item => {
    const li = document.createElement('li');
    li.style.padding = '8px 0';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = `puja-${item.toLowerCase().replace(/\s+/g, '-')}`;
    cb.style.cssText = 'margin-right:8px; transform:scale(1.2);';
    const label = document.createElement('label');
    label.htmlFor = cb.id;
    label.textContent = item;
    label.style.cursor = 'pointer';
    cb.onchange = () => { label.style.textDecoration = cb.checked ? 'line-through' : 'none'; };
    li.append(cb, label);
    list.appendChild(li);
  });
  container.appendChild(list);
})();

// Timed Practice Countdown
(function() {
  const container = document.getElementById('timed-practice');
  if (!container) return;
  let interval, remaining = 300;
  const display = document.createElement('div');
  display.id = 'timer-display';
  display.style.cssText = 'font-size:2rem; text-align:center; margin:16px 0;';
  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex; gap:8px; justify-content:center;';
  const startBtn = document.createElement('button'); startBtn.type = 'button'; startBtn.className = 'btn btn-primary'; startBtn.textContent = 'Start';
  const pauseBtn = document.createElement('button'); pauseBtn.type = 'button'; pauseBtn.className = 'btn btn-secondary'; pauseBtn.textContent = 'Pause';
  const resetBtn = document.createElement('button'); resetBtn.type = 'button'; resetBtn.className = 'btn btn-ghost'; resetBtn.textContent = 'Reset';
  const update = () => {
    const m = Math.floor(remaining / 60).toString().padStart(2, '0');
    const s = (remaining % 60).toString().padStart(2, '0');
    display.textContent = `${m}:${s}`;
  };
  startBtn.onclick = () => { if (interval) return; interval = setInterval(() => { if (--remaining < 0) { remaining = 0; clearInterval(interval); interval = null; } update(); }, 1000); };
  pauseBtn.onclick = () => { clearInterval(interval); interval = null; };
  resetBtn.onclick = () => { clearInterval(interval); interval = null; remaining = 300; update(); };
  controls.append(startBtn, pauseBtn, resetBtn);
  container.append(display, controls);
  update();
})();

/* Mini Periodic Table Modal */
(function() {
  const elements = [
    { sym: 'H', name: 'Hydrogen', z: 1 }, { sym: 'He', name: 'Helium', z: 2 },
    { sym: 'Li', name: 'Lithium', z: 3 }, { sym: 'Be', name: 'Beryllium', z: 4 },
    { sym: 'B', name: 'Boron', z: 5 }, { sym: 'C', name: 'Carbon', z: 6 },
    { sym: 'N', name: 'Nitrogen', z: 7 }, { sym: 'O', name: 'Oxygen', z: 8 },
    { sym: 'F', name: 'Fluorine', z: 9 }, { sym: 'Ne', name: 'Neon', z: 10 }
  ];
  const container = document.getElementById('periodic-table');
  if (!container) return;
  const table = document.createElement('table');
  table.style.cssText = 'border-collapse:collapse; width:100%;';
  let row = document.createElement('tr');
  elements.forEach((el, i) => {
    if (i % 5 === 0 && i !== 0) { table.appendChild(row); row = document.createElement('tr'); }
    const cell = document.createElement('td');
    cell.style.cssText = 'border:1px solid var(--line); padding:8px; text-align:center; cursor:pointer; min-height:44px;';
    cell.textContent = el.sym;
    cell.title = `${el.name} (${el.z})`;
    cell.addEventListener('click', () => {
      const modal = document.createElement('div');
      modal.className = 'modal';
      const box = document.createElement('div');
      box.className = 'modal-box';
      box.innerHTML = `<h3>${el.sym} - ${el.name}</h3><p>Atomic Number: ${el.z}</p><button type="button" class="btn btn-secondary modal-close" style="width:100%;margin-top:8px">Close</button>`;
      const bg = document.createElement('span');
      bg.className = 'modal-bg';
      modal.append(box, bg);
      document.body.appendChild(modal);
      window.$idotbig.openModal(modal);
      const closePeriodic = () => { window.$idotbig.closeModal(modal); modal.remove(); };
      box.querySelector('.modal-close').addEventListener('click', closePeriodic);
      bg.addEventListener('click', closePeriodic);
    });
    row.appendChild(cell);
  });
  table.appendChild(row);
  container.appendChild(table);
})();