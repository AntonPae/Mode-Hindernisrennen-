import { PraktikumManager, PRAKTIKUM_SHIFTS, estimatePraktikumTotalCoins } from './praktikumData.js';

export function createPraktikumController({
  boxEl,
  getPlaceId,
  getNpcName,
  walkToNpc,
  walkToTask,
  onNpcSpeak,
  onPlayerSpeak,
  onWorkTick,
  onTaskCompleted,
  onCompleted,
  onStatus,
  onToast,
  inlineCard = false
}) {
  let phase = 'idle'; // 'idle' | 'negotiating' | 'active' | 'between_days'
  let selectedFocusIdx = 0;
  let selectedShiftId = 'standard';
  let customNote = '';
  let workingStepId = null;
  let workingSecondsLeft = 0;
  let workingTotalSeconds = 1;
  let workTimer = null;
  let restTimer = null;

  function clearTimers() {
    if (workTimer) {
      clearInterval(workTimer);
      workTimer = null;
    }
    if (restTimer) {
      clearInterval(restTimer);
      restTimer = null;
    }
  }

  function syncFromStorage() {
    const placeId = getPlaceId();
    const active = PraktikumManager.getActive(placeId);
    if (!active) {
      if (phase === 'active' || phase === 'between_days') {
        phase = 'idle';
      }
      workingStepId = null;
      return null;
    }
    selectedFocusIdx = active.focusIdx || 0;
    selectedShiftId = active.shiftId || 'standard';
    customNote = active.customNote || '';
    phase = active.phase === 'between_days' ? 'between_days' : 'active';
    return active;
  }

  function ensureRestTimer() {
    const placeId = getPlaceId();
    const rem = PraktikumManager.getBetweenDaysRemainingSec(placeId);
    if (phase === 'between_days' && rem > 0) {
      if (!restTimer) {
        restTimer = setInterval(() => {
          const left = PraktikumManager.getBetweenDaysRemainingSec(getPlaceId());
          render();
          if (left <= 0) {
            clearInterval(restTimer);
            restTimer = null;
          }
        }, 1000);
      }
    } else if (restTimer) {
      clearInterval(restTimer);
      restTimer = null;
    }
  }

  function reset() {
    clearTimers();
    workingStepId = null;
    workingSecondsLeft = 0;
    workingTotalSeconds = 1;
    phase = 'idle';
    const active = syncFromStorage();
    if (!active) {
      selectedFocusIdx = 0;
      selectedShiftId = 'standard';
      customNote = '';
    }
    render();
    ensureRestTimer();
  }

  function getActiveShift() {
    return PRAKTIKUM_SHIFTS.find((s) => s.id === selectedShiftId) || PRAKTIKUM_SHIFTS[1];
  }

  function applyPhraseHints(phrase = '') {
    const q = String(phrase || '').toLowerCase();
    const spec = PraktikumManager.getSpec(getPlaceId());
    if (!spec) return;
    if (/(kurz|schnell|klein|schnupper|2\s*tag)/i.test(q)) selectedShiftId = 'short';
    else if (/(lang|groß|profi|ganz|viel|woche|5\s*tag)/i.test(q)) selectedShiftId = 'pro';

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

    const active = syncFromStorage();
    if (active) {
      render();
      if (onToast) {
        onToast(
          active.phase === 'between_days'
            ? `🌙 Dein ${active.daysTotal}-Tage-Praktikum läuft (Tag ${active.currentDay} geschafft)!`
            : `💼 Dein Praktikum läuft schon (Tag ${active.currentDay}/${active.daysTotal})!`,
          'info'
        );
      }
      return;
    }

    const cd = PraktikumManager.getCooldownRemainingSec(placeId);
    if (cd > 0) {
      const msg = `Gerade war erst ein Praktikum — in ${cd}s wieder!`;
      if (onNpcSpeak) onNpcSpeak(msg, 140);
      if (onToast) onToast(`⏳ In ${cd} Sekunden könnt ihr das nächste ${spec.placeLabel} absprechen!`, 'info');
      render();
      return;
    }

    applyPhraseHints(phrase);
    phase = 'negotiating';
    if (onPlayerSpeak) onPlayerSpeak('Können wir ein mehrtägiges Praktikum absprechen? 💼', 135);
    if (onNpcSpeak) onNpcSpeak(spec.npcAskLine, 190);
    if (onStatus) onStatus(`💬 Sprich mit ${getNpcName ? getNpcName() : spec.npcShort} deinen Schwerpunkt & die Tage ab!`);
    render();
  }

  function confirmAgreement() {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec) return;
    const shift = getActiveShift();
    const focusLabel = (spec.focusOptions && spec.focusOptions[selectedFocusIdx]) || '';

    PraktikumManager.startPraktikum(placeId, {
      shiftId: shift.id,
      focusIdx: selectedFocusIdx,
      focusLabel,
      customNote
    });

    phase = 'active';
    workingStepId = null;
    const notePart = customNote.trim() ? ` („${customNote.trim()}“)` : '';
    if (onPlayerSpeak) onPlayerSpeak(`Abgemacht: ${focusLabel} – ${shift.label}!${notePart}`, 155);
    if (onNpcSpeak) onNpcSpeak(`${shift.npcReply} Los geht’s mit Tag 1/${shift.days}!`, 200);
    if (onStatus) {
      onStatus(`🤝 Abgemacht (${shift.label})! Tag 1/${shift.days}: Erledige deine 3 Aufgaben — jede zahlt sofort Lohn!`);
    }
    render();
  }

  function startNextDayFlow() {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    if (!spec) return;
    const res = PraktikumManager.startNextDay(placeId);
    if (!res.ok) {
      if (onToast && res.waitSec) {
        onToast(`☕ Noch ${res.waitSec}s Pause bis zum nächsten Arbeitstag (oder kurz zu Hause schlafen)!`, 'info');
      }
      render();
      ensureRestTimer();
      return;
    }
    phase = 'active';
    workingStepId = null;
    if (onNpcSpeak) onNpcSpeak(`Guten Morgen! Willkommen zu Tag ${res.active.currentDay}/${res.active.daysTotal}! ☀️`, 165);
    if (onPlayerSpeak) onPlayerSpeak(`Tag ${res.active.currentDay} — ich bin bereit! 💪`, 125);
    if (onStatus) onStatus(`☀️ Tag ${res.active.currentDay}/${res.active.daysTotal} gestartet! Bearbeite deine 3 Aufgaben.`);
    render();
  }

  function startStepWork(stepId) {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    const active = syncFromStorage();
    if (!spec || !active || phase !== 'active' || workingStepId) return;
    const step = spec.steps.find((s) => s.id === stepId);
    const doneSet = new Set(active.doneStepIds || []);
    if (!step || doneSet.has(stepId)) return;

    const shift = PRAKTIKUM_SHIFTS.find((s) => s.id === active.shiftId) || getActiveShift();
    const totalSec = shift.stepSeconds || 8;
    const stepIndex = spec.steps.findIndex((s) => s.id === stepId);

    const beginTimer = () => {
      if (phase !== 'active') return;
      if (workTimer) {
        clearInterval(workTimer);
        workTimer = null;
      }
      workingStepId = step.id;
      workingTotalSeconds = totalSec;
      workingSecondsLeft = totalSec;
      if (onPlayerSpeak) onPlayerSpeak(step.workingText, totalSec * 60);
      if (onWorkTick) onWorkTick(step, stepIndex);
      if (onStatus) onStatus(`⏳ Tag ${active.currentDay}/${active.daysTotal}: ${step.workingText} (noch ${workingSecondsLeft}s)`);
      render();

      workTimer = setInterval(() => {
        if (phase !== 'active') {
          clearInterval(workTimer);
          workTimer = null;
          return;
        }
        workingSecondsLeft -= 1;
        if (onWorkTick) onWorkTick(step, stepIndex);

        if (workingSecondsLeft <= 0) {
          clearInterval(workTimer);
          workTimer = null;
          workingStepId = null;
          const res = PraktikumManager.completeTaskStep(placeId, step.id);
          if (!res.ok) {
            syncFromStorage();
            render();
            return;
          }

          if (onNpcSpeak) {
            onNpcSpeak(
              res.isFinalDay
                ? `Geschafft! Alle ${res.daysTotal} Praktikumstage sind fertig! 🏆`
                : res.isDayCompleted
                  ? `Feierabend für Tag ${res.currentDay}/${res.daysTotal}! Ruh dich kurz aus! 🌙`
                  : `${step.doneText} (+${res.walletGain} 🪙 & +${res.bankGain} 🪙 Bank)`,
              165
            );
          }

          if (res.isFinalDay) {
            phase = 'idle';
            if (onCompleted) onCompleted(res, spec);
          } else if (res.isDayCompleted) {
            phase = 'between_days';
            if (onCompleted) onCompleted(res, spec);
            if (onStatus) {
              onStatus(`🌙 Tag ${res.currentDay}/${res.daysTotal} geschafft (+${res.walletGain} 🪙 & +${res.bankGain} 🪙 Bank)! Kurze Nachtpause bis Tag ${res.currentDay + 1}.`);
            }
            ensureRestTimer();
          } else {
            if (onTaskCompleted) onTaskCompleted(res, step, spec);
            else if (onToast) {
              onToast(`✅ Aufgabe erledigt! +${res.walletGain} 🪙 Bargeld & +${res.bankGain} 🪙 Bank`, 'success');
            }
            if (onStatus) {
              onStatus(`✅ ${step.doneText} (+${res.walletGain} 🪙 / +${res.bankGain} 🪙 Bank) — nächste Aufgabe wartet!`);
            }
          }
          syncFromStorage();
          render();
          ensureRestTimer();
        } else {
          if (onStatus) {
            onStatus(`⏳ Tag ${active.currentDay}/${active.daysTotal}: ${step.workingText} (noch ${workingSecondsLeft}s)`);
          }
          render();
        }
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

    const active = syncFromStorage();
    const npcDisplay = getNpcName ? getNpcName() : spec.npcShort;
    const cd = PraktikumManager.getCooldownRemainingSec(placeId);
    const shift = PRAKTIKUM_SHIFTS.find((s) => s.id === (active?.shiftId || selectedShiftId)) || getActiveShift();
    const estCoins = estimatePraktikumTotalCoins(spec, shift);

    if (phase === 'negotiating' && !active) {
      const focusList = spec.focusOptions || [];
      boxEl.innerHTML = `
        <div class="praktikum-card is-negotiating">
          <div class="praktikum-head">
            <strong>💬 Praktikum absprechen mit ${npcDisplay}</strong>
            <span>~${estCoins} 🪙 Gesamt</span>
          </div>
          <p class="praktikum-desc">„${spec.npcAskLine}“</p>
          <div class="praktikum-neg-group">
            <div class="praktikum-neg-label">1. Wobei möchtest du mithelfen?</div>
            <div class="praktikum-chip-row" data-role="focusRow"></div>
          </div>
          <div class="praktikum-neg-group">
            <div class="praktikum-neg-label">2. Wie viele Tage soll dein Praktikum dauern?</div>
            <div class="praktikum-chip-row" data-role="shiftRow"></div>
          </div>
          <div class="praktikum-neg-group">
            <input type="text" class="event-chat-input" data-role="noteInput" maxlength="70" placeholder="Optionaler Wunsch an ${npcDisplay} (z.B. „Ich arbeite gern sorgfältig“)" value="${customNote.replace(/"/g, '&quot;')}" />
          </div>
          <div class="praktikum-neg-actions">
            <button type="button" class="btn btn-small btn-primary" data-role="confirmBtn">🤝 ${shift.days}-Tage-Praktikum starten!</button>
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
          if (onNpcSpeak) onNpcSpeak(`Prima Idee mit „${opt}“! Wie viele Tage passen dir?`, 130);
          render();
        });
        focusRow.appendChild(b);
      });

      const shiftRow = boxEl.querySelector('[data-role="shiftRow"]');
      PRAKTIKUM_SHIFTS.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        const totalEst = estimatePraktikumTotalCoins(spec, s);
        b.className = `praktikum-choice-btn${selectedShiftId === s.id ? ' active' : ''}`;
        b.textContent = `${s.label} (~${totalEst} 🪙)`;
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

    if (active && active.phase === 'between_days') {
      const waitLeft = PraktikumManager.getBetweenDaysRemainingSec(placeId);
      const nextDay = Math.min(active.daysTotal, (active.currentDay || 1) + 1);
      boxEl.innerHTML = `
        <div class="praktikum-card is-between-days">
          <div class="praktikum-head">
            <strong>🌙 Feierabend! Tag ${active.currentDay} / ${active.daysTotal} geschafft</strong>
            <span>+${active.totalWalletEarned + active.totalBankEarned} 🪙 bisher</span>
          </div>
          <p class="praktikum-desc">
            ${waitLeft > 0
              ? `Kurze Nachtpause bis <strong>Tag ${nextDay}/${active.daysTotal}</strong> (noch <strong>${waitLeft}s</strong> — oder schlaf kurz in deinem Bett zu Hause, dann geht es sofort weiter!).`
              : `☀️ Ein neuer Morgen in Traumstadt! <strong>Tag ${nextDay} von ${active.daysTotal}</strong> wartet auf dich.`}
          </p>
          <div class="praktikum-neg-actions">
            <button type="button" class="btn btn-small btn-primary" data-role="nextDayBtn" ${waitLeft > 0 ? 'disabled' : ''}>
              ${waitLeft > 0 ? `⏳ Nachtpause (${waitLeft}s)…` : `☀️ Tag ${nextDay} starten!`}
            </button>
          </div>
        </div>
      `;
      boxEl.querySelector('[data-role="nextDayBtn"]')?.addEventListener('click', startNextDayFlow);
      return;
    }

    if (active && phase === 'active') {
      const doneSet = new Set(active.doneStepIds || []);
      const done = doneSet.size;
      const focusLabel = active.focusLabel || (spec.focusOptions && spec.focusOptions[selectedFocusIdx]) || '';
      boxEl.innerHTML = `
        <div class="praktikum-card is-active">
          <div class="praktikum-head">
            <strong>🤝 ${spec.placeLabel} · Tag ${active.currentDay}/${active.daysTotal}</strong>
            <span>${done} / ${spec.steps.length} · ${shift.label}</span>
          </div>
          ${focusLabel ? `<p class="praktikum-desc">Schwerpunkt mit ${npcDisplay}: <strong>${focusLabel}</strong> (+${shift.taskWallet} 🪙 &amp; +${shift.taskBank} 🪙 Bank je Aufgabe!)</p>` : ''}
          <div class="praktikum-steps-list"></div>
        </div>
      `;
      const list = boxEl.querySelector('.praktikum-steps-list');
      spec.steps.forEach((st) => {
        const isDone = doneSet.has(st.id);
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
    const minCoins = estimatePraktikumTotalCoins(spec, PRAKTIKUM_SHIFTS[0]);
    const maxCoins = estimatePraktikumTotalCoins(spec, PRAKTIKUM_SHIFTS[2]);
    boxEl.innerHTML = `
      <div class="praktikum-card${inlineCard ? ' store-praktikum-inline' : ''}">
        <div class="praktikum-head">
          <strong>💼 Praktikum bei ${npcDisplay} (2–5 Tage)</strong>
          <span>${minCoins}–${maxCoins} 🪙</span>
        </div>
        ${inlineCard ? '' : `<p class="praktikum-desc">Sprich mit ${npcDisplay} Schwerpunkt &amp; Tage (2, 3 oder 5 Tage) ab — wie im Café gibt’s pro Aufgabe sofort Lohn!</p>`}
        <button type="button" data-role="askBtn" class="btn btn-small ${inlineCard ? 'btn-secondary' : 'btn-primary'}" ${cd > 0 ? 'disabled' : ''}>
          ${cd > 0 ? `⏳ Pause (${cd}s)` : `💬 Praktikum absprechen (mehrere Tage)`}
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
    dispose: clearTimers,
    beginNegotiation,
    isActive: () => phase === 'active' || phase === 'negotiating' || phase === 'between_days',
    startPraktikumAsk: (phrase = '') => beginNegotiation(phrase)
  };
}
