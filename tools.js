// Ψηφιακά Εργαλεία Ναυαγοσώστη (βάσει Π.Δ. 71/2020)

document.addEventListener('DOMContentLoaded', () => {
  initCoverageCalculator();
  initAgeRenewalChecker();
  initLifeguardChecklist();
});

/* -------------------------------------------------------------
 * 1. Υπολογιστής Ναυαγοσωστικής Κάλυψης Ακτής (Π.Δ. 71/2020)
 * ------------------------------------------------------------- */
function initCoverageCalculator() {
  const lengthInput = document.getElementById('beach-length');
  const calcBtn = document.getElementById('btn-calc-coverage');
  const resultBox = document.getElementById('coverage-calc-result');

  if (!calcBtn || !lengthInput || !resultBox) return;

  const calculate = () => {
    const length = parseFloat(lengthInput.value) || 0;
    if (length <= 0) {
      if (window.showToast) {
        window.showToast('Παρακαλώ εισάγετε έγκυρο μήκος λουτρικής εγκατάστασης σε μέτρα.', 'warning');
      } else {
        alert('Παρακαλώ εισάγετε έγκυρο μήκος λουτρικής εγκατάστασης σε μέτρα.');
      }
      return;
    }

    // Κάθε ναυαγοσώστης ελέγχει ακτίνα 200m εκατέρωθεν του βάθρου (σύνολο έως 400m)
    const lifeguards = Math.ceil(length / 400);
    // Εφόσον απαιτούνται τουλάχιστον 3 ναυαγοσώστες ανά εγκατάσταση, προσλαμβάνεται 1 συντονιστής-επόπτης
    const needsCoordinator = lifeguards >= 3;

    resultBox.classList.remove('hidden');
    resultBox.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center mb-3">
        <div class="bg-white p-3.5 rounded-xl border border-brand-primary-soft shadow-sm">
          <div class="text-xs text-slate-500 font-medium">Απαιτούμενοι Ναυαγοσώστες</div>
          <div class="text-2xl font-black text-brand-primary mt-0.5">${lifeguards}</div>
        </div>
        <div class="bg-white p-3.5 rounded-xl border border-brand-secondary-soft shadow-sm">
          <div class="text-xs text-slate-500 font-medium">Συντονιστής - Επόπτης</div>
          <div class="text-lg font-black ${needsCoordinator ? 'text-brand-secondary' : 'text-slate-700'} mt-1">
            ${needsCoordinator ? '1 Υποχρεωτικά' : 'Δεν απαιτείται'}
          </div>
        </div>
        <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div class="text-xs text-slate-500 font-medium">Ζώνη Ευθύνης / Βάθρο</div>
          <div class="text-lg font-bold text-slate-800 mt-1">200μ. εκατέρωθεν</div>
        </div>
      </div>
      <div class="text-xs text-slate-700 bg-brand-secondary-soft p-3 rounded-xl border border-brand-secondary-soft leading-relaxed">
        <strong>Βάσει Π.Δ. 71/2020:</strong> Για μήκος <strong>${length} μ.</strong> απαιτούνται <strong>${lifeguards}</strong> ${lifeguards === 1 ? 'ναυαγοσώστης' : 'ναυαγοσώστες'} (έως 400μ. ανά βάθρο).
        ${needsCoordinator
          ? 'Επειδή η εγκατάσταση απαιτεί 3 ή περισσότερους ναυαγοσώστες, είναι <strong>υποχρεωτική</strong> η πρόσληψη <strong>1 συντονιστή-επόπτη</strong> (κάτοχος άδειας ≥ 3 ετών) για τη συγκεκριμένη εγκατάσταση.'
          : 'Συντονιστής-επόπτης απαιτείται μόνο όταν μια μεμονωμένη λουτρική εγκατάσταση χρειάζεται 3 ή περισσότερους ναυαγοσώστες (άνω των 800μ.).'}
        Έμπροσθεν κάθε βάθρου διατηρείται με κώνους ελεύθερος διάδρομος <strong>4μ. × 10μ.</strong>
      </div>
    `;
  };

  calcBtn.addEventListener('click', calculate);
}

/* -------------------------------------------------------------
 * 2. Έλεγχος Ηλικιακών Ορίων & Ανανέωσης Άδειας (Π.Δ. 71/2020)
 * ------------------------------------------------------------- */
function initAgeRenewalChecker() {
  const ageInput = document.getElementById('lifeguard-age');
  const checkBtn = document.getElementById('btn-check-age');
  const resultBox = document.getElementById('age-check-result');

  if (!checkBtn || !ageInput || !resultBox) return;

  const evaluate = () => {
    const age = parseInt(ageInput.value, 10);
    if (isNaN(age) || age < 1 || age > 100) {
      if (window.showToast) {
        window.showToast('Παρακαλώ συμπληρώστε μια έγκυρη ηλικία.', 'warning');
      }
      return;
    }

    let badge = '';
    let boxClass = '';
    let text = '';

    if (age < 18) {
      badge = 'ΜΗ ΕΠΙΛΕΞΙΜΟΣ';
      boxClass = 'p-4 rounded-xl border-2 border-rose-400 bg-rose-50 text-rose-900';
      text = `Σε ηλικία <strong>${age} ετών</strong> δεν πληρούται το ελάχιστο όριο. Για την άσκηση του επαγγέλματος απαιτείται η συμπλήρωση του <strong>18ου έτους</strong> (με βάση την ημερομηνία γέννησης).`;
    } else if (age <= 44) {
      badge = 'ΔΙΚΑΙΩΜΑ ΑΠΑΣΧΟΛΗΣΗΣ';
      boxClass = 'p-4 rounded-xl border-2 border-emerald-400 bg-emerald-50 text-emerald-900';
      text = `Σε ηλικία <strong>${age} ετών</strong> έχετε δικαίωμα απασχόλησης ως ναυαγοσώστης (18–60 ετών), εφόσον διαθέτετε άδεια σε ισχύ από τη Λιμενική Αρχή. Από τη συμπλήρωση του 45ου έτους η άδεια ανανεώνεται ανά 2 έτη.`;
    } else if (age <= 55) {
      badge = 'ΑΝΑΝΕΩΣΗ ΑΝΑ 2 ΕΤΗ';
      boxClass = 'p-4 rounded-xl border-2 border-brand-secondary-soft bg-brand-secondary-soft text-slate-900';
      text = `Σε ηλικία <strong>${age} ετών</strong> έχετε δικαίωμα απασχόλησης ως ναυαγοσώστης (έως και 60 ετών). Από το 45ο έως και τη συμπλήρωση του 55ου έτους, η άδεια είναι <strong>διετούς διάρκειας</strong> και ανανεώνεται κατόπιν επιτυχίας στις αθλητικές δοκιμασίες.`;
    } else if (age <= 60) {
      badge = 'ΕΤΗΣΙΑ ΑΝΑΝΕΩΣΗ';
      boxClass = 'p-4 rounded-xl border-2 border-brand-primary-soft bg-brand-primary-soft text-slate-900';
      text = `Σε ηλικία <strong>${age} ετών</strong> έχετε δικαίωμα απασχόλησης ως ναυαγοσώστης (έως και τη συμπλήρωση του 60ού έτους). Από τα 55 έως και τα 60 έτη, η άδεια είναι <strong>ετήσιας διάρκειας</strong> και ανανεώνεται κατόπιν επιτυχίας στις αθλητικές δοκιμασίες.`;
    } else {
      badge = 'ΕΚΤΟΣ ΟΡΙΟΥ ΗΛΙΚΙΑΣ';
      boxClass = 'p-4 rounded-xl border-2 border-rose-400 bg-rose-50 text-rose-900';
      text = `Βάσει Π.Δ. 71/2020, δικαίωμα απασχόλησης ως ναυαγοσώστης έχουν όσοι είναι ηλικίας από <strong>18 έως και 60 ετών</strong>.`;
    }

    resultBox.classList.remove('hidden');
    resultBox.className = boxClass;
    resultBox.innerHTML = `
      <div class="font-extrabold text-sm mb-1">${badge}</div>
      <p class="text-xs leading-relaxed">${text}</p>
    `;
  };

  checkBtn.addEventListener('click', evaluate);
}

/* -------------------------------------------------------------
 * 3. Διαδραστική Checklist Εξοπλισμού & Βάθρου (Π.Δ. 71/2020)
 * ------------------------------------------------------------- */
function initLifeguardChecklist() {
  const container = document.getElementById('checklist-items');
  const resetBtn = document.getElementById('btn-reset-checklist');
  if (!container) return;

  const STORAGE_KEY = 'lifeguard_checklist';

  const checklistItems = [
    { id: 'lg_tower', text: 'Βάθρο ναυαγοσώστη (ύψος > 3μ. από θάλασσα, ≥ 4 τ.μ., κλίμακα ανόδου & κάθισμα)' },
    { id: 'lg_cones', text: 'Κώνοι οριοθέτησης ελεύθερου διαδρόμου 4μ. × 10μ. έμπροσθεν του βάθρου' },
    { id: 'lg_flags', text: 'Σημαίες 80×100 εκ.: Πράσινη, Κίτρινη, Κόκκινη, Πορτοκαλί (Lifeguard) & Κόκκινη (No Lifeguard)' },
    { id: 'lg_signs', text: 'Πινακίδες (GR/EN): ωράριο (10:00–18:00), επεξήγηση σημαιών, τηλέφωνα & ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ / FIRST AID' },
    { id: 'lg_idcard', text: 'Ειδική κάρτα ταυτοποίησης ναυαγοσώστη (όνομα, φωτο, αρ. πρωτ. & Λιμενική Αρχή)' },
    { id: 'lg_gear', text: 'Προσωπικά είδη: πορτοκαλί μαγιό, καπέλο, γυαλιά ηλίου, σφυρίχτρα, τηλεβόας & κινητό τηλέφωνο' },
    { id: 'lg_optics', text: 'Κιάλια μεγέθυνσης τουλάχιστον 7×50 mm' },
    { id: 'lg_buoys', text: 'Δύο (2) πορτοκαλί σημαντήρες με σχοινί μήκους ≥ 50μ. και διαμέτρου ≥ 10mm' },
    { id: 'lg_board', text: 'Σανίδα διάσωσης (rescue board) μήκους ≥ 2,20μ. & ναυαγοσωστικό σωσίβιο (rescue can)' },
    { id: 'lg_dive', text: 'Μάσκα βυθού, βατραχοπέδιλα, καταδυτικό μαχαίρι & αδιάβροχος φακός' },
    { id: 'lg_stretcher', text: 'Πτυσσόμενο φορείο, επιπλέουσα σανίδα ακινητοποίησης με ιμάντες, ακινητοποιητής κεφαλής & αυχενικό κολάρο' },
    { id: 'lg_airway', text: 'Φορητή φιάλη οξυγόνου, ασκός AMBU, Pocket Mask (τύπου Brook) & 6 στοματοφαρυγγικοί Guedel' },
    { id: 'lg_firstaid', text: 'Φορητό φαρμακείο: γάντια (≥10 ζεύγη), tourniquet, θωρακικό επίθεμα, βελόνα αποσυμπίεσης, αδρεναλίνη, γλυκόζη, βρογχοδιασταλτικά κ.ά.' },
    { id: 'lg_report', text: 'Έντυπα αναφοράς συμβάντος (incident report) έτοιμα προς συμπλήρωση' }
  ];

  const getSaved = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  };

  const render = () => {
    const saved = getSaved();
    container.innerHTML = '';
    checklistItems.forEach(item => {
      const isChecked = !!saved[item.id];
      const label = document.createElement('label');
      label.className = `flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${isChecked ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'}`;
      label.innerHTML = `
        <input type="checkbox" id="${item.id}" ${isChecked ? 'checked' : ''} class="mt-0.5 w-5 h-5 rounded border-slate-300 flex-shrink-0">
        <span class="text-xs sm:text-sm select-none leading-snug">${item.text}</span>
      `;
      label.querySelector('input').addEventListener('change', (e) => {
        const cur = getSaved();
        cur[item.id] = e.target.checked;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
        } catch (err) {}
        render();
      });
      container.appendChild(label);
    });
  };

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const clearAction = () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}
        render();
      };
      const msg = 'Θέλετε να επαναφέρετε τη λίστα ελέγχου εξοπλισμού για τη νέα βάρδια;';
      if (window.showConfirmDialog) {
        window.showConfirmDialog(msg, clearAction);
      } else if (confirm(msg)) {
        clearAction();
      }
    });
  }

  render();
}
