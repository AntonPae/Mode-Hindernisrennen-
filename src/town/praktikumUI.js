import { PraktikumManager, PRAKTIKUM_SHIFTS, estimatePraktikumTotalCoins } from './praktikumData.js';

export function createPraktikumController({
  boxEl,
  getPlaceId,
  getNpcName,
  walkToNpc,
  walkToTask,
  onGoOutdoor,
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
  let activeMiniTask = null;
  let restTimer = null;

  function clearTimers() {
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
      activeMiniTask = null;
      return null;
    }
    selectedFocusIdx = active.focusIdx || 0;
    selectedShiftId = active.shiftId || 'standard';
    customNote = active.customNote || '';
    phase = active.phase === 'between_days' ? 'between_days' : 'active';
    if (activeMiniTask && (activeMiniTask.placeId !== placeId || (active.doneStepIds || []).includes(activeMiniTask.stepId))) {
      activeMiniTask = null;
    }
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
    activeMiniTask = null;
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
    activeMiniTask = null;
    const notePart = customNote.trim() ? ` („${customNote.trim()}“)` : '';
    if (onPlayerSpeak) onPlayerSpeak(`Abgemacht: ${focusLabel} – ${shift.label}!${notePart}`, 155);
    if (onNpcSpeak) onNpcSpeak(`${shift.npcReply} Los geht’s mit Tag 1/${shift.days}!`, 200);
    if (onStatus) {
      onStatus(`🤝 Abgemacht (${shift.label})! Tag 1/${shift.days}: Pack drinnen & draußen mit an — jede Aufgabe zahlt sofort Lohn!`);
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
    activeMiniTask = null;
    if (onNpcSpeak) onNpcSpeak(`Guten Morgen! Willkommen zu Tag ${res.active.currentDay}/${res.active.daysTotal}! ☀️`, 165);
    if (onPlayerSpeak) onPlayerSpeak(`Tag ${res.active.currentDay} — ich bin bereit! 💪`, 125);
    if (onStatus) onStatus(`☀️ Tag ${res.active.currentDay}/${res.active.daysTotal} gestartet! Bearbeite deine 3 Aufgaben.`);
    render();
  }

  function finishInteractiveStep(placeId, step, spec) {
    activeMiniTask = null;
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
  }

  function createMiniTaskState(placeId, step, stepIndex, currentDay) {
    const dayIdx = Math.max(0, (currentDay || 1) - 1);
    const base = {
      placeId,
      stepId: step.id,
      stepIndex,
      step,
      hint: ''
    };
    if (step.miniType === 'click_items') {
      return { ...base, doneItems: [] };
    }
    if (step.miniType === 'pump_meter') {
      return { ...base, pct: 0, tickIdx: 0 };
    }
    if (step.miniType === 'exact_weight') {
      const targets = step.targets || [100];
      return {
        ...base,
        targetWeight: targets[dayIdx % targets.length],
        currentWeight: 0
      };
    }
    if (step.miniType === 'cashier_scan') {
      const seqs = step.sequences || [['🍎 Apfel', '🥛 Milch', '🧀 Käse']];
      return {
        ...base,
        targetSeq: seqs[dayIdx % seqs.length],
        seqIndex: 0
      };
    }
    if (step.miniType === 'color_mix') {
      const recipes = step.recipes || [{ title: 'Glanz-Mix', needed: ['🍓 Erdbeer-Rosa', '☀️ Gold-Blond'] }];
      return {
        ...base,
        recipe: recipes[dayIdx % recipes.length],
        pickedBottles: []
      };
    }
    if (step.miniType === 'match_pairs') {
      return {
        ...base,
        pairIndex: 0
      };
    }
    if (step.miniType === 'board_quiz') {
      const quizzes = step.quizzes || [{ prompt: '8 + 7 = ?', options: ['14', '15', '16'], answer: '15' }];
      return {
        ...base,
        wipes: 0,
        wipeGoal: step.wipeGoal || 3,
        quiz: quizzes[dayIdx % quizzes.length]
      };
    }
    return { ...base, pct: 0, tickIdx: 0 };
  }

  function startStepWork(stepId) {
    const placeId = getPlaceId();
    const spec = PraktikumManager.getSpec(placeId);
    const active = syncFromStorage();
    if (!spec || !active || phase !== 'active') return;
    const step = spec.steps.find((s) => s.id === stepId);
    const doneSet = new Set(active.doneStepIds || []);
    if (!step || doneSet.has(stepId)) return;

    const stepIndex = spec.steps.findIndex((s) => s.id === stepId);

    // Outdoor mission in Traumstadt!
    if (step.location === 'town') {
      const actRes = PraktikumManager.activateOutdoorMission(placeId, step.id);
      if (!actRes.ok) {
        if (onToast) onToast('⚠️ Konnte Straßen-Auftrag gerade nicht starten.', 'warn');
        return;
      }
      if (onPlayerSpeak) onPlayerSpeak('Auf nach draußen in die Traumstadt! 🏙️', 120);
      if (onNpcSpeak) onNpcSpeak('Viel Erfolg draußen in Traumstadt! Komm danach wieder rein! 👋', 150);
      if (onStatus) onStatus(`🏙️ Unterwegs in Traumstadt: ${step.workingText}`);
      if (onGoOutdoor) {
        onGoOutdoor(placeId, step);
      }
      return;
    }

    if (activeMiniTask) return;

    const openTask = () => {
      if (phase !== 'active') return;
      activeMiniTask = createMiniTaskState(placeId, step, stepIndex, active.currentDay);
      if (onPlayerSpeak) onPlayerSpeak(step.workingText, 120);
      if (onWorkTick) onWorkTick(step, stepIndex);
      if (onStatus) onStatus(`🛠️ Tag ${active.currentDay}/${active.daysTotal}: ${step.workingText}`);
      render();
    };

    if (walkToTask) {
      walkToTask(stepIndex, step, openTask);
    } else {
      openTask();
    }
  }

  function renderMiniTaskBody(container, task, spec) {
    const step = task.step;
    const placeId = task.placeId;

    const triggerTick = (speechMsg) => {
      if (onWorkTick) onWorkTick(step, task.stepIndex);
      if (speechMsg && onPlayerSpeak) onPlayerSpeak(speechMsg, 85);
    };

    if (step.miniType === 'click_items') {
      const items = step.items || [];
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>🛠️ ${step.miniPrompt || step.workingText}</span>
          <strong>${task.doneItems.length} / ${items.length}</strong>
        </div>
        <div class="praktikum-mini-grid" data-role="miniGrid"></div>
      `;
      const grid = container.querySelector('[data-role="miniGrid"]');
      items.forEach((it) => {
        const done = task.doneItems.includes(it.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `praktikum-mini-btn${done ? ' is-done' : ''}`;
        btn.disabled = done;
        btn.textContent = done ? `✅ ${it.actionText || it.label}` : it.label;
        btn.addEventListener('click', () => {
          if (task.doneItems.includes(it.id)) return;
          task.doneItems.push(it.id);
          triggerTick(it.actionText);
          if (task.doneItems.length >= items.length) {
            finishInteractiveStep(placeId, step, spec);
          } else {
            render();
          }
        });
        grid.appendChild(btn);
      });
      return;
    }

    if (step.miniType === 'pump_meter') {
      const pct = Math.min(100, task.pct || 0);
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>🛠️ ${step.miniPrompt || step.workingText}</span>
          <strong>${pct}%</strong>
        </div>
        <div class="praktikum-progress-bar">
          <div class="praktikum-progress-fill" style="width:${Math.max(6, pct)}%"></div>
        </div>
        <div class="praktikum-neg-actions">
          <button type="button" class="btn btn-small btn-primary" data-role="pumpBtn">${step.btnLabel || '💪 Anpacken (+25%)'}</button>
        </div>
      `;
      container.querySelector('[data-role="pumpBtn"]')?.addEventListener('click', () => {
        task.pct = Math.min(100, (task.pct || 0) + 25);
        const msgs = step.tickMsgs || [];
        const msg = msgs[Math.min(msgs.length - 1, task.tickIdx)] || `${task.pct}% geschafft!`;
        task.tickIdx += 1;
        triggerTick(msg);
        if (task.pct >= 100) {
          finishInteractiveStep(placeId, step, spec);
        } else {
          render();
        }
      });
      return;
    }

    if (step.miniType === 'exact_weight') {
      const cur = task.currentWeight || 0;
      const target = task.targetWeight || 100;
      const unit = step.unit || 'g';
      const isOver = cur > target;
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>⚖️ Zielgewicht genau abwiegen: <strong>${target}${unit}</strong></span>
          <strong>${cur}${unit} / ${target}${unit}</strong>
        </div>
        ${isOver
          ? '<p class="praktikum-mini-hint is-warn">⚠️ Zu viel auf der Waage! Kurz Schale leeren und neu abwiegen.</p>'
          : (task.hint ? `<p class="praktikum-mini-hint">${task.hint}</p>` : '')}
        <div class="praktikum-mini-grid" data-role="weightGrid"></div>
      `;
      const grid = container.querySelector('[data-role="weightGrid"]');
      (step.increments || [10, 25, 50]).forEach((inc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'praktikum-mini-btn';
        btn.disabled = isOver;
        btn.textContent = `+${inc}${unit} abfüllen`;
        btn.addEventListener('click', () => {
          task.currentWeight += inc;
          task.hint = `+${inc}${unit} in die Tüte gefüllt!`;
          triggerTick(`${task.currentWeight}${unit}! ⚖️`);
          if (task.currentWeight === target) {
            finishInteractiveStep(placeId, step, spec);
          } else {
            render();
          }
        });
        grid.appendChild(btn);
      });
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'praktikum-mini-btn';
      resetBtn.textContent = '🔄 Schale leeren';
      resetBtn.addEventListener('click', () => {
        task.currentWeight = 0;
        task.hint = 'Waage wieder auf 0g — auf ein Neues!';
        render();
      });
      grid.appendChild(resetBtn);
      return;
    }

    if (step.miniType === 'cashier_scan') {
      const seq = task.targetSeq || [];
      const nextNeeded = seq[task.seqIndex];
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>💳 ${step.miniPrompt || 'Kassenscanner'}</span>
          <strong>${task.seqIndex} / ${seq.length}</strong>
        </div>
        <div class="praktikum-seq-row">
          ${seq.map((lbl, idx) => `
            <span class="praktikum-seq-pill${idx < task.seqIndex ? ' is-done' : idx === task.seqIndex ? ' is-next' : ''}">
              ${idx < task.seqIndex ? '✅ ' : idx === task.seqIndex ? '👉 ' : ''}${lbl}
            </span>
          `).join('')}
        </div>
        ${task.hint ? `<p class="praktikum-mini-hint">${task.hint}</p>` : ''}
        <div class="praktikum-mini-grid" data-role="scanGrid"></div>
      `;
      const grid = container.querySelector('[data-role="scanGrid"]');
      (step.buttons || seq).forEach((itemLabel) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'praktikum-mini-btn';
        btn.textContent = itemLabel;
        btn.addEventListener('click', () => {
          if (itemLabel === nextNeeded) {
            task.seqIndex += 1;
            task.hint = `Beep! ${itemLabel} gescannt!`;
            triggerTick(`Beep! ${itemLabel}! 💳`);
            if (task.seqIndex >= seq.length) {
              finishInteractiveStep(placeId, step, spec);
            } else {
              render();
            }
          } else {
            task.hint = `⚠️ Als Nächstes liegt „${nextNeeded}“ auf dem Band!`;
            render();
          }
        });
        grid.appendChild(btn);
      });
      return;
    }

    if (step.miniType === 'color_mix') {
      const recipe = task.recipe;
      const needed = recipe?.needed || [];
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>🎨 Rezept „${recipe?.title || 'Farb-Mix'}“: ${needed.join(' + ')}</span>
          <strong>${task.pickedBottles.length} / ${needed.length}</strong>
        </div>
        ${task.hint ? `<p class="praktikum-mini-hint">${task.hint}</p>` : ''}
        <div class="praktikum-mini-grid" data-role="bottleGrid"></div>
      `;
      const grid = container.querySelector('[data-role="bottleGrid"]');
      (step.bottles || needed).forEach((bottle) => {
        const picked = task.pickedBottles.includes(bottle);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `praktikum-mini-btn${picked ? ' is-done' : ''}`;
        btn.disabled = picked;
        btn.textContent = picked ? `✅ ${bottle}` : bottle;
        btn.addEventListener('click', () => {
          if (needed.includes(bottle)) {
            if (!task.pickedBottles.includes(bottle)) {
              task.pickedBottles.push(bottle);
            }
            task.hint = `${bottle} in die Farbschale gemischt!`;
            triggerTick(`${bottle} gemischt! 🎨`);
            if (task.pickedBottles.length >= needed.length) {
              finishInteractiveStep(placeId, step, spec);
            } else {
              render();
            }
          } else {
            task.hint = `⚠️ „${bottle}“ gehört nicht ins Rezept „${recipe?.title}“!`;
            render();
          }
        });
        grid.appendChild(btn);
      });
      return;
    }

    if (step.miniType === 'match_pairs') {
      const pairs = step.pairs || [];
      const curPair = pairs[task.pairIndex] || pairs[0];
      container.innerHTML = `
        <div class="praktikum-working-top">
          <span>📋 ${step.miniPrompt || 'Wohin gehört das?'}</span>
          <strong>${task.pairIndex + 1} / ${pairs.length}</strong>
        </div>
        <div class="praktikum-match-item">Wohin gehört: <strong>${curPair.item}</strong>?</div>
        ${task.hint ? `<p class="praktikum-mini-hint">${task.hint}</p>` : ''}
        <div class="praktikum-mini-grid" data-role="matchGrid"></div>
      `;
      const grid = container.querySelector('[data-role="matchGrid"]');
      (curPair.options || []).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'praktikum-mini-btn';
        btn.textContent = opt;
        btn.addEventListener('click', () => {
          if (opt === curPair.answer) {
            task.pairIndex += 1;
            task.hint = '';
            triggerTick(`${curPair.item} → ${opt}! ✅`);
            if (task.pairIndex >= pairs.length) {
              finishInteractiveStep(placeId, step, spec);
            } else {
              render();
            }
          } else {
            task.hint = `⚠️ Nicht ganz — schau noch mal genau für ${curPair.item}!`;
            render();
          }
        });
        grid.appendChild(btn);
      });
      return;
    }

    if (step.miniType === 'board_quiz') {
      const wipingDone = task.wipes >= task.wipeGoal;
      const pct = Math.min(100, Math.round((task.wipes / task.wipeGoal) * 100));
      if (!wipingDone) {
        container.innerHTML = `
          <div class="praktikum-working-top">
            <span>🧽 Schritt 1: Tafel sauber wischen</span>
            <strong>${task.wipes} / ${task.wipeGoal}</strong>
          </div>
          <div class="praktikum-progress-bar">
            <div class="praktikum-progress-fill" style="width:${Math.max(8, pct)}%"></div>
          </div>
          <div class="praktikum-neg-actions">
            <button type="button" class="btn btn-small btn-primary" data-role="wipeBtn">🧽 Tafel abwischen</button>
          </div>
        `;
        container.querySelector('[data-role="wipeBtn"]')?.addEventListener('click', () => {
          task.wipes += 1;
          triggerTick(task.wipes >= task.wipeGoal ? 'Tafel blitzblank! Jetzt die Aufgabe! ✏️' : 'Wisch, wisch… 🧽');
          render();
        });
      } else {
        const q = task.quiz;
        container.innerHTML = `
          <div class="praktikum-working-top">
            <span>✏️ Schritt 2: Tafel-Aufgabe anschreiben</span>
            <strong>Fast geschafft!</strong>
          </div>
          <div class="praktikum-match-item">${q.prompt}</div>
          ${task.hint ? `<p class="praktikum-mini-hint">${task.hint}</p>` : ''}
          <div class="praktikum-mini-grid" data-role="quizGrid"></div>
        `;
        const grid = container.querySelector('[data-role="quizGrid"]');
        (q.options || []).forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'praktikum-mini-btn';
          btn.textContent = `✏️ ${opt}`;
          btn.addEventListener('click', () => {
            if (opt === q.answer) {
              triggerTick(`${q.answer} angeschrieben! 🌟`);
              finishInteractiveStep(placeId, step, spec);
            } else {
              task.hint = '⚠️ Rechne noch einmal in Ruhe nach!';
              render();
            }
          });
          grid.appendChild(btn);
        });
      }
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
    const outdoorMission = PraktikumManager.getActiveOutdoorMission();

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
            <input type="text" class="event-chat-input" data-role="noteInput" maxlength="70" placeholder="Optionaler Wunsch an ${npcDisplay} (z.B. „Ich arbeite gern draußen“)" value="${customNote.replace(/"/g, '&quot;')}" />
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
        const isMiniOpen = activeMiniTask && activeMiniTask.stepId === st.id;
        const isOutdoorRunning = st.location === 'town' && outdoorMission?.placeId === placeId && outdoorMission?.stepId === st.id;

        if (isMiniOpen) {
          const wrap = document.createElement('div');
          wrap.className = 'praktikum-working-box praktikum-mini-box';
          renderMiniTaskBody(wrap, activeMiniTask, spec);
          list.appendChild(wrap);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          const isOutdoor = st.location === 'town';
          btn.className = `btn btn-small ${isDone ? 'btn-home' : (isOutdoor ? 'btn-town' : 'btn-primary')}`;
          btn.disabled = isDone || Boolean(activeMiniTask);
          if (isDone) {
            btn.textContent = `✅ ${st.label}`;
          } else if (activeMiniTask) {
            btn.textContent = '🛠️ Erst laufende Aufgabe beenden…';
          } else if (isOutdoorRunning) {
            const doneStops = (outdoorMission.stops || []).filter((x) => x.done).length;
            const totalStops = (outdoorMission.stops || []).length;
            btn.textContent = `🏙️ Weiter in Traumstadt (${doneStops}/${totalStops}): ${st.label}`;
          } else if (isOutdoor) {
            btn.textContent = `🏙️ Draußen erledigen: ${st.label}`;
          } else {
            btn.textContent = `🛠️ Selber machen: ${st.label}`;
          }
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
        ${inlineCard ? '' : `<p class="praktikum-desc">Sprich mit ${npcDisplay} Schwerpunkt &amp; Tage (2–5) ab — drinnen aktiv anpacken &amp; draußen in Traumstadt unterwegs!</p>`}
        <button type="button" data-role="askBtn" class="btn btn-small ${inlineCard ? 'btn-secondary' : 'btn-primary'}" ${cd > 0 ? 'disabled' : ''}>
          ${cd > 0 ? `⏳ Pause (${cd}s)` : `💬 Praktikum absprechen (drinnen & draußen)`}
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

  if (typeof window !== 'undefined') {
    window.addEventListener('runner:praktikum-updated', () => {
      render();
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
