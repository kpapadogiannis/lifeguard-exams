// Μηχανή Εξεταστικού Κέντρου & Quiz Ναυαγοσωστικής (Π.Δ. 71/2020)
// Προσομοίωση: 50 ερωτήσεις / 60 λεπτά / Ελάχιστο σκορ επιτυχίας: 47/50 (94%)

class QuizEngine {
  constructor() {
    this.allQuestions = questionsData;
    this.categories = (typeof categoriesData !== 'undefined') ? categoriesData : [];
    this.EXAM_COUNT = (typeof questionsMeta !== 'undefined' && questionsMeta.examQuestionCount) ? questionsMeta.examQuestionCount : 50;
    this.PASS_SCORE = (typeof questionsMeta !== 'undefined' && questionsMeta.examPassScore) ? questionsMeta.examPassScore : 47;
    this.EXAM_MINUTES = (typeof questionsMeta !== 'undefined' && questionsMeta.examDurationMinutes) ? questionsMeta.examDurationMinutes : 60;

    this.STORAGE_SAVED = 'lifeguard_saved_questions';
    this.STORAGE_STATS = 'lifeguard_stats';
    this.STORAGE_HISTORY = 'lifeguard_history';

    this.currentList = [];
    this.currentIndex = 0;
    this.userAnswers = {}; // id -> selected option index
    this.score = 0;
    this.mode = 'exam'; // 'exam', 'study', 'category', 'saved'
    this.selectedCategory = 'all';
    this.timer = null;
    this.examTimeLimit = this.EXAM_MINUTES * 60;
    this.timeRemaining = this.examTimeLimit;
    this.isExamSubmitted = false;
    this.MASTERY_STREAK = 2; // σωστές στη σειρά για αυτόματη αφαίρεση από τις Αποθηκευμένες
    this.showAllStats = false;

    this.initElements();
    this.populateCategorySelect();
    this.bindEvents();
    this.updateSavedCount();
  }

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  initElements() {
    // Buttons & Selectors
    this.btnExamMode = document.getElementById('btn-exam-mode');
    this.btnStudyMode = document.getElementById('btn-study-mode');
    this.btnSavedMode = document.getElementById('btn-saved-mode');
    this.categorySelect = document.getElementById('category-filter');

    // UI containers
    this.quizIntro = document.getElementById('quiz-intro');
    this.quizActive = document.getElementById('quiz-active');
    this.quizResults = document.getElementById('quiz-results');
    this.quizCard = document.getElementById('quiz-question-card');

    // In-quiz elements
    this.badgeMode = document.getElementById('quiz-badge-mode');
    this.badgeCat = document.getElementById('quiz-badge-cat');
    this.timerDisplay = document.getElementById('quiz-timer');
    this.timerContainer = document.getElementById('timer-container');
    this.progressText = document.getElementById('quiz-progress-text');
    this.progressBar = document.getElementById('quiz-progress-bar');
    this.questionText = document.getElementById('quiz-question-text');
    this.optionsList = document.getElementById('quiz-options-list');
    this.feedbackBanner = document.getElementById('quiz-feedback-banner');
    this.btnBookmark = document.getElementById('btn-bookmark-question');

    // Controls
    this.btnPrev = document.getElementById('btn-prev');
    this.btnNext = document.getElementById('btn-next');
    this.btnSubmitExam = document.getElementById('btn-submit-exam');
    this.btnRestart = document.getElementById('btn-restart');
    this.btnReviewAll = document.getElementById('btn-review-all');

    // Results UI
    this.resultScore = document.getElementById('result-score');
    this.resultMax = document.getElementById('result-max');
    this.resultBadge = document.getElementById('result-badge');
    this.resultMessage = document.getElementById('result-message');
    this.resultDetails = document.getElementById('result-details');
    this.savedCountBadge = document.getElementById('saved-questions-count');
  }

  populateCategorySelect() {
    if (!this.categorySelect) return;
    this.categorySelect.innerHTML = '';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.selected = true;
    placeholder.textContent = 'Επιλέξτε Θεματική Ενότητα...';
    this.categorySelect.appendChild(placeholder);

    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = `Όλες οι Ενότητες (${this.allQuestions.length} Ερωτήσεις)`;
    this.categorySelect.appendChild(allOpt);

    this.categories.forEach((cat, idx) => {
      const opt = document.createElement('option');
      opt.value = cat.name;
      opt.textContent = `${idx + 1}. ${cat.name} (${cat.count})`;
      this.categorySelect.appendChild(opt);
    });
  }

  bindEvents() {
    if (this.btnExamMode) {
      this.btnExamMode.addEventListener('click', () => this.startQuiz('exam'));
    }
    if (this.btnStudyMode) {
      this.btnStudyMode.addEventListener('click', () => this.startQuiz('study'));
    }
    if (this.btnSavedMode) {
      this.btnSavedMode.addEventListener('click', () => this.startQuiz('saved'));
    }
    if (this.categorySelect) {
      this.categorySelect.addEventListener('change', (e) => {
        if (!e.target.value) return;
        this.selectedCategory = e.target.value;
        this.startQuiz('category');
      });
    }
    if (this.btnNext) {
      this.btnNext.addEventListener('click', () => this.nextQuestion());
    }
    if (this.btnPrev) {
      this.btnPrev.addEventListener('click', () => this.prevQuestion());
    }
    if (this.btnSubmitExam) {
      this.btnSubmitExam.addEventListener('click', () => {
        const qData = this.currentList[this.currentIndex];
        if (!qData || this.userAnswers[qData.id] === undefined) {
          this.notify('Η απάντηση είναι υποχρεωτική! Παρακαλούμε επιλέξτε μία απάντηση.', 'warning');
          return;
        }
        const unanswered = this.currentList.filter(q => this.userAnswers[q.id] === undefined);
        if (unanswered.length > 0 && this.mode === 'exam') {
          this.notify(`Υπάρχουν ${unanswered.length} αναπάντητες ερωτήσεις. Κάθε απάντηση είναι υποχρεωτική.`, 'warning');
          return;
        }
        const confirmMsg = (this.mode === 'exam')
          ? 'Είστε βέβαιοι ότι θέλετε να ολοκληρώσετε και να υποβάλετε το γραπτό σας;'
          : 'Είστε βέβαιοι ότι θέλετε να ολοκληρώσετε την εξάσκηση;';
        if (window.showConfirmDialog) {
          window.showConfirmDialog(confirmMsg, () => this.finishQuiz());
        } else if (confirm(confirmMsg)) {
          this.finishQuiz();
        }
      });
    }
    if (this.btnRestart) {
      this.btnRestart.addEventListener('click', () => this.resetToIntro());
    }
    if (this.btnReviewAll) {
      this.btnReviewAll.addEventListener('click', () => this.renderReviewMode());
    }
    if (this.btnBookmark) {
      this.btnBookmark.addEventListener('click', () => this.toggleBookmarkCurrent());
    }
  }

  notify(msg, type = 'info', duration = 3500) {
    if (window.showToast) {
      window.showToast(msg, type, duration);
    } else {
      alert(msg);
    }
  }

  // --- Στατιστικά ανά ερώτηση & Ιστορικό Τεστ (LocalStorage) ---
  readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  getStats() {
    return this.readJSON(this.STORAGE_STATS, {});
  }

  recordAnswer(qData, isCorrect) {
    const stats = this.getStats();
    const now = Date.now();
    const s = stats[qData.id] || { right: 0, wrong: 0, streak: 0, last: 0, lastWrong: 0, log: [] };

    if (isCorrect) {
      s.right++;
      s.streak++;
    } else {
      s.wrong++;
      s.streak = 0;
      s.lastWrong = now;
    }
    s.last = now;
    s.log = [...(s.log || []), [now, isCorrect ? 1 : 0]].slice(-10);
    stats[qData.id] = s;
    this.writeJSON(this.STORAGE_STATS, stats);

    if (isCorrect && s.streak >= this.MASTERY_STREAK && this.isQuestionSaved(qData.id)) {
      this.removeSavedQuestion(qData.id);
      return true;
    }
    return false;
  }

  saveHistoryEntry(total) {
    const history = this.readJSON(this.STORAGE_HISTORY, []);
    const isExam = this.mode === 'exam';
    const labels = {
      exam: `Προσομοίωση Εξέτασης (${this.EXAM_COUNT} ερωτήσεις)`,
      study: 'Ελεύθερη Μελέτη (1.000 ερωτήσεις)',
      category: `Θεματική: ${this.selectedCategory}`,
      saved: 'Τεστ Αποθηκευμένων'
    };
    history.unshift({
      ts: Date.now(),
      mode: this.mode,
      label: labels[this.mode] || this.mode,
      score: this.score,
      total: total,
      passed: isExam ? this.score >= this.PASS_SCORE : null
    });
    this.writeJSON(this.STORAGE_HISTORY, history.slice(0, 100));
  }

  formatDate(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleString('el-GR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  toggleStatsAll() {
    this.showAllStats = !this.showAllStats;
    this.renderStats();
  }

  resetStats() {
    const clearAction = () => {
      try {
        localStorage.removeItem(this.STORAGE_STATS);
        localStorage.removeItem(this.STORAGE_HISTORY);
      } catch (e) {}
      this.renderStats();
    };
    const msg = 'Θέλετε να διαγράψετε όλα τα στατιστικά και το ιστορικό τεστ; Οι Αποθηκευμένες ερωτήσεις δεν θα επηρεαστούν.';
    if (window.showConfirmDialog) {
      window.showConfirmDialog(msg, clearAction);
    } else if (confirm(msg)) {
      clearAction();
    }
  }

  renderStats() {
    const summaryEl = document.getElementById('stats-summary');
    const historyEl = document.getElementById('stats-history');
    const questionsEl = document.getElementById('stats-questions');
    if (!summaryEl || !historyEl || !questionsEl) return;

    const stats = this.getStats();
    const history = this.readJSON(this.STORAGE_HISTORY, []);
    const entries = Object.entries(stats);

    const totalRight = entries.reduce((n, [, s]) => n + s.right, 0);
    const totalWrong = entries.reduce((n, [, s]) => n + s.wrong, 0);
    const totalAnswers = totalRight + totalWrong;
    const pct = totalAnswers ? Math.round((totalRight / totalAnswers) * 100) : 0;
    const mastered = entries.filter(([, s]) => s.streak >= this.MASTERY_STREAK).length;

    const card = (label, value, cls) => `
      <div class="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm text-center">
        <div class="text-xs text-slate-500 font-medium">${label}</div>
        <div class="text-xl font-black mt-1 ${cls}">${value}</div>
      </div>`;

    summaryEl.innerHTML =
      card('Συνολικές Απαντήσεις', totalAnswers, 'text-slate-900') +
      card('Ποσοστό Επιτυχίας', pct + '%', 'text-brand-secondary') +
      card('Ερωτήσεις που είδατε', `${entries.length}/${this.allQuestions.length}`, 'text-brand-primary') +
      card('Εμπεδωμένες', mastered, 'text-emerald-600');

    // Ιστορικό τεστ
    if (history.length === 0) {
      historyEl.innerHTML = `<p class="text-sm text-slate-500 italic">Δεν υπάρχει ιστορικό ακόμη. Ολοκληρώστε μια προσομοίωση εξέτασης (${this.EXAM_COUNT} ερωτήσεις, όριο ${this.PASS_SCORE}/${this.EXAM_COUNT}) για να εμφανιστεί εδώ.</p>`;
    } else {
      historyEl.innerHTML = history.slice(0, 20).map(h => {
        let badge;
        if (h.passed === null) {
          const p = h.total ? Math.round((h.score / h.total) * 100) : 0;
          badge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-secondary-soft text-brand-secondary border border-brand-secondary-soft">${p}%</span>`;
        } else if (h.passed) {
          badge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">ΕΠΙΤΥΧΙΑ</span>`;
        } else {
          badge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">ΑΠΟΤΥΧΙΑ</span>`;
        }
        return `
          <div class="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white text-sm">
            <div>
              <div class="font-semibold text-slate-800">${this.escapeHtml(h.label)}</div>
              <div class="text-xs text-slate-500">${this.formatDate(h.ts)}</div>
            </div>
            <div class="flex items-center gap-3 flex-shrink-0">
              <span class="font-extrabold text-slate-900">${h.score}/${h.total}</span>
              ${badge}
            </div>
          </div>`;
      }).join('');
    }

    // Ερωτήσεις με λάθη
    const byId = new Map(this.allQuestions.map(item => [item.id, item]));
    const rows = entries
      .filter(([id, s]) => s.wrong > 0 && byId.has(Number(id)))
      .sort((a, b) => b[1].wrong - a[1].wrong || a[1].streak - b[1].streak);

    if (rows.length === 0) {
      questionsEl.innerHTML = `<p class="text-sm text-slate-500 italic">Δεν έχετε κάνει λάθος σε καμία ερώτηση ακόμη.</p>`;
      return;
    }

    const shown = this.showAllStats ? rows : rows.slice(0, 15);
    questionsEl.innerHTML = shown.map(([id, s]) => {
      const qd = byId.get(Number(id));
      const dots = (s.log || []).map(([t, ok]) =>
        `<span title="${this.formatDate(t)}" class="inline-block w-2.5 h-2.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-rose-500'}"></span>`
      ).join('');
      const savedBadge = this.isQuestionSaved(qd.id)
        ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-primary-soft text-brand-primary border border-brand-primary-soft flex-shrink-0">Αποθηκευμένη</span>`
        : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex-shrink-0">Εμπεδώθηκε</span>`;
      return `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-white text-sm space-y-1.5">
          <div class="flex items-start justify-between gap-3">
            <p class="font-semibold text-slate-800">${this.escapeHtml(qd.q)}</p>
            ${savedBadge}
          </div>
          <div class="text-[11px] font-semibold text-brand-secondary">${this.escapeHtml(qd.cat)}</div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span class="text-emerald-700 font-bold">Σωστές: ${s.right}</span>
            <span class="text-rose-700 font-bold">Λάθος: ${s.wrong}</span>
            <span>Σερί: ${Math.min(s.streak, this.MASTERY_STREAK)}/${this.MASTERY_STREAK}</span>
            <span class="flex items-center gap-1">${dots}</span>
          </div>
          <div class="text-[11px] text-slate-500">
            Τελευταία απάντηση: ${this.formatDate(s.last)} · Τελευταίο λάθος: ${this.formatDate(s.lastWrong)}
          </div>
        </div>`;
    }).join('');

    if (rows.length > 15) {
      questionsEl.innerHTML += `
        <button onclick="quizApp.toggleStatsAll()" class="text-xs text-brand-secondary hover:underline font-bold">
          ${this.showAllStats ? 'Εμφάνιση λιγότερων' : `Εμφάνιση όλων (${rows.length})`}
        </button>`;
    }
  }

  // --- Αποθήκευση Ερωτήσεων (LocalStorage) ---
  getSavedQuestionIds() {
    try {
      const stored = localStorage.getItem(this.STORAGE_SAVED);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  isQuestionSaved(id) {
    return this.getSavedQuestionIds().includes(id);
  }

  saveQuestion(id) {
    try {
      const saved = this.getSavedQuestionIds();
      if (!saved.includes(id)) {
        saved.push(id);
        localStorage.setItem(this.STORAGE_SAVED, JSON.stringify(saved));
      }
      this.updateSavedCount();
      this.updateBookmarkButtonState(id);
    } catch (e) {}
  }

  removeSavedQuestion(id) {
    try {
      const saved = this.getSavedQuestionIds().filter(item => item !== id);
      localStorage.setItem(this.STORAGE_SAVED, JSON.stringify(saved));
      this.updateSavedCount();
      this.updateBookmarkButtonState(id);
    } catch (e) {}
  }

  toggleBookmarkCurrent() {
    const qData = this.currentList[this.currentIndex];
    if (!qData) return;
    if (this.isQuestionSaved(qData.id)) {
      this.removeSavedQuestion(qData.id);
    } else {
      this.saveQuestion(qData.id);
    }
  }

  updateBookmarkButtonState(id) {
    if (!this.btnBookmark) return;
    const isSaved = this.isQuestionSaved(id);
    const floppyIcon = `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>`;
    this.btnBookmark.innerHTML = floppyIcon;
    if (isSaved) {
      this.btnBookmark.title = 'Αποθηκευμένη ερώτηση (κλικ για αφαίρεση)';
      this.btnBookmark.className = 'px-3.5 py-2.5 rounded-xl border btn-bookmark-saved transition-colors shadow-sm cursor-pointer flex items-center justify-center';
    } else {
      this.btnBookmark.title = 'Αποθήκευση ερώτησης';
      this.btnBookmark.className = 'px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors shadow-sm cursor-pointer flex items-center justify-center';
    }
  }

  updateSavedCount() {
    const count = this.getSavedQuestionIds().length;
    if (this.savedCountBadge) {
      this.savedCountBadge.textContent = count;
    }
    const sidebarBadge = document.getElementById('sidebar-saved-badge');
    if (sidebarBadge) {
      sidebarBadge.textContent = count;
    }
    if (this.btnSavedMode) {
      this.btnSavedMode.disabled = (count === 0);
      this.btnSavedMode.classList.toggle('opacity-50', count === 0);
      this.btnSavedMode.classList.toggle('cursor-not-allowed', count === 0);
    }
  }

  // Fisher-Yates shuffle for unbiased random exam selection
  shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // --- Έναρξη Quiz ---
  startQuiz(mode) {
    this.mode = mode;
    this.currentIndex = 0;
    this.userAnswers = {};
    this.score = 0;
    this.isExamSubmitted = false;
    clearInterval(this.timer);

    if (mode === 'exam') {
      this.currentList = this.shuffle(this.allQuestions).slice(0, this.EXAM_COUNT);
      this.timeRemaining = this.examTimeLimit;
      this.startTimer();
      if (this.timerContainer) this.timerContainer.classList.remove('hidden');
      if (this.badgeMode) {
        this.badgeMode.textContent = `Προσομοίωση Εξέτασης (${this.EXAM_COUNT} Ερωτήσεις / ${this.EXAM_MINUTES}')`;
        this.badgeMode.className = 'px-3 py-1 text-xs font-bold rounded-full bg-brand-primary-soft text-brand-primary border border-brand-primary-soft';
      }
    } else if (mode === 'saved') {
      const savedIds = this.getSavedQuestionIds();
      this.currentList = this.allQuestions.filter(q => savedIds.includes(q.id));
      if (this.currentList.length === 0) {
        this.resetToIntro();
        this.notify('Δεν υπάρχουν αποθηκευμένες ερωτήσεις ακόμη! Όταν κάνετε λάθος σε ένα τεστ ή πατάτε αποθήκευση, οι ερωτήσεις συγκεντρώνονται εδώ.', 'info');
        return;
      }
      if (this.timerContainer) this.timerContainer.classList.add('hidden');
      if (this.badgeMode) {
        this.badgeMode.textContent = `Αποθηκευμένες & Λάθη (${this.currentList.length} Ερωτήσεις)`;
        this.badgeMode.className = 'px-3 py-1 text-xs font-bold rounded-full bg-brand-primary-soft text-brand-primary border border-brand-primary-soft';
      }
    } else if (mode === 'category') {
      if (this.selectedCategory === 'all') {
        this.currentList = [...this.allQuestions];
      } else {
        this.currentList = this.allQuestions.filter(q => q.cat === this.selectedCategory);
      }
      if (this.currentList.length === 0) {
        this.notify('Δεν βρέθηκαν ερωτήσεις σε αυτή την ενότητα.', 'warning');
        return;
      }
      if (this.timerContainer) this.timerContainer.classList.add('hidden');
      if (this.badgeMode) {
        const label = this.selectedCategory === 'all' ? 'Όλες οι Ενότητες' : 'Θεματική Εξάσκηση';
        this.badgeMode.textContent = `${label} (${this.currentList.length})`;
        this.badgeMode.className = 'px-3 py-1 text-xs font-bold rounded-full bg-brand-secondary-soft text-brand-secondary border border-brand-secondary-soft';
      }
    } else {
      // Study mode (όλες οι 1.000 ερωτήσεις)
      this.currentList = [...this.allQuestions];
      if (this.timerContainer) this.timerContainer.classList.add('hidden');
      if (this.badgeMode) {
        this.badgeMode.textContent = `Ελεύθερη Μελέτη (${this.allQuestions.length} Ερωτήσεις)`;
        this.badgeMode.className = 'px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200';
      }
    }

    if (this.quizIntro) this.quizIntro.classList.add('hidden');
    if (this.quizResults) this.quizResults.classList.add('hidden');
    if (this.quizActive) this.quizActive.classList.remove('hidden');

    this.renderQuestion();
  }

  startTimer() {
    this.updateTimerDisplay();
    this.timer = setInterval(() => {
      this.timeRemaining--;
      this.updateTimerDisplay();
      if (this.timeRemaining <= 0) {
        clearInterval(this.timer);
        this.notify(`Ο χρόνος εξέτασης (${this.EXAM_MINUTES} λεπτά) εξαντλήθηκε! Το γραπτό σας υποβάλλεται αυτόματα.`, 'error', 4500);
        this.finishQuiz();
      }
    }, 1000);
  }

  updateTimerDisplay() {
    if (!this.timerDisplay) return;
    const minutes = Math.floor(this.timeRemaining / 60);
    const seconds = this.timeRemaining % 60;
    this.timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    if (this.timeRemaining <= 300) {
      this.timerDisplay.classList.add('text-rose-400');
    } else {
      this.timerDisplay.classList.remove('text-rose-400');
    }
  }

  // --- Εμφάνιση Ερώτησης ---
  renderQuestion() {
    const qData = this.currentList[this.currentIndex];
    if (!qData) return;
    const total = this.currentList.length;

    if (this.progressText) {
      this.progressText.textContent = `Ερώτηση ${this.currentIndex + 1} από ${total} (Θέμα #${qData.id})`;
    }
    if (this.progressBar) {
      const percent = ((this.currentIndex + 1) / total) * 100;
      this.progressBar.style.width = `${percent}%`;
    }

    if (this.badgeCat) this.badgeCat.textContent = qData.cat;
    this.updateBookmarkButtonState(qData.id);

    if (this.questionText) this.questionText.textContent = qData.q;

    const selectedAnswer = this.userAnswers[qData.id];
    const isAnswered = selectedAnswer !== undefined;

    this.updateCardBorderAndFeedback(qData, selectedAnswer, isAnswered);

    if (this.optionsList) {
      this.optionsList.innerHTML = '';

      qData.a.forEach((optText, optIdx) => {
        const li = document.createElement('li');
        const letter = String.fromCharCode(913 + optIdx); // Α, Β, Γ

        let liClasses = 'quiz-opt-btn p-4 border-2 rounded-xl transition-all duration-200 flex items-start space-x-3';
        let icon = '';

        if (!isAnswered) {
          liClasses += ' quiz-opt-neutral text-slate-800 bg-white border-slate-200 cursor-pointer shadow-sm';
          icon = `<span class="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700 font-bold text-sm border border-slate-300">${letter}</span>`;
        } else {
          liClasses += ' cursor-default pointer-events-none';
          if (selectedAnswer === optIdx) {
            if (optIdx === qData.c) {
              liClasses += ' text-emerald-950 font-semibold bg-emerald-50 border-emerald-500 shadow-md';
              icon = `<span class="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-emerald-500 text-white font-extrabold text-sm border border-emerald-600 shadow-sm">${letter}</span>`;
            } else {
              liClasses += ' text-rose-950 font-semibold bg-rose-50 border-rose-500 shadow-md';
              icon = `<span class="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-rose-500 text-white font-extrabold text-sm border border-rose-600 shadow-sm">${letter}</span>`;
            }
          } else if (optIdx === qData.c) {
            liClasses += ' text-emerald-950 font-medium bg-emerald-50 border-emerald-500 shadow-sm';
            icon = `<span class="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 font-bold text-sm border border-emerald-300">${letter}</span>`;
          } else {
            liClasses += ' text-slate-400 bg-slate-50 border-slate-200 opacity-60 shadow-none';
            icon = `<span class="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-slate-100 text-slate-400 font-bold text-sm border border-slate-200">${letter}</span>`;
          }
        }

        li.className = liClasses;
        li.innerHTML = `${icon}<span class="flex-1 pt-0.5 leading-relaxed">${this.escapeHtml(optText)}</span>`;

        if (!isAnswered && !this.isExamSubmitted) {
          li.addEventListener('click', () => this.handleOptionSelect(qData, optIdx));
        }
        this.optionsList.appendChild(li);
      });
    }

    if (this.btnPrev) {
      this.btnPrev.disabled = (this.currentIndex === 0);
      this.btnPrev.classList.toggle('opacity-40', this.currentIndex === 0);
    }

    const currentAnswered = (this.userAnswers[qData.id] !== undefined);

    if (this.currentIndex === total - 1) {
      if (this.btnNext) this.btnNext.classList.add('hidden');
      if (this.btnSubmitExam) {
        this.btnSubmitExam.classList.remove('hidden');
        this.btnSubmitExam.textContent = (this.mode === 'exam') ? 'Οριστική Υποβολή Εξέτασης' : 'Ολοκλήρωση Εξάσκησης';
        this.btnSubmitExam.disabled = !currentAnswered;
        this.btnSubmitExam.classList.toggle('opacity-40', !currentAnswered);
        this.btnSubmitExam.classList.toggle('cursor-not-allowed', !currentAnswered);
      }
    } else {
      if (this.btnNext) {
        this.btnNext.classList.remove('hidden');
        this.btnNext.disabled = !currentAnswered;
        this.btnNext.classList.toggle('opacity-40', !currentAnswered);
        this.btnNext.classList.toggle('cursor-not-allowed', !currentAnswered);
      }
      if (this.btnSubmitExam) this.btnSubmitExam.classList.add('hidden');
    }
  }

  updateCardBorderAndFeedback(qData, selectedAnswer, isAnswered) {
    if (!this.quizCard) return;

    if (!isAnswered && !(this.mode === 'exam' && this.isExamSubmitted)) {
      this.quizCard.className = 'bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-300';
      if (this.feedbackBanner) this.feedbackBanner.classList.add('hidden');
      return;
    }

    const isCorrect = (selectedAnswer === qData.c);
    const correctLetter = String.fromCharCode(913 + qData.c);
    const correctText = this.escapeHtml(qData.a[qData.c]);
    const explText = this.escapeHtml(qData.expl);

    if (isCorrect) {
      this.quizCard.className = 'bg-white border-2 border-emerald-500 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-300';
    } else {
      this.quizCard.className = 'bg-white border-2 border-rose-500 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-300';
    }

    if (!this.feedbackBanner) return;

    if (this.mode === 'exam' && !this.isExamSubmitted) {
      this.feedbackBanner.classList.add('hidden');
      return;
    }

    if (isCorrect) {
      this.feedbackBanner.className = 'p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 font-medium text-sm';
      this.feedbackBanner.innerHTML = `
        <div class="font-extrabold text-emerald-900 text-sm">Σωστή Απάντηση!</div>
        <div class="text-xs text-emerald-800 mt-1">${explText}</div>
      `;
      this.feedbackBanner.classList.remove('hidden');
    } else {
      this.feedbackBanner.className = 'p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 font-medium text-sm';
      this.feedbackBanner.innerHTML = `
        <div class="font-extrabold text-rose-900 text-sm">Λάθος Απάντηση!</div>
        <div class="text-xs text-rose-900 mt-1">
          <strong>Ορθή επιλογή (${correctLetter}):</strong> ${correctText}
        </div>
        <div class="text-xs text-slate-700 italic mt-1.5 pt-1.5 border-t border-rose-200">
          <strong>Πηγή / Επεξήγηση:</strong> ${explText}
        </div>
      `;
      this.feedbackBanner.classList.remove('hidden');
    }
  }

  handleOptionSelect(qData, optIdx) {
    if (this.isExamSubmitted) return;
    if (this.userAnswers[qData.id] !== undefined) return;

    this.userAnswers[qData.id] = optIdx;
    const isCorrect = (optIdx === qData.c);
    const mastered = this.recordAnswer(qData, isCorrect);

    if (!isCorrect) {
      this.saveQuestion(qData.id);
    }

    this.renderQuestion();

    if (mastered && this.feedbackBanner && !this.feedbackBanner.classList.contains('hidden')) {
      this.feedbackBanner.insertAdjacentHTML(
        'beforeend',
        `<div class="mt-2 pt-2 border-t border-emerald-200 text-xs font-bold text-emerald-800">Αφαιρέθηκε από τις Αποθηκευμένες (${this.MASTERY_STREAK} σωστές στη σειρά).</div>`
      );
    }
  }

  nextQuestion() {
    const qData = this.currentList[this.currentIndex];
    if (!qData || this.userAnswers[qData.id] === undefined) {
      this.notify('Η απάντηση είναι υποχρεωτική! Παρακαλούμε επιλέξτε μία απάντηση πριν προχωρήσετε.', 'warning');
      return;
    }
    if (this.currentIndex < this.currentList.length - 1) {
      this.currentIndex++;
      this.renderQuestion();
    }
  }

  prevQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.renderQuestion();
    }
  }

  finishQuiz() {
    if (this.isExamSubmitted) return;
    clearInterval(this.timer);
    this.isExamSubmitted = true;

    let correctCount = 0;
    this.currentList.forEach(q => {
      const ans = this.userAnswers[q.id];
      if (ans === q.c) {
        correctCount++;
      } else {
        this.saveQuestion(q.id);
      }
    });

    this.score = correctCount;
    const total = this.currentList.length;
    this.saveHistoryEntry(total);

    if (this.quizActive) this.quizActive.classList.add('hidden');
    if (this.quizResults) this.quizResults.classList.remove('hidden');

    if (this.resultScore) this.resultScore.textContent = this.score;
    if (this.resultMax) this.resultMax.textContent = total;

    if (this.mode === 'exam') {
      const passed = this.score >= this.PASS_SCORE;
      if (passed) {
        this.resultBadge.textContent = 'ΕΠΕΤΥΧΕ (ΕΠΙΤΥΧΙΑ)';
        this.resultBadge.className = 'inline-block px-5 py-2 text-base font-extrabold rounded-full bg-emerald-600 text-white shadow-md';
        this.resultMessage.innerHTML = `Συγχαρητήρια! Πιάσατε το ελάχιστο όριο επιτυχίας <strong>${this.PASS_SCORE}/${this.EXAM_COUNT} (94%)</strong> βάσει Π.Δ. 71/2020. Είστε έτοιμοι για τη θεωρητική εξέταση!`;
      } else {
        this.resultBadge.textContent = 'ΑΠΟΡΡΙΦΘΗΚΕ (ΑΠΟΤΥΧΙΑ)';
        this.resultBadge.className = 'inline-block px-5 py-2 text-base font-extrabold rounded-full bg-rose-600 text-white shadow-md';
        this.resultMessage.innerHTML = `Χρειάζεστε τουλάχιστον <strong>${this.PASS_SCORE} σωστές απαντήσεις στις ${this.EXAM_COUNT} (94%)</strong> για να περάσετε. Τα λάθη σας αποθηκεύτηκαν αυτόματα για στοχευμένη επανάληψη.`;
      }
    } else {
      const percentage = total ? Math.round((this.score / total) * 100) : 0;
      this.resultBadge.textContent = `Σκορ: ${percentage}%`;
      this.resultBadge.className = 'inline-block px-5 py-2 text-base font-extrabold rounded-full bg-brand-secondary text-white shadow-md';
      this.resultMessage.textContent = `Ολοκληρώσατε την εξάσκηση με ${this.score} σωστές στις ${total} ερωτήσεις.`;
    }

    this.renderResultBreakdown();
  }

  renderResultBreakdown() {
    if (!this.resultDetails) return;
    this.resultDetails.innerHTML = '';

    this.currentList.forEach((q, idx) => {
      const userAns = this.userAnswers[q.id];
      const isCorrect = userAns === q.c;

      const item = document.createElement('div');
      item.className = `p-4 rounded-xl border text-sm ${isCorrect ? 'bg-emerald-50 border-emerald-300' : 'bg-rose-50 border-rose-300'}`;

      const userText = userAns !== undefined ? q.a[userAns] : 'Δεν απαντήθηκε';
      const correctText = q.a[q.c];
      const isSaved = this.isQuestionSaved(q.id);

      item.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span class="font-bold text-xs ${isCorrect ? 'text-emerald-800' : 'text-rose-800'}">
            ${isCorrect ? 'Σωστό' : 'Λάθος'} (Ερώτηση ${idx + 1} • Θέμα #${q.id})
          </span>
          <button onclick="quizApp.toggleBookmarkById(${q.id})" class="text-xs px-2.5 py-0.5 rounded font-semibold cursor-pointer ${isSaved ? 'bg-brand-primary text-white' : 'bg-slate-200 text-slate-700'}">
            ${isSaved ? 'Αποθηκευμένη' : 'Αποθήκευση'}
          </button>
        </div>
        <p class="font-semibold text-slate-900 mb-1">${this.escapeHtml(q.q)}</p>
        <p class="text-[11px] font-semibold text-brand-secondary mb-2">${this.escapeHtml(q.cat)}</p>
        <div class="space-y-1 text-xs">
          <p><span class="text-slate-600 font-medium">Η επιλογή σας:</span> <span class="${isCorrect ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}">${this.escapeHtml(userText)}</span></p>
          ${!isCorrect ? `<p><span class="text-emerald-700 font-bold">Ορθή απάντηση:</span> <span class="text-emerald-900 font-bold">${this.escapeHtml(correctText)}</span></p>` : ''}
          <p class="text-slate-600 italic mt-1 pt-1 border-t border-slate-200"><span class="font-semibold not-italic">Πηγή:</span> ${this.escapeHtml(q.expl)}</p>
        </div>
      `;
      this.resultDetails.appendChild(item);
    });
  }

  toggleBookmarkById(id) {
    if (this.isQuestionSaved(id)) {
      this.removeSavedQuestion(id);
    } else {
      this.saveQuestion(id);
    }
    this.renderResultBreakdown();
  }

  renderReviewMode() {
    if (this.quizResults) this.quizResults.classList.add('hidden');
    if (this.quizActive) this.quizActive.classList.remove('hidden');
    this.currentIndex = 0;
    this.renderQuestion();
  }

  resetToIntro() {
    clearInterval(this.timer);
    if (this.quizActive) this.quizActive.classList.add('hidden');
    if (this.quizResults) this.quizResults.classList.add('hidden');
    if (this.quizIntro) this.quizIntro.classList.remove('hidden');
    if (this.quizCard) {
      this.quizCard.className = 'bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-300';
    }
    if (this.categorySelect) {
      this.categorySelect.value = '';
    }
    this.updateSavedCount();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.quizApp = new QuizEngine();
});
