// ==============================================================
// Global In-Page Toast Notification (Replaces native alert)
// ==============================================================
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('app-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-toast-container';
    container.className = 'fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center space-y-2 pointer-events-none px-4 w-full max-w-md';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const borderCol = type === 'error' ? 'border-rose-500 bg-slate-900 text-rose-200' :
                    type === 'warning' ? 'border-brand-primary bg-slate-900 text-amber-100' :
                    'border-brand-secondary bg-slate-900 text-slate-100';

  toast.className = `pointer-events-auto flex items-center space-x-3 px-4 py-3 rounded-2xl border ${borderCol} shadow-2xl transform transition-all duration-300 -translate-y-4 opacity-0 text-xs sm:text-sm font-semibold select-none`;

  const iconSvg = type === 'error'
    ? '<svg class="w-5 h-5 text-rose-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
    : type === 'warning'
    ? '<svg class="w-5 h-5 text-brand-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>'
    : '<svg class="w-5 h-5 text-slate-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';

  const textSpan = document.createElement('span');
  textSpan.className = 'flex-1 leading-snug';
  textSpan.textContent = message;

  toast.innerHTML = iconSvg;
  toast.appendChild(textSpan);
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('-translate-y-4', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
  });

  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('-translate-y-4', 'opacity-0');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, duration);
}

window.showToast = showToast;
window.alert = function(msg) {
  showToast(msg, 'warning');
};

// ==============================================================
// In-Page Confirm Dialog (Replaces native browser confirm)
// ==============================================================
function showConfirmDialog(message, onConfirm) {
  const existing = document.getElementById('app-confirm-modal');
  if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

  const overlay = document.createElement('div');
  overlay.id = 'app-confirm-modal';
  overlay.style.zIndex = '70';
  overlay.className = 'fixed inset-0 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm';

  overlay.innerHTML = `
    <div class="w-full max-w-xl bg-brand-secondary-dark border border-brand-primary-soft rounded-3xl shadow-2xl p-6 text-white space-y-5" style="width: min(92vw, 440px);">
      <h4 class="text-base sm:text-lg font-black text-white">Επιβεβαίωση</h4>
      <p class="text-xs sm:text-sm text-slate-200 leading-relaxed"></p>
      <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-700">
        <button id="app-confirm-cancel" type="button"
          class="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer">
          Άκυρο
        </button>
        <button id="app-confirm-ok" type="button"
          class="flex-1 px-4 py-2.5 rounded-xl bg-brand-primary bg-brand-primary-hover text-white font-extrabold text-xs sm:text-sm cursor-pointer">
          Συνέχεια
        </button>
      </div>
    </div>
  `;

  overlay.querySelector('p').textContent = message;
  document.body.appendChild(overlay);

  const close = () => {
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  };

  overlay.querySelector('#app-confirm-cancel').addEventListener('click', close);
  overlay.querySelector('#app-confirm-ok').addEventListener('click', () => {
    close();
    if (typeof onConfirm === 'function') onConfirm();
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
}

window.showConfirmDialog = showConfirmDialog;

// Register Service Worker for Offline / PWA Support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Κεντρικός Διαχειριστής Πλοήγησης (Sidebar Routing) & Accordions
document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('main-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('sidebar-open-btn');
  const closeBtn = document.getElementById('sidebar-close-btn');
  const sidebarNavItems = document.querySelectorAll('#main-sidebar .sidebar-nav-item');
  const views = document.querySelectorAll('.portal-view');
  const savedBadge = document.getElementById('sidebar-saved-badge');

  function updateSidebarSavedCount() {
    try {
      const stored = localStorage.getItem('lifeguard_saved_questions');
      const count = stored ? JSON.parse(stored).length : 0;
      if (savedBadge) savedBadge.textContent = count;
    } catch (e) {}
  }

  let currentViewId = 'view-presentation';

  function switchView(targetViewId, pushHistory = true) {
    if (targetViewId === 'view-saved-test') {
      views.forEach(v => v.classList.add('hidden'));
      const quizView = document.getElementById('view-quiz');
      if (quizView) quizView.classList.remove('hidden');
      if (window.quizApp) window.quizApp.startQuiz('saved');
    } else if (targetViewId === 'view-stats') {
      views.forEach(v => v.classList.add('hidden'));
      const statsView = document.getElementById('view-stats');
      if (statsView) statsView.classList.remove('hidden');
      if (window.quizApp) window.quizApp.renderStats();
    } else {
      views.forEach(v => v.classList.add('hidden'));
      const target = document.getElementById(targetViewId);
      if (target) target.classList.remove('hidden');
    }

    if (pushHistory && targetViewId !== currentViewId) {
      try {
        window.history.pushState({ viewId: targetViewId }, '');
      } catch (e) {}
    }
    currentViewId = targetViewId;

    const scrollArea = document.getElementById('main-scroll-area');
    if (scrollArea) scrollArea.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    sidebarNavItems.forEach(link => {
      const target = link.getAttribute('data-sidebar-target');
      link.classList.remove('sidebar-nav-active', 'sidebar-nav-inactive');
      if (target === targetViewId) {
        link.classList.add('sidebar-nav-active');
      } else {
        link.classList.add('sidebar-nav-inactive');
      }
    });

    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');

    updateSidebarSavedCount();
  }

  try {
    window.history.replaceState({ viewId: 'view-presentation' }, '');
  } catch (e) {}

  window.addEventListener('popstate', (e) => {
    const viewId = (e.state && e.state.viewId) ? e.state.viewId : 'view-presentation';
    switchView(viewId, false);
  });

  window.switchView = switchView;
  window.updateSidebarSavedCount = updateSidebarSavedCount;

  document.querySelectorAll('[data-sidebar-target]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-sidebar-target');
      switchView(target);
    });
  });

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      if (sidebar) sidebar.classList.remove('-translate-x-full');
      if (backdrop) backdrop.classList.remove('hidden');
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (sidebar) sidebar.classList.add('-translate-x-full');
      if (backdrop) backdrop.classList.add('hidden');
    });
  }
  if (backdrop) {
    backdrop.addEventListener('click', () => {
      if (sidebar) sidebar.classList.add('-translate-x-full');
      backdrop.classList.add('hidden');
    });
  }

  // Accordion toggles
  document.querySelectorAll('.accordion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const content = btn.nextElementSibling;
      const icon = btn.querySelector('.accordion-icon');
      const isExpanded = !content.classList.contains('hidden');

      if (isExpanded) {
        content.classList.add('hidden');
        btn.classList.remove('accordion-btn-open');
        if (icon) icon.textContent = '▼';
      } else {
        content.classList.remove('hidden');
        btn.classList.add('accordion-btn-open');
        if (icon) icon.textContent = '▲';
      }
    });
  });

  // Toggle all accordions in section
  document.querySelectorAll('.btn-toggle-all-accordions').forEach(toggleBtn => {
    toggleBtn.addEventListener('click', () => {
      const section = toggleBtn.closest('.portal-view');
      if (!section) return;

      const items = section.querySelectorAll('.accordion-content');
      const allOpen = Array.from(items).every(it => !it.classList.contains('hidden'));

      items.forEach(item => {
        const btn = item.previousElementSibling;
        const icon = btn ? btn.querySelector('.accordion-icon') : null;

        if (allOpen) {
          item.classList.add('hidden');
          if (btn) btn.classList.remove('accordion-btn-open');
          if (icon) icon.textContent = '▼';
        } else {
          item.classList.remove('hidden');
          if (btn) btn.classList.add('accordion-btn-open');
          if (icon) icon.textContent = '▲';
        }
      });

      toggleBtn.textContent = allOpen ? 'Άνοιγμα Όλων' : 'Κλείσιμο Όλων';
    });
  });

  // Welcome Modal Logic
  const welcomeModal = document.getElementById('welcome-modal');
  const welcomeStartBtn = document.getElementById('welcome-start-btn');

  function openWelcomeModal() {
    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
    if (welcomeModal) welcomeModal.classList.remove('hidden');
  }

  function closeWelcomeModal() {
    if (welcomeModal) welcomeModal.classList.add('hidden');
  }

  window.openWelcomeModal = openWelcomeModal;
  window.closeWelcomeModal = closeWelcomeModal;

  if (welcomeStartBtn) {
    welcomeStartBtn.addEventListener('click', closeWelcomeModal);
  }
  if (welcomeModal) {
    welcomeModal.addEventListener('click', (e) => {
      if (e.target === welcomeModal) closeWelcomeModal();
    });
  }

  // Legal Modal Logic
  const legalModal = document.getElementById('legal-modal');
  const legalCloseBtn = document.getElementById('legal-close-btn');

  function openLegalModal() {
    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
    if (legalModal) legalModal.classList.remove('hidden');
  }

  function closeLegalModal() {
    if (legalModal) legalModal.classList.add('hidden');
  }

  window.openLegalModal = openLegalModal;
  window.closeLegalModal = closeLegalModal;

  if (legalCloseBtn) {
    legalCloseBtn.addEventListener('click', closeLegalModal);
  }
  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) closeLegalModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const confirmM = document.getElementById('app-confirm-modal');
    if (confirmM && confirmM.parentNode) {
      confirmM.parentNode.removeChild(confirmM);
      return;
    }
    if (legalModal && !legalModal.classList.contains('hidden')) {
      closeLegalModal();
      return;
    }
    if (welcomeModal && !welcomeModal.classList.contains('hidden')) {
      closeWelcomeModal();
    }
  });

  // Android Hardware Back Button support
  document.addEventListener('backbutton', (e) => {
    const confirmM = document.getElementById('app-confirm-modal');
    if (confirmM && confirmM.parentNode) {
      e.preventDefault();
      confirmM.parentNode.removeChild(confirmM);
      return;
    }
    if (legalModal && !legalModal.classList.contains('hidden')) {
      e.preventDefault();
      closeLegalModal();
      return;
    }
    if (welcomeModal && !welcomeModal.classList.contains('hidden')) {
      e.preventDefault();
      closeWelcomeModal();
      return;
    }
    if (sidebar && !sidebar.classList.contains('-translate-x-full') && window.innerWidth < 768) {
      e.preventDefault();
      sidebar.classList.add('-translate-x-full');
      if (backdrop) backdrop.classList.add('hidden');
      return;
    }
    if (currentViewId !== 'view-presentation') {
      e.preventDefault();
      switchView('view-presentation', false);
    }
  }, false);

  openWelcomeModal();

  // Mobile Pull-to-Refresh
  const pullIndicator = document.getElementById('pull-refresh-indicator');
  const pullSpinner = document.getElementById('pull-refresh-spinner');
  const pullLabel = document.getElementById('pull-refresh-label');

  let touchStartY = 0;
  let touchStartX = 0;
  let touchStartTime = 0;
  let isPullingToRefresh = false;
  let isRefreshing = false;
  const PULL_THRESHOLD = 75;

  function getScrollTop() {
    const area = document.getElementById('main-scroll-area');
    if (area && typeof area.scrollTop === 'number') {
      return area.scrollTop;
    }
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function handleTouchStart(e) {
    if (isRefreshing || e.touches.length !== 1) return;
    if ((welcomeModal && !welcomeModal.classList.contains('hidden')) ||
        (legalModal && !legalModal.classList.contains('hidden')) ||
        document.getElementById('app-confirm-modal')) {
      isPullingToRefresh = false;
      return;
    }
    if (sidebar && !sidebar.classList.contains('-translate-x-full') && window.innerWidth < 768) {
      isPullingToRefresh = false;
      return;
    }
    if (getScrollTop() <= 2) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchStartTime = Date.now();
      isPullingToRefresh = true;
    } else {
      isPullingToRefresh = false;
    }
  }

  function handleTouchMove(e) {
    if (!isPullingToRefresh || isRefreshing || e.touches.length !== 1) return;
    const deltaY = e.touches[0].clientY - touchStartY;
    const deltaX = Math.abs(e.touches[0].clientX - touchStartX);
    if (getScrollTop() > 2 || deltaX > deltaY) {
      isPullingToRefresh = false;
      if (pullIndicator) pullIndicator.style.transform = 'translateY(-100%)';
      return;
    }
    if (deltaY > 5) {
      const pullProgress = Math.min(deltaY * 0.45, 95);
      if (pullIndicator) pullIndicator.style.transform = `translateY(${pullProgress}px)`;
      if (deltaY >= PULL_THRESHOLD) {
        if (pullLabel) pullLabel.textContent = 'Αφήστε για ανανέωση';
        if (pullSpinner) pullSpinner.style.transform = 'rotate(180deg)';
      } else {
        if (pullLabel) pullLabel.textContent = 'Σύρετε για ανανέωση';
        if (pullSpinner) pullSpinner.style.transform = 'rotate(0deg)';
      }
    }
  }

  function handleTouchEnd(e) {
    if (!isPullingToRefresh || isRefreshing) return;
    isPullingToRefresh = false;
    const touchEndY = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : touchStartY;
    const deltaY = touchEndY - touchStartY;
    const duration = Date.now() - touchStartTime;
    const velocity = deltaY / Math.max(duration, 1);

    if (deltaY >= PULL_THRESHOLD || (deltaY >= 40 && velocity >= 0.45)) {
      isRefreshing = true;
      if (pullIndicator) pullIndicator.style.transform = 'translateY(70px)';
      if (pullLabel) pullLabel.textContent = 'Ανανέωση σελίδας...';
      if (pullSpinner) pullSpinner.classList.add('animate-spin');
      setTimeout(() => window.location.reload(), 350);
    } else if (pullIndicator) {
      pullIndicator.style.transform = 'translateY(-100%)';
    }
  }

  const mainScroll = document.getElementById('main-scroll-area');
  if (mainScroll) {
    mainScroll.addEventListener('touchstart', handleTouchStart, { passive: true });
    mainScroll.addEventListener('touchmove', handleTouchMove, { passive: true });
    mainScroll.addEventListener('touchend', handleTouchEnd, { passive: true });
    mainScroll.addEventListener('touchcancel', handleTouchEnd, { passive: true });
  }

  updateSidebarSavedCount();
});
