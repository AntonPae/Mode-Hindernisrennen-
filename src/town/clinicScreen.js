import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { HOME_CATALOG, HomeManager } from '../home/homeData.js';
import { drawVectorPet, getPetMeta, PetFollowerController } from '../home/petCompanion.js';
import { drawMountVector } from './transportRenderer.js';
import { SocialManager, askPersonAI, parsePetCommand } from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';

const CLINIC_DOCTORS = {
  human: {
    id: 'doc_clara',
    name: 'Dr. Clara Sonnenschein',
    shortName: 'Dr. Clara',
    icon: '👩‍⚕️',
    role: 'Ärztin für Menschen',
    title: '🏥 Arztpraxis „Dr. Sonnenschein“',
    subtitle: 'Melde dich an der Rezeption an & geh zur Untersuchungsliege – kein Knopfdruck-Zauber!',
    wallA: '#f0f9ff',
    wallB: '#e0f2fe',
    floorA: '#f8fafc',
    floorB: '#e2e8f0',
    accent: '#0284c7',
    stationName: '🛏️ Untersuchungsliege',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_3', hairColor: '#b45309' },
      clothes: {
        top: { style: 'princess_coat', color: '#ffffff', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#0369a1' },
        shoes: { style: 'sneakers', color: '#f8fafc' }
      }
    }
  },
  vet: {
    id: 'vet_ben',
    name: 'Dr. Ben Pfote',
    shortName: 'Dr. Pfote',
    icon: '🩺',
    role: 'Tierarzt für alle Tiere',
    title: '🩺 Tierarztpraxis „Dr. Pfote“',
    subtitle: 'Bring dein Tier zur Anmeldung & dann auf den Behandlungstisch zur liebevollen Untersuchung!',
    wallA: '#ecfdf5',
    wallB: '#d1fae5',
    floorA: '#f8fafc',
    floorB: '#dcfce7',
    accent: '#059669',
    stationName: '🩺 Tier-Behandlungstisch',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#78350f' },
      clothes: {
        top: { style: 'hoodie', color: '#10b981', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#064e3b' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  }
};

const TREATMENT_FEE = 5;

export function setupClinicScreen(stateManager) {
  const clinicScreenEl = document.getElementById('clinic-screen');
  const canvas = document.getElementById('clinicCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const titleEl = document.getElementById('clinicTitleEl');
  const subtitleEl = document.getElementById('clinicSubtitleEl');
  const coinsValEl = document.getElementById('clinicCoinsVal');
  const levelValEl = document.getElementById('clinicLevelVal');
  const toastEl = document.getElementById('clinicToast');
  const statusEl = document.getElementById('clinicStatusText');

  const modeHumanBtn = document.getElementById('clinicModeHumanBtn');
  const modeVetBtn = document.getElementById('clinicModeVetBtn');
  const patientListEl = document.getElementById('clinicPatientList');
  const stepsBoxEl = document.getElementById('clinicStepsBox');

  const walkLeftBtn = document.getElementById('clinicWalkLeftBtn');
  const walkRightBtn = document.getElementById('clinicWalkRightBtn');
  const walkUpBtn = document.getElementById('clinicWalkUpBtn');
  const walkDownBtn = document.getElementById('clinicWalkDownBtn');
  const actionBtn = document.getElementById('clinicActionBtn');

  const backTownBtn = document.getElementById('clinicBackTownBtn');
  const toHomeBtn = document.getElementById('clinicToHomeBtn');

  let activeMode = 'human'; // 'human' | 'vet'
  let selectedHumanPatient = 'player'; // 'player' | 'roommate'
  let selectedAnimalKind = 'pet'; // 'pet' | 'mount'
  let selectedAnimalId = null;

  let visitPhase = 'need_checkin'; // 'need_checkin' | 'step_1' | 'step_2' | 'step_3' | 'done'
  let examAnimTimer = 0;
  let lastDiagnosis = '';

  let rafId = null;
  let animFrame = 0;
  let toastTimer = null;

  const player = {
    x: 115,
    y: 330,
    facing: 1,
    targetX: null,
    targetY: null,
    pendingAction: null,
    pose: 'idle',
    poseTimer: 0,
    speechText: '',
    speechTimer: 0
  };

  const doctor = {
    x: 685,
    y: 258,
    targetX: 685,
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
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -1.2 - Math.random() * 1.8,
        life: 44
      });
    }
  }

  function getDoctorMeta() {
    return CLINIC_DOCTORS[activeMode] || CLINIC_DOCTORS.human;
  }

  function updateHeaderStats() {
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (levelValEl) levelValEl.textContent = ShopManager.getStats().level;
  }

  function resolveInitialPatient(payload = {}) {
    const homeState = HomeManager.getState();
    const rmLife = SocialManager.getRoommateLife();

    if (payload.clinicType === 'vet') {
      activeMode = 'vet';
    } else if (payload.clinicType === 'human') {
      activeMode = 'human';
    } else if (Object.keys(homeState.health?.sickPets || {}).length > 0 && !homeState.health?.playerSick && !rmLife?.sick) {
      activeMode = 'vet';
    } else {
      activeMode = 'human';
    }

    if (payload.patient === 'roommate' && SocialManager.getRoommate()) {
      selectedHumanPatient = 'roommate';
    } else if (rmLife?.sick && !homeState.health?.playerSick) {
      selectedHumanPatient = 'roommate';
    } else {
      selectedHumanPatient = 'player';
    }

    const sickIds = Object.keys(homeState.health?.sickPets || {});
    if (payload.petId) {
      selectedAnimalKind = 'pet';
      selectedAnimalId = payload.petId;
    } else if (sickIds.length > 0) {
      selectedAnimalKind = 'pet';
      selectedAnimalId = sickIds[0];
    } else if ((homeState.owned?.pets || []).length > 0) {
      selectedAnimalKind = 'pet';
      selectedAnimalId = homeState.owned.pets[0];
    } else if ((homeState.owned?.mounts || []).length > 0) {
      selectedAnimalKind = 'mount';
      selectedAnimalId = homeState.owned.mounts[0];
    } else {
      selectedAnimalId = null;
    }
  }

  function resetExamFlow() {
    visitPhase = 'need_checkin';
    examAnimTimer = 0;
    lastDiagnosis = '';
    doctor.targetX = 685;
  }

  function getClinicTalkTargets() {
    const doc = getDoctorMeta();
    const list = [
      {
        id: doc.id,
        name: doc.name,
        icon: doc.icon,
        role: doc.role,
        type: 'person',
        kind: 'doctor'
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
    const companionIds = HomeManager.getCompanionPets();
    companionIds.forEach((id) => {
      const meta = getPetMeta(id);
      list.push({ id, type: 'pet', name: meta.name, icon: meta.icon });
    });
    return list;
  }

  const talkPanel = mountTalkPanel({
    mountEl: document.getElementById('clinicTalkMount'),
    getTargets: getClinicTalkTargets,
    onTalkPerson: async (target, phrase) => {
      player.speechText = phrase;
      player.speechTimer = 135;
      if (target.id === getDoctorMeta().id) {
        doctor.speechText = '💭 …';
        doctor.speechTimer = 90;
      }
      const res = await askPersonAI(target, phrase, { scene: activeMode === 'vet' ? 'vet_clinic' : 'doctor_clinic' });
      if (!res.ok) {
        talkPanel.refresh(`⚠️ ${target.name} konnte nicht antworten (${res.error})`);
        return;
      }
      if (target.id === getDoctorMeta().id) {
        doctor.speechText = res.bubble;
        doctor.speechTimer = 175;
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

  function getSelectedPatientStatus() {
    const homeState = HomeManager.getState();
    if (activeMode === 'human') {
      if (selectedHumanPatient === 'roommate') {
        const rm = SocialManager.getRoommate();
        const life = SocialManager.getRoommateLife();
        return {
          kind: 'roommate',
          name: rm ? rm.name : 'Mitbewohner/in',
          icon: rm ? rm.icon : '🏡',
          sick: life?.sick || null,
          medCount: homeState.inventory?.medicine || 0
        };
      }
      return {
        kind: 'player',
        name: 'Du selbst',
        icon: '🙂',
        sick: homeState.health?.playerSick || null,
        medCount: homeState.inventory?.medicine || 0
      };
    }

    const sickPets = homeState.health?.sickPets || {};
    const item = selectedAnimalKind === 'mount'
      ? HOME_CATALOG.mounts.find((m) => m.id === selectedAnimalId)
      : HOME_CATALOG.pets.find((p) => p.id === selectedAnimalId);
    return {
      kind: selectedAnimalKind,
      id: selectedAnimalId,
      name: item ? item.name : 'Praxishund Lucky (Check)',
      icon: item ? item.icon : '🐶',
      sick: selectedAnimalId ? (sickPets[selectedAnimalId] || null) : null,
      medCount: homeState.inventory?.petMedicine || 0
    };
  }

  function renderPatientSelector() {
    if (!patientListEl) return;
    patientListEl.innerHTML = '';
    const homeState = HomeManager.getState();

    if (activeMode === 'human') {
      const pSick = homeState.health?.playerSick;
      const rm = SocialManager.getRoommate();
      const rmLife = SocialManager.getRoommateLife();

      const addHumanBtn = (key, label, isSick) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `home-tab-btn${selectedHumanPatient === key ? ' active' : ''}`;
        btn.textContent = isSick ? `🤒 ${label} (Krank)` : `😊 ${label}`;
        btn.addEventListener('click', () => {
          selectedHumanPatient = key;
          resetExamFlow();
          renderPatientSelector();
          renderStepsPanel();
        });
        patientListEl.appendChild(btn);
      };

      addHumanBtn('player', 'Du selbst', Boolean(pSick));
      if (rm) {
        addHumanBtn('roommate', rm.name, Boolean(rmLife?.sick));
      }
      return;
    }

    const pets = HomeManager.getOwnedPets ? HomeManager.getOwnedPets() : HOME_CATALOG.pets.filter((p) => (homeState.owned?.pets || []).includes(p.id));
    const mounts = HomeManager.getOwnedMounts();
    const sickPets = homeState.health?.sickPets || {};

    if (pets.length === 0 && mounts.length === 0) {
      const note = document.createElement('span');
      note.className = 'store-basket-empty';
      note.textContent = 'Noch kein eigenes Tier — du kannst trotzdem Dr. Pfote besuchen & kennenlernen!';
      patientListEl.appendChild(note);
      return;
    }

    pets.forEach((p) => {
      const isSick = Boolean(sickPets[p.id]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `home-tab-btn${selectedAnimalKind === 'pet' && selectedAnimalId === p.id ? ' active' : ''}`;
      btn.textContent = `${isSick ? '🤒' : p.icon} ${p.name}${isSick ? ' (Krank)' : ''}`;
      btn.addEventListener('click', () => {
        selectedAnimalKind = 'pet';
        selectedAnimalId = p.id;
        resetExamFlow();
        renderPatientSelector();
        renderStepsPanel();
      });
      patientListEl.appendChild(btn);
    });

    mounts.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `home-tab-btn${selectedAnimalKind === 'mount' && selectedAnimalId === m.id ? ' active' : ''}`;
      btn.textContent = `${m.icon} ${m.name}`;
      btn.addEventListener('click', () => {
        selectedAnimalKind = 'mount';
        selectedAnimalId = m.id;
        resetExamFlow();
        renderPatientSelector();
        renderStepsPanel();
      });
      patientListEl.appendChild(btn);
    });
  }

  function renderStepsPanel() {
    if (!stepsBoxEl) return;
    const doc = getDoctorMeta();
    const pat = getSelectedPatientStatus();
    const coins = ShopManager.getCoins();
    const feeLabel = pat.medCount > 0
      ? `Gratis mit Medizin aus Tasche (${pat.medCount}x da)`
      : coins >= TREATMENT_FEE
        ? `${TREATMENT_FEE} 🪙 Praxis-Gebühr`
        : `${coins} 🪙 Sozial-Tarif`;

    const steps = [
      {
        id: 'need_checkin',
        num: '1',
        title: '📋 An der Anmeldung melden',
        desc: 'Lauf zur Rezeption links & melde deinen Patienten an.',
        btnText: '🚶 Zur Anmeldung gehen',
        active: visitPhase === 'need_checkin',
        done: visitPhase !== 'need_checkin'
      },
      {
        id: 'step_1',
        num: '2',
        title: activeMode === 'vet' ? '⚖️ Wiegen & Pfoten/Fell prüfen' : '🩺 Abhören mit dem Stethoskop',
        desc: `Geh zu ${doc.stationName} und starte die Untersuchung.`,
        btnText: activeMode === 'vet' ? '⚖️ Tier auf den Tisch & checken' : '🩺 Auf Liege abhören lassen',
        active: visitPhase === 'step_1',
        done: ['step_2', 'step_3', 'done'].includes(visitPhase)
      },
      {
        id: 'step_2',
        num: '3',
        title: '🌡️ Fieber & Gesundheit messen',
        desc: `${doc.shortName} misst sorgfältig Temperatur & Werte.`,
        btnText: '🌡️ Temperatur messen',
        active: visitPhase === 'step_2',
        done: ['step_3', 'done'].includes(visitPhase)
      },
      {
        id: 'step_3',
        num: '4',
        title: activeMode === 'vet' ? '💊 Tier-Medizin & Tapferkeits-Leckerli' : '🍵 Behandlung & Rezept abholen',
        desc: `Heilt zuverlässig & gibt frische Energie (${feeLabel}).`,
        btnText: pat.sick ? `💊 Behandeln & heilen (${feeLabel})` : `✨ Gesundheit bestätigen (${feeLabel})`,
        active: visitPhase === 'step_3',
        done: visitPhase === 'done'
      }
    ];

    const statusBadge = pat.sick
      ? `<div class="clinic-status-pill is-sick">🤒 ${pat.icon} ${pat.name}: ${pat.sick.label}</div>`
      : `<div class="clinic-status-pill is-ok">💚 ${pat.icon} ${pat.name}: ${visitPhase === 'done' ? 'Frisch behandelt & kerngesund!' : 'Aktuell fit (Vorsorge-Check möglich)'}</div>`;

    stepsBoxEl.innerHTML = statusBadge + (lastDiagnosis ? `<div class="clinic-diag-note">${lastDiagnosis}</div>` : '');

    steps.forEach((st) => {
      const card = document.createElement('div');
      card.className = `store-shelf-item${st.active ? ' in-basket' : st.done ? ' owned' : ''}`;
      card.innerHTML = `
        <div class="store-shelf-item-head">
          <span class="store-shelf-item-icon">${st.done ? '✅' : st.num}</span>
          <div class="store-shelf-item-meta">
            <strong>${st.title}</strong>
            <p>${st.desc}</p>
          </div>
        </div>
        ${st.active ? `<div class="store-shelf-item-actions"><button type="button" class="btn btn-small btn-primary clinic-step-btn">${st.btnText}</button></div>` : ''}
      `;
      const btn = card.querySelector('.clinic-step-btn');
      if (btn) {
        btn.addEventListener('click', () => walkToAndAdvanceStep(st.id));
      }
      stepsBoxEl.appendChild(card);
    });

    if (visitPhase === 'done') {
      const againBtn = document.createElement('button');
      againBtn.type = 'button';
      againBtn.className = 'btn btn-small btn-secondary';
      againBtn.textContent = '🔄 Nächsten Patienten anmelden';
      againBtn.addEventListener('click', () => {
        resetExamFlow();
        renderStepsPanel();
      });
      stepsBoxEl.appendChild(againBtn);
    }
  }

  function advanceClinicStep() {
    const doc = getDoctorMeta();
    const pat = getSelectedPatientStatus();

    if (visitPhase === 'need_checkin') {
      visitPhase = 'step_1';
      doctor.targetX = 675;
      doctor.speechText = `Hallo! Komm rüber zu ${doc.stationName}!`;
      doctor.speechTimer = 150;
      player.speechText = `Hallo! Ich möchte ${pat.name} untersuchen lassen!`;
      player.speechTimer = 130;
      spawnFX('#38bdf8', 210, 220, 8);
      if (statusEl) statusEl.textContent = `📋 Angemeldet! Geh jetzt rechts zu ${doc.stationName}.`;
      renderStepsPanel();
      return;
    }

    if (visitPhase === 'step_1') {
      visitPhase = 'step_2';
      examAnimTimer = 55;
      doctor.targetX = 640;
      doctor.facing = -1;
      doctor.speechText = activeMode === 'vet' ? 'Brav stillhalten… 🩺' : 'Einmal tief einatmen… 🩺';
      doctor.speechTimer = 140;
      spawnFX('#0ea5e9', 585, 225, 10);
      lastDiagnosis = activeMode === 'vet'
        ? `🩺 ${doc.shortName}: „Herzchen schlägt kräftig! Jetzt noch Temperatur messen.“`
        : `🩺 ${doc.shortName}: „Lunge & Puls klingen gut! Jetzt noch kurz Fieber messen.“`;
      if (statusEl) statusEl.textContent = lastDiagnosis;
      renderStepsPanel();
      return;
    }

    if (visitPhase === 'step_2') {
      visitPhase = 'step_3';
      examAnimTimer = 55;
      doctor.speechText = pat.sick ? 'Aha, ein kleiner Infekt! Gleich gibt’s Medizin.' : 'Top Werte! Noch eine kleine Vitamin-Kur.';
      doctor.speechTimer = 150;
      spawnFX('#f59e0b', 585, 215, 10);
      lastDiagnosis = pat.sick
        ? `🌡️ Befund: ${pat.sick.label} festgestellt – bereit für Schritt 4 (Behandlung)!`
        : '🌡️ Befund: Alles im grünen Bereich – bereit für Vitamin-Stärkung!';
      if (statusEl) statusEl.textContent = lastDiagnosis;
      renderStepsPanel();
      return;
    }

    if (visitPhase === 'step_3') {
      let res;
      if (activeMode === 'human') {
        if (selectedHumanPatient === 'roommate' && SocialManager.getRoommate()) {
          res = SocialManager.healRoommateAtClinic({ useMedicine: true, feeCoins: TREATMENT_FEE });
        } else {
          res = HomeManager.healPlayerAtClinic({ useMedicine: true, feeCoins: TREATMENT_FEE });
        }
      } else {
        res = HomeManager.healPetAtVet(selectedAnimalId || 'all', { useMedicine: true, feeCoins: TREATMENT_FEE });
      }

      visitPhase = 'done';
      examAnimTimer = 70;
      doctor.speechText = activeMode === 'vet' ? 'Wieder topfit! Hier ist ein Leckerli 🦴' : 'Alles wieder bestens! Gute Besserung ❤️';
      doctor.speechTimer = 175;
      player.speechText = 'Vielen Dank, Doktor! ❤️';
      player.speechTimer = 140;
      player.pose = 'heal';
      player.poseTimer = 30;
      spawnFX('#10b981', 590, 215, 16);

      const costText = res?.usedMed
        ? 'Medizin aus deiner Tasche genutzt (0 🪙)'
        : res?.paidCoins > 0
          ? `${res.paidCoins} 🪙 Praxis-Gebühr bezahlt`
          : 'Gratis behandelt';

      lastDiagnosis = `💚 ${pat.name} ist wieder kerngesund! (${costText})`;
      if (statusEl) statusEl.textContent = lastDiagnosis;
      showToast(`💚 ${pat.name} erfolgreich behandelt! (${costText})`, 'success');
      updateHeaderStats();
      renderPatientSelector();
      renderStepsPanel();
    }
  }

  function walkToAndAdvanceStep(expectedPhase = null) {
    const phase = expectedPhase || visitPhase;
    if (phase === 'need_checkin') {
      navigateInClinic(210, 295, () => {
        player.facing = -1;
        advanceClinicStep();
      });
      return;
    }
    if (phase === 'step_1' || phase === 'step_2' || phase === 'step_3') {
      navigateInClinic(545, 295, () => {
        player.facing = 1;
        advanceClinicStep();
      });
    }
  }

  function navigateInClinic(tx, ty, pendingAction = null) {
    player.targetX = Math.max(54, Math.min(780, tx));
    player.targetY = Math.max(255, Math.min(430, ty));
    player.pendingAction = pendingAction;
  }

  function switchClinicMode(mode) {
    activeMode = mode === 'vet' ? 'vet' : 'human';
    const doc = getDoctorMeta();
    if (titleEl) titleEl.textContent = doc.title;
    if (subtitleEl) subtitleEl.textContent = doc.subtitle;
    if (modeHumanBtn) modeHumanBtn.classList.toggle('active', activeMode === 'human');
    if (modeVetBtn) modeVetBtn.classList.toggle('active', activeMode === 'vet');
    resetExamFlow();
    renderPatientSelector();
    renderStepsPanel();
    talkPanel.refresh();
  }

  if (modeHumanBtn) modeHumanBtn.addEventListener('click', () => switchClinicMode('human'));
  if (modeVetBtn) modeVetBtn.addEventListener('click', () => switchClinicMode('vet'));

  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (player.x <= 105 && player.y <= 295) {
        stateManager.setState('TOWN', { from: activeMode === 'vet' ? 'CLINIC_VET' : 'CLINIC_HUMAN' });
        return;
      }
      walkToAndAdvanceStep();
    });
  }

  if (backTownBtn) {
    backTownBtn.addEventListener('click', () => {
      stateManager.setState('TOWN', { from: activeMode === 'vet' ? 'CLINIC_VET' : 'CLINIC_HUMAN' });
    });
  }
  if (toHomeBtn) {
    toHomeBtn.addEventListener('click', () => stateManager.setState('HOME', { room: 'living_room' }));
  }

  if (canvas) {
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

      // Left Exit Door
      if (cx <= 95 && cy >= 95 && cy <= 270) {
        navigateInClinic(72, 275, () => {
          stateManager.setState('TOWN', { from: activeMode === 'vet' ? 'CLINIC_VET' : 'CLINIC_HUMAN' });
        });
        return;
      }

      // Check-in desk
      if (cx >= 135 && cx <= 295 && cy <= 285) {
        navigateInClinic(210, 295, () => {
          player.facing = 1;
          if (visitPhase === 'need_checkin') {
            advanceClinicStep();
          } else {
            showToast('📋 Anmeldung ist schon erledigt — geh rechts zur Untersuchung!', 'info');
          }
        });
        return;
      }

      // Waiting room bench
      if (cx >= 310 && cx <= 460 && cy <= 280) {
        navigateInClinic(385, 285, () => {
          player.speechText = 'Kurz im Wartezimmer Platz nehmen…';
          player.speechTimer = 110;
        });
        return;
      }

      // Examination bed / Vet table or Doctor
      if (cx >= 490 && cy <= 325) {
        navigateInClinic(545, 295, () => {
          player.facing = 1;
          if (visitPhase === 'need_checkin') {
            showToast('📋 Bitte melde dich erst kurz links an der Anmeldung an!', 'info');
          } else if (visitPhase !== 'done') {
            advanceClinicStep();
          } else {
            talkPanel.selectTarget(getDoctorMeta().id);
          }
        });
        return;
      }

      navigateInClinic(cx, cy, null);
    });
  }

  const bindHold = (btn, dir) => {
    if (!btn) return;
    const on = (e) => {
      e.preventDefault();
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
    if (stateManager.getState() !== 'CLINIC') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; player.targetX = null; }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; player.targetX = null; }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; player.targetY = null; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; player.targetY = null; }
    else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault();
      walkToAndAdvanceStep();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  function updateSimulation() {
    let mx = 0;
    let my = 0;
    if (keys.left || holdPad.left) mx -= 1;
    if (keys.right || holdPad.right) mx += 1;
    if (keys.up || holdPad.up) my -= 1;
    if (keys.down || holdPad.down) my += 1;

    const speed = 4.6;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      player.x = Math.max(54, Math.min(780, player.x + (mx / len) * speed));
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

    if (Math.abs(doctor.targetX - doctor.x) > 2) {
      doctor.x += Math.sign(doctor.targetX - doctor.x) * 2.2;
    }
    if (doctor.speechTimer > 0) doctor.speechTimer--;
    if (player.speechTimer > 0) player.speechTimer--;
    if (examAnimTimer > 0) examAnimTimer--;
  }

  function drawScene() {
    if (!ctx || !canvas) return;
    animFrame++;
    updateSimulation();

    const doc = getDoctorMeta();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Wall & Floor
    const wallG = ctx.createLinearGradient(0, 0, 0, 245);
    wallG.addColorStop(0, doc.wallA);
    wallG.addColorStop(1, doc.wallB);
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, w, 245);

    ctx.fillStyle = doc.accent;
    ctx.fillRect(0, 242, w, 5);

    for (let tx = 0; tx < w; tx += 54) {
      for (let ty = 247; ty < h; ty += 44) {
        const even = ((tx / 54) + (ty / 44)) % 2 === 0;
        ctx.fillStyle = even ? doc.floorA : doc.floorB;
        ctx.fillRect(tx, ty, 54, 44);
      }
    }

    // Exit Door (Left)
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(22, 92, 62, 152, [10, 10, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = doc.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(24, 62, 60, 24, [10]);
    ctx.fill();
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚪 Ausgang', 54, 74);

    // Reception / Anmeldung Desk (x: 135..285)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(145, 166, 130, 78, [12]);
    ctx.fill();
    ctx.strokeStyle = doc.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = doc.accent;
    ctx.beginPath();
    ctx.roundRect(140, 156, 140, 16, [8]);
    ctx.fill();
    ctx.font = '22px sans-serif';
    ctx.fillText('📋 💻', 210, 206);
    ctx.fillStyle = visitPhase === 'need_checkin' ? doc.accent : '#10b981';
    ctx.beginPath();
    ctx.roundRect(150, 118, 120, 26, [12]);
    ctx.fill();
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(visitPhase === 'need_checkin' ? '1. 📋 Anmeldung' : '✓ Angemeldet', 210, 131);

    // Waiting Room Bench & Health Poster (x: 320..450)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(342, 74, 88, 66, [10]);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '24px sans-serif';
    ctx.fillText(activeMode === 'vet' ? '🐾❤️' : '🩺❤️', 386, 108);

    ctx.fillStyle = activeMode === 'vet' ? '#34d399' : '#60a5fa';
    ctx.beginPath();
    ctx.roundRect(334, 188, 104, 48, [10]);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🪑 Wartezimmer', 386, 212);

    // Examination Bed / Vet Table (x: 520..740)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(512, 64, 240, 82, [14]);
    ctx.fill();
    ctx.strokeStyle = doc.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Monitor & Heartbeat wave
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(524, 78, 84, 52, [8]);
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const beatShift = (animFrame * 1.5) % 30;
    ctx.moveTo(530, 106);
    ctx.lineTo(548, 106);
    ctx.lineTo(555, 88 - Math.sin(beatShift * 0.2) * 4);
    ctx.lineTo(564, 120);
    ctx.lineTo(572, 106);
    ctx.lineTo(602, 106);
    ctx.stroke();

    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(doc.stationName, 678, 95);
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = doc.accent;
    ctx.fillText(
      visitPhase === 'done'
        ? '✅ Alles gesund!'
        : visitPhase === 'need_checkin'
          ? 'Erst links anmelden!'
          : 'Klick hier für Check!',
      678,
      118
    );

    // Exam Table / Liege
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(545, 224, 10, 26);
    ctx.fillRect(635, 224, 10, 26);
    ctx.fillStyle = activeMode === 'vet' ? '#d1fae5' : '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(528, 194, 134, 32, [10]);
    ctx.fill();
    ctx.strokeStyle = doc.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // If Vet mode and patient is an animal, draw the animal standing/sitting nicely on the table!
    if (activeMode === 'vet' && selectedAnimalId) {
      if (selectedAnimalKind === 'mount') {
        drawMountVector(ctx, selectedAnimalId, 595, 198, animFrame, false, -1, 0.7);
      } else {
        const sickMap = HomeManager.getState().health?.sickPets || {};
        drawVectorPet(ctx, selectedAnimalId, 595, 200, {
          frame: animFrame,
          facing: -1,
          scale: 0.96,
          isSick: Boolean(sickMap[selectedAnimalId])
        });
      }
    }

    // Doctor NPC
    ctx.save();
    ctx.translate(doctor.x, doctor.y);
    ctx.scale(0.86, 0.86);
    renderCharacter(ctx, 0, 0, doc.config, {
      frame: animFrame,
      pose: examAnimTimer > 0 ? 'heal' : 'idle',
      facing: doctor.facing
    });
    ctx.restore();

    if (doctor.speechTimer > 0 && doctor.speechText) {
      drawCanvasSpeechBubble(ctx, doctor.x, doctor.y - 102, doctor.speechText, {
        accent: doc.accent,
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

    if (player.speechTimer > 0 && player.speechText) {
      drawCanvasSpeechBubble(ctx, player.x, player.y - 104, player.speechText, {
        accent: '#ec4899',
        maxX: w - 10
      });
    }

    // Particles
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

  function enterClinic(payload = {}) {
    resolveInitialPatient(payload);
    const doc = getDoctorMeta();
    player.x = 115;
    player.y = 330;
    player.facing = 1;
    player.targetX = null;
    player.targetY = null;
    player.pendingAction = null;
    player.speechTimer = 0;
    doctor.x = 685;
    doctor.targetX = 685;
    doctor.speechText = activeMode === 'vet'
      ? 'Hallo! Welches Tier darf ich anschauen?'
      : 'Hallo! Melde dich kurz links an!';
    doctor.speechTimer = 135;
    petFollowers.reset(player.x, player.y + 4);

    if (titleEl) titleEl.textContent = doc.title;
    if (subtitleEl) subtitleEl.textContent = doc.subtitle;
    if (modeHumanBtn) modeHumanBtn.classList.toggle('active', activeMode === 'human');
    if (modeVetBtn) modeVetBtn.classList.toggle('active', activeMode === 'vet');
    if (toastEl) toastEl.classList.add('hidden');
    if (statusEl) statusEl.textContent = `Willkommen bei ${doc.name}! Geh zuerst links zur 📋 Anmeldung.`;

    resetExamFlow();
    updateHeaderStats();
    renderPatientSelector();
    renderStepsPanel();
    talkPanel.refresh();
    if (clinicScreenEl) clinicScreenEl.scrollTop = 0;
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
    if (stateManager.getState() === 'CLINIC') {
      updateHeaderStats();
    }
  });

  stateManager.onStateChange((newState, payload) => {
    if (newState === 'CLINIC') {
      enterClinic(payload || {});
      startLoop();
    } else {
      stopLoop();
    }
  });
}
