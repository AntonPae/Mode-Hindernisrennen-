import { PraktikumManager, PRAKTIKUM_SHIFTS } from './praktikumData.js';

export function createPraktikumController({
  boxEl,
  getPlaceId,
  getNpcName,
  walkToNpc,
  walkToTask,
  onNpcSpeak,
  onPlayerSpeak,
  onWorkTick,
  onCompleted,
  onStatus,
  onToast,
  inlineCard = false
}) {
  let phase = 'idle'; // 'idle' | 'negotiating' | 'active'
  let selectedFocusIdx = 0;
  let selectedShiftId = 'standard';
  let customNote = '';
  let doneSteps = new Set();
  let workingStepId = null;
  let workingSecondsLeft = 0;
  let workingTotalSeconds = 1;
  let workTimer = null;

  function clearWorkTimer() {
    if (workTimer) {
      clearInterval(workTimer);
      workTimer = null;
    }
  }

  function reset() {
    clearWorkTimer();
    phase = 'idle';
    selectedFocusIdx = 0;
    selectedShiftId = 'standard';
    customNote = '';
    doneSteps = new Set();
    workingStepId = null;
    workingSecondsLeft = 0;
    workingTotalSeconds = 1;
    render();
  }

  function getActiveShift() {
    return PRAKTIKUM_SHIFTS.find((s) => s.id === selectedShiftId) || PRAKTIKUM_SHIFTS[1];
  }

  function applyPhraseHints(phrase = '') {
    const q = String(phrase || '').toLowerCase();
    const spec = PraktikumManager.getSpec(getPlaceId());
    if (!spec) return;
    if (/(kurz|schnell|klein|schnupper)/i.test(q)) selectedShiftId = 'short';
    else if (/(lang|groß|profi|ganz|viel)/i.test(q)) selectedShiftId = 'pro';

    if (Array.isArray(spec.focusOptions)) {
      const idx = spec.focusOptions.findIndex((opt) => {
        const words = opt.toLowerCase().split(/[^a-zäöüß]+/).filter((w) => w.length >= 4);
        return words.some((w) => q.includes(w));
      });
      if (idx >= 0) selectedFocusIdx = idx;
    }
  }

  function beginNegotiation(phrase = '') {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec) return;
    const cd = PraktikumManager.getCooldownRemainingSec(placeId);
    if (cd > 0) {
      const msg = `Gerade war erst ein Praktikum — in ${cd}s wieder!`;
      if (onNpcSpeak) onNpcSpeak(msg, 140);
      if (onToast) onToast(`⏳ In ${cd} Sekunden könnt ihr das nächste ${spec.placeLabel} absprechen!`, 'info');
      render();
      return;
    }
    if (phase === 'active') {
      if (onToast) onToast('💼 Dein abgesprochenes Praktikum läuft schon!', 'info');
      return;
    }
    applyPhraseHints(phrase);
    phase = 'negotiating';
    if (onPlayerSpeak) onPlayerSpeak('Können wir ein Praktikum absprechen? 💼', 135);
    if (onNpcSpeak) onNpcSpeak(spec.npcAskLine, 190);
    if (onStatus) onStatus(`💬 Sprich mit ${getNpcName ? getNpcName() : spec.npcShort} deinen Schwerpunkt & die Dauer ab!`);
    render();
  }

  function confirmAgreement() {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec) return;
    const shift = getActiveShift();
    const focusLabel = (spec.focusOptions && spec.focusOptions[selectedFocusIdx]) || '';
    phase = 'active';
    doneSteps = new Set();
    workingStepId = null;
    const notePart = customNote.trim() ? ` („${customNote.trim()}“)` : '';
    if (onPlayerSpeak) onPlayerSpeak(`Abgemacht: ${focusLabel} – ${shift.label}!${notePart}`, 155);
    if (onNpcSpeak) onNpcSpeak(`${shift.npcReply} ${spec.npcApprove}`, 200);
    if (onStatus) onStatus(`🤝 Abgesprochen! Erledige jetzt nacheinander deine 3 Praktikums-Aufgaben (mit echter Arbeitszeit).`);
    render();
  }

  function startStepWork(stepId) {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec || phase !== 'active' || workingStepId) return;
    const step = spec.steps.find((s) => s.id === stepId);
    if (!step || doneSteps.has(stepId)) return;

    const shift = getActiveShift();
    const totalSec = shift.stepSeconds || 7;
    const stepIndex = spec.steps.findIndex((s) => s.id === stepId);

    const beginTimer = () => {
      if (phase !== 'active') return;
      clearWorkTimer();
      workingStepId = step.id;
      workingTotalSeconds = totalSec;
      workingSecondsLeft = totalSec;
      if (onPlayerSpeak) onPlayerSpeak(step.workingText, totalSec * 60);
      if (onWorkTick) onWorkTick(step, stepIndex);
      if (onStatus) onStatus(`⏳ Bei der Arbeit: ${step.workingText} (noch ${workingSecondsLeft}s)`);
      render();

      workTimer = setInterval(() => {
        if (phase !== 'active') {
          clearWorkTimer();
          return;
        }
        workingSecondsLeft -= 1;
        if (onWorkTick) onWorkTick(step, stepIndex);

        if (workingSecondsLeft <= 0) {
          clearWorkTimer();
          workingStepId = null;
          doneSteps.add(step.id);
          if (onNpcSpeak) onNpcSpeak(step.doneText, 145);

          if (doneSteps.size >= spec.steps.length) {
            const focusLabel = (spec.focusOptions && spec.focusOptions[selectedFocusIdx]) || '';
            const res = PraktikumManager.completePraktikum(placeId, {
              shiftId: selectedShiftId,
              focusLabel
            });
            phase = 'idle';
            doneSteps = new Set();
            if (onCompleted) onCompleted(res, spec);
          } else {
            if (onStatus) onStatus(`✅ Geschafft! Noch ${spec.steps.length - doneSteps.size} Aufgabe(n) aus eurer Absprache.`);
          }
        } else if (onStatus) {
          onStatus(`⏳ ${step.workingText} (noch ${workingSecondsLeft}s)`);
        }
        render();
      }, 1000);
    };

    if (walkToTask) {
      walkToTask(stepIndex, step, beginTimer);
    } else {
      beginTimer();
    }
  }

  function render() {
    if (!boxEl) return;
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec) {
      boxEl.classList.add('hidden');
      boxEl.innerHTML = '';
      return;
    }
    boxEl.classList.remove('hidden');
    const npcDisplay = getNpcName ? getNpcName() : spec.npcShort;
    const cd = PraktikumManager.getCooldownRemainingSec(placeId);
    const shift = getActiveShift();
    const estCoins = Math.round(((spec.rewardWallet || 4) + (spec.rewardBank || 6)) * shift.multiplier);

    if (phase === 'negotiating') {
      const focusList = spec.focusOptions || [];
      boxEl.innerHTML = `
        <div class="praktikum-card is-negotiating">
          <div class="praktikum-head">
            <strong>💬 Praktikum absprechen mit ${npcDisplay}</strong>
            <span>~${estCoins} 🪙 Lohn</span>
          </div>
          <p class="praktikum-desc">„${spec.npcAskLine}“</p>
          <div class="praktikum-neg-group">
            <div class="praktikum-neg-label">1. Wobei möchtest du mithelfen?</div>
            <div class="praktikum-chip-row" data-role="focusRow"></div>
          </div>
          <div class="praktikum-neg-group">
            <div class="praktikum-neg-label">2. Wie lange soll dein Praktikum dauern?</div>
            <div class="praktikum-chip-row" data-role="shiftRow"></div>
          </div>
          <div class="praktikum-neg-group">
            <input type="text" class="event-chat-input" data-role="noteInput" maxlength="70" placeholder="Optionaler Wunsch an ${npcDisplay} (z.B. „Ich arbeite gern sorgfältig“)" value="${customNote.replace(/"/g, '&quot;')}" />
          </div>
          <div class="praktikum-neg-actions">
            <button type="button" class="btn btn-small btn-primary" data-role="confirmBtn">🤝 So abmachen &amp; starten (~${shift.stepSeconds * 3}s)</button>
            <button type="button" class="btn btn-small btn-secondary" data-role="cancelBtn">Später</button>
          </div>
        </div>
      `;

      const focusRow = boxEl.querySelector('[data-role="focusRow"]');
      focusList.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `praktikum-choice-btn${selectedFocusIdx === idx ? ' active' : ''}`;
        b.textContent = opt;
        b.addEventListener('click', () => {
          selectedFocusIdx = idx;
          if (onNpcSpeak) onNpcSpeak(`Prima Idee mit „${opt}“! Und wie lange?`, 130);
          render();
        });
        focusRow.appendChild(b);
      });

      const shiftRow = boxEl.querySelector('[data-role="shiftRow"]');
      PRAKTIKUM_SHIFTS.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        const totalEst = Math.round(((spec.rewardWallet || 4) + (spec.rewardBank || 6)) * s.multiplier);
        b.className = `praktikum-choice-btn${selectedShiftId === s.id ? ' active' : ''}`;
        b.textContent = `${s.label} (${s.durationHint} · ${totalEst} 🪙)`;
        b.addEventListener('click', () => {
          selectedShiftId = s.id;
          if (onNpcSpeak) onNpcSpeak(s.npcReply, 130);
          render();
        });
        shiftRow.appendChild(b);
      });

      const noteInput = boxEl.querySelector('[data-role="noteInput"]');
      if (noteInput) {
        noteInput.addEventListener('input', (e) => {
          customNote = e.target.value || '';
        });
      }

      boxEl.querySelector('[data-role="confirmBtn"]')?.addEventListener('click', confirmAgreement);
      boxEl.querySelector('[data-role="cancelBtn"]')?.addEventListener('click', () => {
        phase = 'idle';
        render();
      });
      return;
    }

    if (phase === 'active') {
      const done = doneSteps.size;
      const focusLabel = (spec.focusOptions && spec.focusOptions[selectedFocusIdx]) || '';
      boxEl.innerHTML = `
        <div class="praktikum-card is-active">
          <div class="praktikum-head">
            <strong>🤝 ${spec.placeLabel}</strong>
            <span>${done} / ${spec.steps.length} · ${shift.label}</span>
          </div>
          ${focusLabel ? `<p class="praktikum-desc">Abgesprochen mit ${npcDisplay}: <strong>${focusLabel}</strong> (${shift.stepSeconds}s pro Aufgabe)</p>` : ''}
          <div class="praktikum-steps-list"></div>
        </div>
      `;
      const list = boxEl.querySelector('.praktikum-steps-list');
      spec.steps.forEach((st) => {
        const isDone = doneSteps.has(st.id);
        const isWorking = workingStepId === st.id;
        if (isWorking) {
          const pct = Math.max(8, Math.min(100, Math.round(((workingTotalSeconds - workingSecondsLeft) / workingTotalSeconds) * 100)));
          const wrap = document.createElement('div');
          wrap.className = 'praktikum-working-box';
          wrap.innerHTML = `
            <div class="praktikum-working-top">
              <span>⏳ ${st.workingText}</span>
              <strong>${workingSecondsLeft}s</strong>
            </div>
            <div class="praktikum-progress-bar">
              <div class="praktikum-progress-fill" style="width:${pct}%"></div>
            </div>
          `;
          list.appendChild(wrap);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `btn btn-small ${isDone ? 'btn-home' : 'btn-primary'}`;
          btn.disabled = isDone || Boolean(workingStepId);
          btn.textContent = isDone
            ? `✅ ${st.label}`
            : workingStepId
              ? `⏳ Erst laufende Aufgabe beenden…`
              : `${st.label} (${shift.stepSeconds}s)`;
          btn.addEventListener('click', () => startStepWork(st.id));
          list.appendChild(btn);
        }
      });
      return;
    }

    // Idle card
    const minCoins = (spec.rewardWallet || 4) + (spec.rewardBank || 6);
    const maxCoins = minCoins * 2;
    boxEl.innerHTML = `
      <div class="praktikum-card${inlineCard ? ' store-praktikum-inline' : ''}">
        <div class="praktikum-head">
          <strong>💼 Praktikum bei ${npcDisplay}</strong>
          <span>${minCoins}–${maxCoins} 🪙</span>
        </div>
        ${inlineCard ? '' : `<p class="praktikum-desc">Sprich mit ${npcDisplay} Aufgaben &amp; Dauer für ein echtes Praktikum ab!</p>`}
        <button type="button" data-role="askBtn" class="btn btn-small ${inlineCard ? 'btn-secondary' : 'btn-primary'}" ${cd > 0 ? 'disabled' : ''}>
          ${cd > 0 ? `⏳ Pause (${cd}s)` : `💬 Praktikum absprechen`}
        </button>
      </div>
    `;
    boxEl.querySelector('[data-role="askBtn"]')?.addEventListener('click', () => {
      if (walkToNpc) {
        walkToNpc(() => beginNegotiation());
      } else {
        beginNegotiation();
      }
    });
  }

  return {
    render,
    reset,
    dispose: clearWorkTimer,
    beginNegotiation,
    isActive: () => phase === 'active' || phase === 'negotiating',
    startPraktikumAsk: (phrase = '') => beginNegotiation(phrase)
  };
}
