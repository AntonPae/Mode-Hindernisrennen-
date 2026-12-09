import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';
import { HomeManager } from '../home/homeData.js';
import { getPetMeta, PetFollowerController } from '../home/petCompanion.js';
import { SocialManager, askPersonAI, parsePetCommand } from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';
import { MailboxManager } from '../mailbox/mailboxData.js';
import { createPraktikumController } from './praktikumUI.js';

const STATION_META = {
  police: {
    id: 'police',
    npcId: 'officer_paula',
    npcName: 'Kommissarin Paula Blitz',
    shortName: 'Paula',
    icon: '👮‍♀️',
    role: 'Polizistin in Traumstadt',
    title: '🚓 Polizeiwache Traumstadt',
    subtitle: 'Frag nach einem mehrtägigen Polizei-Praktikum oder lass bei offenen Schulden die Polizei entscheiden!',
    wallA: '#eff6ff',
    wallB: '#dbeafe',
    floorA: '#f8fafc',
    floorB: '#e2e8f0',
    accent: '#1d4ed8',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_3', hairColor: '#451a03' },
      clothes: {
        top: { style: 'jacket', color: '#1e3a8a', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#0f172a' },
        shoes: { style: 'boots', color: '#1e293b' }
      }
    }
  },
  fire: {
    id: 'fire',
    npcId: 'chief_max',
    npcName: 'Feuerwehrmann Max Funke',
    shortName: 'Max',
    icon: '👨‍🚒',
    role: 'Brandmeister in Traumstadt',
    title: '🚒 Feuerwehrwache Traumstadt',
    subtitle: 'Schau dir das große Löschfahrzeug an, teste die Sirene & frag nach einem Feuerwehr-Praktikum!',
    wallA: '#fef2f2',
    wallB: '#fee2e2',
    floorA: '#f8fafc',
    floorB: '#fecaca',
    accent: '#dc2626',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#78350f' },
      clothes: {
        top: { style: 'hoodie', color: '#dc2626', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#1e293b' },
        shoes: { style: 'boots', color: '#0f172a' }
      }
    }
  }
};

const FINE_COINS = 5;

function formatJailTime(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')} Min. (${safe}s)` : `${safe}s`;
}

export function setupStationScreen(stateManager) {
  const screenEl = document.getElementById('station-screen');
  const canvas = document.getElementById('stationCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const titleEl = document.getElementById('stationTitleEl');
  const subtitleEl = document.getElementById('stationSubtitleEl');
  const coinsValEl = document.getElementById('stationCoinsVal');
  const levelValEl = document.getElementById('stationLevelVal');
  const toastEl = document.getElementById('stationToast');
  const statusEl = document.getElementById('stationStatusText');

  const modePoliceBtn = document.getElementById('stationModePoliceBtn');
  const modeFireBtn = document.getElementById('stationModeFireBtn');
  const praktikumBoxEl = document.getElementById('stationPraktikumBox');
  const debtBoxEl = document.getElementById('stationDebtBox');

  const walkLeftBtn = document.getElementById('stationWalkLeftBtn');
  const walkRightBtn = document.getElementById('stationWalkRightBtn');
  const walkUpBtn = document.getElementById('stationWalkUpBtn');
  const walkDownBtn = document.getElementById('stationWalkDownBtn');
  const actionBtn = document.getElementById('stationActionBtn');

  const backTownBtn = document.getElementById('stationBackTownBtn');
  const toHomeBtn = document.getElementById('stationToHomeBtn');

  let activeMode = 'police'; // 'police' | 'fire'
  let jailSecondsLeft = 0;
  let jailInterval = null;
  let alarmRingTimer = 0;

  let rafId = null;
  let animFrame = 0;
  let toastTimer = null;

  const player = {
    x: 118,
    y: 332,
    facing: 1,
    targetX: null,
    targetY: null,
    pendingAction: null,
    pose: 'idle',
    poseTimer: 0,
    speechText: '',
    speechTimer: 0
  };

  const officer = {
    x: 265,
    y: 254,
    targetX: 265,
    facing: -1,
    speechText: '',
    speechTimer: 0
  };

  const petFollowers = new PetFollowerController();
  const fxParticles = [];
  const keys = { left: false, right: false, up: false, down: false };
  const holdPad = { left: false, right: false, up: false, down: false };

  function showToast(msg, type = 'info') {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = `shop-toast shop-toast-${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3600);
  }

  function spawnFX(color, x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      fxParticles.push({
        color,
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1.3 - Math.random() * 1.8,
        life: 44
      });
    }
  }

  function getMeta() {
    return STATION_META[activeMode] || STATION_META.police;
  }

  function updateHeaderStats() {
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (levelValEl) levelValEl.textContent = ShopManager.getStats().level;
  }

  function navigateInStation(tx, ty, cb = null) {
    if (jailSecondsLeft > 0) {
      showToast(`🔒 Noch ${jailSecondsLeft} Sekunden in der Gefängniszelle!`, 'warn');
      return;
    }
    player.targetX = Math.max(54, Math.min(790, tx));
    player.targetY = Math.max(255, Math.min(430, ty));
    player.pendingAction = cb;
  }

  const praktikumCtrl = createPraktikumController({
    boxEl: praktikumBoxEl,
    getPlaceId: () => activeMode,
    getNpcName: () => getMeta().shortName,
    walkToNpc: (cb) => {
      navigateInStation(225, 295, () => {
        player.facing = 1;
        cb();
      });
    },
    walkToTask: (stepIndex, _step, cb) => {
      const spots = activeMode === 'police'
        ? [{ x: 454, y: 292 }, { x: 350, y: 310 }, { x: 520, y: 295 }]
        : [{ x: 412, y: 292 }, { x: 540, y: 295 }, { x: 690, y: 295 }];
      const spot = spots[stepIndex % spots.length] || { x: 480, y: 295 };
      navigateInStation(spot.x, spot.y, () => {
        player.pose = 'work';
        player.poseTimer = 26;
        cb();
      });
    },
    onGoOutdoor: (placeId) => {
      stateManager.setState('TOWN', { from: placeId === 'fire' ? 'STATION_FIRE' : 'STATION_POLICE' });
    },
    onNpcSpeak: (msg, dur) => {
      officer.speechText = msg;
      officer.speechTimer = dur;
    },
    onPlayerSpeak: (msg, dur) => {
      player.speechText = msg;
      player.speechTimer = dur;
    },
    onWorkTick: () => {
      player.pose = 'work';
      player.poseTimer = 24;
      if (Math.random() < 0.45) {
        spawnFX(getMeta().accent, player.x, player.y - 34, 4);
      }
    },
    onTaskCompleted: (res) => {
      spawnFX(getMeta().accent, player.x, player.y - 36, 8);
      updateHeaderStats();
      showToast(`✅ Aufgabe erledigt! +${res.walletGain} 🪙 Bargeld & +${res.bankGain} 🪙 Bank`, 'success');
    },
    onCompleted: (res, spec) => {
      spawnFX('#10b981', player.x, player.y - 40, 14);
      updateHeaderStats();
      renderDebtBox();
      const debtNote = res.debtReduced > 0
        ? ` & −${res.debtReduced} 🪙 Schulden abgebaut!`
        : '';
      const msg = res.isFinalDay
        ? `🏆 ${spec.placeLabel} komplett abgeschlossen (${res.daysTotal} Tage)! Abschlussbonus: +${res.walletGain} 🪙 Bargeld & +${res.bankGain} 🪙 Bank${debtNote}`
        : `🌙 Tag ${res.currentDay}/${res.daysTotal} im ${spec.placeLabel} geschafft! +${res.walletGain} 🪙 Bargeld & +${res.bankGain} 🪙 Bank${debtNote}`;
      showToast(msg, 'success');
      if (statusEl) statusEl.textContent = msg;
    },
    onStatus: (msg) => {
      if (statusEl) statusEl.textContent = msg;
    },
    onToast: showToast
  });

  function hasPendingJailVerdict() {
    const info = BankManager.getDebtInfo();
    return info.debt > 0 && info.policeVerdict?.decision === 'jail';
  }

  function finishJailSentence() {
    if (jailInterval) {
      clearInterval(jailInterval);
      jailInterval = null;
    }
    jailSecondsLeft = 0;
    const res = BankManager.serveJailTime();
    MailboxManager.markDebtLettersResolved();
    player.x = 585;
    player.y = 315;
    player.facing = -1;
    officer.speechText = 'Lange Strafe abgesessen! Alles Gute für den Neustart! 🤝';
    officer.speechTimer = 185;
    spawnFX('#10b981', player.x, player.y - 30, 16);
    updateHeaderStats();
    renderDebtBox();
    showToast(`🔓 Wieder frei! Deine ${res.clearedDebt} 🪙 Schulden wurden durch die Gefängniszeit getilgt.`, 'success');
    if (statusEl) statusEl.textContent = '🔓 Entlassen! Deine offenen Schulden sind komplett getilgt.';
  }

  function startJailTicker() {
    if (jailInterval) clearInterval(jailInterval);
    jailInterval = setInterval(() => {
      const jStatus = BankManager.getJailStatus();
      if (!jStatus.inJail) {
        if (jStatus.expiredUnclaimed) {
          finishJailSentence();
        } else {
          clearInterval(jailInterval);
          jailInterval = null;
          jailSecondsLeft = 0;
          renderDebtBox();
        }
        return;
      }
      jailSecondsLeft = jStatus.remainingSec;
      renderDebtBox();
    }, 1000);
  }

  function startJailSentence(durationSec = null) {
    const jStatus = BankManager.getJailStatus();
    if (jStatus.inJail) {
      jailSecondsLeft = jStatus.remainingSec;
      startJailTicker();
      renderDebtBox();
      return;
    }
    const debtInfo = BankManager.getDebtInfo();
    const dur = durationSec || debtInfo.policeVerdict?.jailSeconds || BankManager.calculateJailSeconds(debtInfo.debt, debtInfo.jailCount);
    BankManager.startJailSentence(dur);
    praktikumCtrl.reset();
    jailSecondsLeft = dur;
    player.targetX = null;
    player.targetY = null;
    player.pendingAction = null;
    player.x = 705;
    player.y = 266;
    player.facing = -1;
    officer.speechText = `Ab in die Zelle für ${formatJailTime(dur)} — danach bist du schuldenfrei!`;
    officer.speechTimer = 190;
    player.speechText = `Oh je… ${formatJailTime(dur)} in der Gefängniszelle absitzen!`;
    player.speechTimer = 160;
    spawnFX('#64748b', 705, 230, 12);
    if (statusEl) statusEl.textContent = `🔒 Du sitzt ${formatJailTime(dur)} in der Zelle — danach werden deine Schulden erlassen!`;
    startJailTicker();
    renderDebtBox();
  }

  function renderDebtBox() {
    if (!debtBoxEl) return;
    if (activeMode !== 'police') {
      debtBoxEl.classList.add('hidden');
      debtBoxEl.innerHTML = '';
      return;
    }

    const jStatus = BankManager.getJailStatus();
    if (jStatus.inJail) {
      jailSecondsLeft = jStatus.remainingSec;
      const pct = Math.max(4, Math.min(100, Math.round(((jStatus.totalSec - jStatus.remainingSec) / jStatus.totalSec) * 100)));
      debtBoxEl.classList.remove('hidden');
      debtBoxEl.innerHTML = `
        <div class="station-debt-card is-jail">
          <div class="praktikum-head">
            <strong>🔒 In der Gefängniszelle</strong>
            <span>${formatJailTime(jStatus.remainingSec)}</span>
          </div>
          <p>Du sitzt deine Haftstrafe ab — insgesamt <strong>${formatJailTime(jStatus.totalSec)}</strong>. Danach bist du schuldenfrei!</p>
          <div class="praktikum-progress-bar">
            <div class="praktikum-progress-fill" style="width:${pct}%"></div>
          </div>
          <button type="button" id="jailReadBookBtn" class="btn btn-small btn-secondary">📖 Buch lesen (−3s, alle 15s)</button>
        </div>
      `;
      const readBtn = debtBoxEl.querySelector('#jailReadBookBtn');
      if (readBtn) {
        readBtn.addEventListener('click', () => {
          const bookRes = BankManager.useJailBookCooldown();
          player.speechText = '📖 Spannendes Buch in der Zelle!';
          player.speechTimer = 120;
          if (bookRes.ok) {
            jailSecondsLeft = bookRes.remainingSec;
            showToast(`📖 Etwas gelesen: −3 Sekunden! Noch ${formatJailTime(jailSecondsLeft)}.`, 'info');
          } else if (bookRes.reason === 'cooldown') {
            showToast(`📖 Du blätterst im Buch (Zeit-Bonus wieder in ${bookRes.waitSec}s).`, 'info');
          }
          renderDebtBox();
        });
      }
      return;
    }

    const debtInfo = BankManager.getDebtInfo();
    const debt = debtInfo.debt;

    if (debt <= 0) {
      debtBoxEl.classList.remove('hidden');
      debtBoxEl.innerHTML = `
        <div class="station-debt-card is-clear">
          <strong>✅ Keine offenen Schulden</strong>
          <p>Alles bezahlt! Bei dir liegt aktuell keine Mahnung vor.</p>
        </div>
      `;
      return;
    }

    debtBoxEl.classList.remove('hidden');
    const installment = BankManager.getSuggestedInstallment();
    const totalFine = debt + FINE_COINS;
    const totalFunds = BankManager.getBalance() + ShopManager.getCoins();
    const canCompromise = !debtInfo.compromiseUsedCycle && debtInfo.debtStage < 2;
    const verdict = debtInfo.policeVerdict;

    if (verdict && (verdict.decision === 'pay' || verdict.decision === 'jail')) {
      const isJail = verdict.decision === 'jail';
      debtBoxEl.innerHTML = `
        <div class="station-debt-card">
          <div class="praktikum-head">
            <strong>👮‍♀️ Polizei-Entscheidung</strong>
            <span>${isJail ? '🔒 Gefängnis' : `💸 ${totalFine} 🪙 zahlen`}</span>
          </div>
          <p class="praktikum-desc">${verdict.reason}</p>
          <div class="station-debt-actions">
            ${isJail
              ? `<button type="button" id="stGoJailBtn" class="btn btn-small btn-secondary">🔒 In die Gefängniszelle gehen (${formatJailTime(verdict.jailSeconds)})</button>`
              : `<button type="button" id="stPayFineBtn" class="btn btn-small btn-earn">💸 Geldstrafe &amp; Schulden zahlen (${totalFine} 🪙)</button>`}
          </div>
        </div>
      `;

      const fineBtn = debtBoxEl.querySelector('#stPayFineBtn');
      if (fineBtn) {
        fineBtn.addEventListener('click', () => {
          const res = BankManager.payPoliceFine(FINE_COINS);
          if (!res.ok) {
            showToast(`⚠️ Dir fehlen noch ${res.missing} 🪙 (Bank + Bargeld: ${totalFunds} 🪙). Verdiene Geld oder sprich die Polizei erneut an!`, 'warn');
            return;
          }
          MailboxManager.markDebtLettersResolved();
          officer.speechText = 'Geldstrafe & Schulden komplett beglichen! Danke! ✅';
          officer.speechTimer = 160;
          spawnFX('#10b981', player.x, player.y - 30, 14);
          updateHeaderStats();
          renderDebtBox();
          showToast(`✅ Geldstrafe (${FINE_COINS} 🪙) + ${res.debtCleared} 🪙 Schulden bezahlt!`, 'success');
        });
      }

      const jailBtn = debtBoxEl.querySelector('#stGoJailBtn');
      if (jailBtn) {
        jailBtn.addEventListener('click', () => {
          navigateInStation(620, 285, () => startJailSentence(verdict.jailSeconds));
        });
      }
      return;
    }

    debtBoxEl.innerHTML = `
      <div class="station-debt-card">
        <div class="praktikum-head">
          <strong>⚖️ Schulden-Klärung</strong>
          <span>${debt} 🪙 offen (+${FINE_COINS} 🪙 Strafe)</span>
        </div>
        <p class="praktikum-desc">Laden: <strong>${debtInfo.debtStoreName || 'Stadt-Laden'}</strong> · ${
          canCompromise
            ? 'Du kannst noch einen Kompromiss vorschlagen — sonst entscheidet die Polizei über Geldstrafe oder Gefängnis:'
            : 'Kompromiss ist nicht mehr möglich — die Polizei entscheidet jetzt, ob du zahlen darfst oder ins Gefängnis musst:'
        }</p>
        <div class="station-debt-actions">
          ${canCompromise
            ? `<button type="button" id="stCompRateBtn" class="btn btn-small btn-primary">🤝 Kompromiss: ${installment} 🪙 Rate</button>
               <button type="button" id="stCompPraktBtn" class="btn btn-small btn-home">💼 Kompromiss: Schulden-Praktikum (−8 🪙/Tag)</button>`
            : '<div class="station-compromise-note">⚠️ Keine Kompromiss-Frist mehr — die Polizei trifft jetzt das Urteil!</div>'}
          <button type="button" id="stPoliceDecideBtn" class="btn btn-small btn-earn">👮‍♀️ Polizei entscheiden lassen (Zahlen oder Gefängnis)</button>
        </div>
      </div>
    `;

    const rateBtn = debtBoxEl.querySelector('#stCompRateBtn');
    if (rateBtn) {
      rateBtn.addEventListener('click', () => {
        const res = BankManager.makeCompromise('installment');
        if (!res.ok) {
          showToast(`⚠️ Nicht genug Geld für die ${installment} 🪙 Rate! Dann entscheidet die Polizei.`, 'warn');
          return;
        }
        MailboxManager.markDebtLettersResolved();
        officer.speechText = `Guter Kompromiss! ${res.paid} 🪙 Rate verbucht.`;
        officer.speechTimer = 155;
        updateHeaderStats();
        renderDebtBox();
        showToast(`🤝 Kompromiss geklappt: ${res.paid} 🪙 gezahlt, Rest: ${res.remainingDebt} 🪙.`, 'success');
      });
    }

    const praktBtn = debtBoxEl.querySelector('#stCompPraktBtn');
    if (praktBtn) {
      praktBtn.addEventListener('click', () => {
        const res = BankManager.makeCompromise('praktikum');
        if (!res.ok) {
          showToast('⚠️ Schulden-Praktikum wurde schon genutzt!', 'warn');
          return;
        }
        officer.speechText = 'Abgemacht! Sprechen wir direkt dein mehrtägiges Praktikum ab!';
        officer.speechTimer = 165;
        renderDebtBox();
        praktikumCtrl.beginNegotiation('Schulden-Praktikum');
      });
    }

    const decideBtn = debtBoxEl.querySelector('#stPoliceDecideBtn');
    if (decideBtn) {
      decideBtn.addEventListener('click', () => {
        const res = BankManager.decidePoliceDebtOutcome(FINE_COINS);
        if (!res) return;
        officer.speechText = res.decision === 'jail'
          ? `Urteil: Ab ins Gefängnis für ${formatJailTime(res.jailSeconds)}! 🔒`
          : `Urteil: Du darfst mit ${res.totalDue} 🪙 bezahlen! 💸`;
        officer.speechTimer = 200;
        player.speechText = res.decision === 'jail'
          ? 'Oh nein… die Polizei schickt mich in die Zelle!'
          : 'Puh, ich darf die Geldstrafe bezahlen!';
        player.speechTimer = 150;
        if (statusEl) statusEl.textContent = res.reason;
        renderDebtBox();
      });
    }
  }

  function getTalkTargets() {
    const meta = getMeta();
    const list = [
      {
        id: meta.npcId,
        name: meta.npcName,
        icon: meta.icon,
        role: meta.role,
        type: 'person',
        kind: activeMode === 'police' ? 'police' : 'fire'
      }
    ];
    const rm = SocialManager.getRoommate();
    if (rm) {
      list.push({
        id: rm.id,
        name: rm.name,
        icon: rm.icon,
        role: 'Mitbewohner/in',
        type: 'person',
        kind: 'acquaintance',
        isNewPerson: true
      });
    }
    HomeManager.getCompanionPets().forEach((id) => {
      const pm = getPetMeta(id);
      list.push({ id, type: 'pet', name: pm.name, icon: pm.icon });
    });
    return list;
  }

  const talkPanel = mountTalkPanel({
    mountEl: document.getElementById('stationTalkMount'),
    getTargets: getTalkTargets,
    onTalkPerson: async (target, phrase) => {
      player.speechText = phrase;
      player.speechTimer = 135;

      // Direct Praktikum detection!
      if (/praktikum|aushelfen|mitarbeiten|mithelfen|helfen/i.test(phrase) && target.id === getMeta().npcId) {
        praktikumCtrl.beginNegotiation(phrase);
      }

      if (target.id === getMeta().npcId) {
        officer.speechText = '💭 …';
        officer.speechTimer = 90;
      }
      const res = await askPersonAI(target, phrase, {
        scene: activeMode === 'police' ? 'police_station' : 'fire_station'
      });
      if (!res.ok) {
        talkPanel.refresh(`⚠️ ${target.name} konnte nicht antworten (${res.error})`);
        return;
      }
      if (target.id === getMeta().npcId) {
        officer.speechText = res.bubble;
        officer.speechTimer = 175;
      }
      talkPanel.refresh(`${target.icon} ${target.name}: „${res.reply}“`);
      if (statusEl) statusEl.textContent = `💬 ${target.name}: „${res.reply}“`;
    },
    onCommandPet: (target, payload) => {
      const meta = getPetMeta(target.id);
      const parsed = payload.commandId
        ? { command: payload.commandId, speech: `${payload.text} 🐾`, reply: `${target.name} hört brav zu!` }
        : parsePetCommand(payload.text, meta);
      player.speechText = `${target.name}: ${payload.text}`;
      player.speechTimer = 110;
      petFollowers.issueCommand(target.id, parsed.command, parsed.speech, { x: player.x, y: player.y });
      talkPanel.refresh(`🐾 ${parsed.reply}`);
    }
  });

  function switchStationMode(mode) {
    if (jailSecondsLeft > 0) {
      showToast(`🔒 Erst noch ${jailSecondsLeft}s in der Zelle absitzen!`, 'warn');
      return;
    }
    activeMode = mode === 'fire' ? 'fire' : 'police';
    praktikumCtrl.reset();
    const meta = getMeta();
    if (titleEl) titleEl.textContent = meta.title;
    if (subtitleEl) subtitleEl.textContent = meta.subtitle;
    if (modePoliceBtn) modePoliceBtn.classList.toggle('active', activeMode === 'police');
    if (modeFireBtn) modeFireBtn.classList.toggle('active', activeMode === 'fire');
    officer.speechText = activeMode === 'police'
      ? (BankManager.getDebt() > 0 ? 'Lass uns deine Schulden klären oder ein Praktikum absprechen!' : 'Willkommen auf der Polizeiwache!')
      : 'Hallo! Lust ein Feuerwehr-Praktikum abzusprechen?';
    officer.speechTimer = 145;
    if (statusEl) {
      statusEl.textContent = activeMode === 'police'
        ? 'Willkommen bei der 🚓 Polizei! Sprich ein Praktikum ab oder kläre offene Schulden.'
        : 'Willkommen bei der 🚒 Feuerwehr! Klick aufs Löschfahrzeug oder sprich ein Praktikum ab.';
    }
    praktikumCtrl.render();
    renderDebtBox();
    talkPanel.refresh();
  }

  if (modePoliceBtn) modePoliceBtn.addEventListener('click', () => switchStationMode('police'));
  if (modeFireBtn) modeFireBtn.addEventListener('click', () => switchStationMode('fire'));

  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (jailSecondsLeft > 0) {
        player.speechText = `🔒 Noch ${jailSecondsLeft}s…`;
        player.speechTimer = 80;
        return;
      }
      if (player.x <= 105 && player.y <= 295) {
        stateManager.setState('TOWN', { from: activeMode === 'fire' ? 'STATION_FIRE' : 'STATION_POLICE' });
        return;
      }
      navigateInStation(225, 295, () => {
        player.facing = 1;
        praktikumCtrl.beginNegotiation();
      });
    });
  }

  if (backTownBtn) {
    backTownBtn.addEventListener('click', () => {
      if (jailSecondsLeft > 0) {
        showToast(`🔒 Noch ${formatJailTime(jailSecondsLeft)} in der Zelle — danach bist du wieder frei!`, 'warn');
        return;
      }
      if (activeMode === 'police' && hasPendingJailVerdict()) {
        showToast('🔒 Die Polizei hat Gefängnis angeordnet — geh zuerst rechts in deine Zelle!', 'warn');
        return;
      }
      stateManager.setState('TOWN', { from: activeMode === 'fire' ? 'STATION_FIRE' : 'STATION_POLICE' });
    });
  }

  if (toHomeBtn) {
    toHomeBtn.addEventListener('click', () => {
      if (jailSecondsLeft > 0) {
        showToast(`🔒 Noch ${formatJailTime(jailSecondsLeft)} in der Zelle!`, 'warn');
        return;
      }
      if (activeMode === 'police' && hasPendingJailVerdict()) {
        showToast('🔒 Die Polizei hat Gefängnis angeordnet — geh zuerst in die Zelle!', 'warn');
        return;
      }
      stateManager.setState('HOME', { room: 'living_room' });
    });
  }

  if (canvas) {
    canvas.addEventListener('click', (e) => {
      if (jailSecondsLeft > 0) {
        showToast(`🔒 Noch ${formatJailTime(jailSecondsLeft)} in der Zelle!`, 'warn');
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

      if (cx <= 95 && cy >= 85 && cy <= 265) {
        if (activeMode === 'police' && hasPendingJailVerdict()) {
          showToast('🔒 Die Polizei hat Gefängnis angeordnet — geh zuerst in die Zelle!', 'warn');
          return;
        }
        navigateInStation(72, 278, () => {
          stateManager.setState('TOWN', { from: activeMode === 'fire' ? 'STATION_FIRE' : 'STATION_POLICE' });
        });
        return;
      }

      if (cx >= 175 && cx <= 345 && cy <= 285) {
        navigateInStation(225, 295, () => {
          player.facing = 1;
          praktikumCtrl.beginNegotiation();
        });
        return;
      }

      if (activeMode === 'fire' && cx >= 430 && cx <= 760 && cy <= 285) {
        navigateInStation(520, 295, () => {
          alarmRingTimer = 70;
          spawnFX('#f59e0b', 580, 120, 12);
          showToast('🚨 Tatütata! Du schaust dir das Feuerwehrauto an!', 'info');
        });
        return;
      }

      if (activeMode === 'police' && cx >= 595 && cy <= 300) {
        if (BankManager.getDebt() > 0) {
          const info = BankManager.getDebtInfo();
          if (info.policeVerdict?.decision === 'jail') {
            navigateInStation(620, 285, () => startJailSentence(info.policeVerdict.jailSeconds));
          } else {
            navigateInStation(620, 285, () => {
              showToast('⚖️ Kläre rechts dein Urteil mit der Polizei!', 'info');
            });
          }
        } else {
          navigateInStation(590, 295, () => {
            showToast('🔒 Die Gefängniszelle ist leer — du hast keine Schulden!', 'info');
          });
        }
        return;
      }

      navigateInStation(cx, cy, null);
    });
  }

  const bindHold = (btn, dir) => {
    if (!btn) return;
    const on = (e) => {
      e.preventDefault();
      if (jailSecondsLeft > 0) return;
      holdPad[dir] = true;
      player.targetX = null;
      player.targetY = null;
      player.pendingAction = null;
    };
    const off = () => { holdPad[dir] = false; };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  };
  bindHold(walkLeftBtn, 'left');
  bindHold(walkRightBtn, 'right');
  bindHold(walkUpBtn, 'up');
  bindHold(walkDownBtn, 'down');

  window.addEventListener('keydown', (e) => {
    if (stateManager.getState() !== 'STATION') return;
    if (jailSecondsLeft > 0) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; player.targetX = null; }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; player.targetX = null; }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; player.targetY = null; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; player.targetY = null; }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  function updateSimulation() {
    if (jailSecondsLeft > 0) {
      player.pose = 'idle';
    } else {
      let mx = 0;
      let my = 0;
      if (keys.left || holdPad.left) mx -= 1;
      if (keys.right || holdPad.right) mx += 1;
      if (keys.up || holdPad.up) my -= 1;
      if (keys.down || holdPad.down) my += 1;

      const speed = 4.6;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        player.x = Math.max(54, Math.min(790, player.x + (mx / len) * speed));
        player.y = Math.max(255, Math.min(430, player.y + (my / len) * speed));
        if (mx !== 0) player.facing = Math.sign(mx);
        player.pose = 'walk';
      } else if (player.targetX !== null && player.targetY !== null) {
        const dx = player.targetX - player.x;
        const dy = player.targetY - player.y;
        const d = Math.hypot(dx, dy);
        if (d <= speed + 1) {
          player.x = player.targetX;
          player.y = player.targetY;
          player.targetX = null;
          player.targetY = null;
          const cb = player.pendingAction;
          player.pendingAction = null;
          if (cb) cb();
        } else {
          if (Math.abs(dx) > 1) player.facing = dx > 0 ? 1 : -1;
          player.x += (dx / d) * speed;
          player.y += (dy / d) * speed;
          player.pose = 'walk';
        }
      } else if (player.poseTimer > 0) {
        player.poseTimer--;
        if (player.poseTimer <= 0) player.pose = 'idle';
      } else {
        player.pose = 'idle';
      }
    }

    if (officer.speechTimer > 0) officer.speechTimer--;
    if (player.speechTimer > 0) player.speechTimer--;
    if (alarmRingTimer > 0) alarmRingTimer--;
  }

  function drawScene() {
    if (!ctx || !canvas) return;
    animFrame++;
    updateSimulation();

    const meta = getMeta();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Wall & Floor
    const wallG = ctx.createLinearGradient(0, 0, 0, 245);
    wallG.addColorStop(0, meta.wallA);
    wallG.addColorStop(1, meta.wallB);
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, w, 245);

    ctx.fillStyle = meta.accent;
    ctx.fillRect(0, 242, w, 5);

    for (let tx = 0; tx < w; tx += 54) {
      for (let ty = 247; ty < h; ty += 44) {
        const even = ((tx / 54) + (ty / 44)) % 2 === 0;
        ctx.fillStyle = even ? meta.floorA : meta.floorB;
        ctx.fillRect(tx, ty, 54, 44);
      }
    }

    // Left Exit Door
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(22, 92, 62, 152, [10, 10, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.roundRect(22, 62, 64, 24, [10]);
    ctx.fill();
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚪 Ausgang', 54, 74);

    // Desk / Info Counter (x: 170..330)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(172, 174, 154, 72, [12]);
    ctx.fill();
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.roundRect(166, 162, 166, 16, [8]);
    ctx.fill();
    ctx.font = '22px sans-serif';
    ctx.fillText(activeMode === 'police' ? '🚓 💼' : '🚒 💼', 248, 212);

    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.roundRect(178, 122, 144, 26, [12]);
    ctx.fill();
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('💼 Schalter & Praktikum', 250, 135);

    if (activeMode === 'police') {
      // Police Evidence & Radio Desk (x: 375..530)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(384, 90, 140, 62, [12]);
      ctx.fill();
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('📻 Notruf & Fundbüro', 454, 114);
      ctx.font = '18px sans-serif';
      ctx.fillText('📋 🔑 🎒', 454, 136);

      // Jail Cell on Right (x: 615..795)
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(615, 72, 185, 198, [10]);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Cell Bed inside Jail
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(710, 216, 80, 32, [6]);
      ctx.fill();

      ctx.fillStyle = jailSecondsLeft > 0 ? '#dc2626' : '#334155';
      ctx.beginPath();
      ctx.roundRect(635, 82, 145, 24, [10]);
      ctx.fill();
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      const cellMins = Math.floor(jailSecondsLeft / 60);
      const cellRem = jailSecondsLeft % 60;
      const cellTimeStr = cellMins > 0 ? `${cellMins}:${String(cellRem).padStart(2, '0')}` : `${jailSecondsLeft}s`;
      ctx.fillText(
        jailSecondsLeft > 0 ? `🔒 ZELLE (${cellTimeStr})` : '🔒 Gefängniszelle',
        707,
        94
      );
    } else {
      // Fire Station Pole + Big Red Fire Engine!
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(408, 30, 10, 212);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(365, 62, 95, 24, [10]);
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#b91c1c';
      ctx.fillText('🔥 Rutschstange', 412, 74);

      // Big Red Fire Engine Truck (x: 475..765)
      const pulse = alarmRingTimer > 0 && Math.floor(animFrame / 6) % 2 === 0;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(475, 134, 285, 92, [16]);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 3;
      ctx.stroke();
      // White stripe + Windshield
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(478, 178, 279, 14);
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(490, 144, 62, 30, [8]);
      ctx.fill();
      // Ladder on roof
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(555, 122, 190, 10);
      // Flashing Blue Siren on Cab
      ctx.fillStyle = pulse ? '#60a5fa' : '#1d4ed8';
      ctx.beginPath();
      ctx.arc(522, 128, 9, 0, Math.PI * 2);
      ctx.fill();
      // Wheels
      [530, 705].forEach((wx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, 232, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(wx, 232, 9, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Officer / Firefighter NPC
    ctx.save();
    ctx.translate(officer.x, officer.y);
    ctx.scale(0.86, 0.86);
    renderCharacter(ctx, 0, 0, meta.config, {
      frame: animFrame,
      pose: 'idle',
      facing: officer.facing
    });
    ctx.restore();

    if (officer.speechTimer > 0 && officer.speechText) {
      drawCanvasSpeechBubble(ctx, officer.x, officer.y - 102, officer.speechText, {
        accent: meta.accent,
        maxX: w - 10
      });
    }

    // Companion Pets
    petFollowers.update(player.x, player.y + 4, player.facing, {
      minX: 44,
      maxX: w - 44,
      minY: 255,
      maxY: 432
    });
    petFollowers.draw(ctx, animFrame, {
      scale: 0.9,
      showLeashes: true,
      anchorX: player.x,
      anchorY: player.y + 4,
      facing: player.facing
    });

    // Player Character
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(0.86, 0.86);
    renderCharacter(ctx, 0, 0, PlayerConfig, {
      frame: animFrame,
      pose: player.pose,
      facing: player.facing
    });
    ctx.restore();

    // Draw Jail Cell Front Bars OVER player when in jail!
    if (activeMode === 'police') {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      for (let bx = 626; bx <= 790; bx += 22) {
        ctx.beginPath();
        ctx.moveTo(bx, 112);
        ctx.lineTo(bx, 270);
        ctx.stroke();
      }
    }

    if (player.speechTimer > 0 && player.speechText) {
      drawCanvasSpeechBubble(ctx, player.x, player.y - 104, player.speechText, {
        accent: '#ec4899',
        maxX: w - 10
      });
    }

    // FX Particles
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / 44);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.life <= 0) fxParticles.splice(i, 1);
    }

    rafId = requestAnimationFrame(drawScene);
  }

  function enterStation(payload = {}) {
    const jStatus = BankManager.getJailStatus();
    if (jStatus.expiredUnclaimed) {
      BankManager.serveJailTime();
      MailboxManager.markDebtLettersResolved();
    }

    activeMode = jStatus.inJail ? 'police' : (payload.stationType === 'fire' ? 'fire' : 'police');
    praktikumCtrl.reset();
    if (toastEl) toastEl.classList.add('hidden');
    updateHeaderStats();

    if (jStatus.inJail) {
      jailSecondsLeft = jStatus.remainingSec;
      player.x = 705;
      player.y = 266;
      player.facing = -1;
      player.targetX = null;
      player.targetY = null;
      player.pendingAction = null;
      player.speechTimer = 0;
      petFollowers.reset(player.x, player.y + 4);
      const meta = STATION_META.police;
      if (titleEl) titleEl.textContent = meta.title;
      if (subtitleEl) subtitleEl.textContent = meta.subtitle;
      if (modePoliceBtn) modePoliceBtn.classList.add('active');
      if (modeFireBtn) modeFireBtn.classList.remove('active');
      officer.speechText = `Du sitzt noch ${formatJailTime(jStatus.remainingSec)} in der Zelle!`;
      officer.speechTimer = 175;
      if (statusEl) statusEl.textContent = `🔒 Du bist noch ${formatJailTime(jStatus.remainingSec)} in der Gefängniszelle!`;
      renderDebtBox();
      praktikumCtrl.render();
      talkPanel.refresh();
      startJailTicker();
    } else {
      jailSecondsLeft = 0;
      player.x = 118;
      player.y = 332;
      player.facing = 1;
      player.targetX = null;
      player.targetY = null;
      player.pendingAction = null;
      player.speechTimer = 0;
      petFollowers.reset(player.x, player.y + 4);
      switchStationMode(activeMode);
    }
    if (screenEl) screenEl.scrollTop = 0;
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(drawScene);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('runner:coins-updated', () => {
    if (stateManager.getState() === 'STATION') {
      updateHeaderStats();
      renderDebtBox();
    }
  });

  stateManager.onStateChange((newState, payload) => {
    if (newState === 'STATION') {
      enterStation(payload || {});
      startLoop();
    } else {
      if (jailInterval) {
        clearInterval(jailInterval);
        jailInterval = null;
      }
      praktikumCtrl.dispose();
      stopLoop();
    }
  });
}
