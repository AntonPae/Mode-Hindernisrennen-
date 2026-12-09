import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';
import { HomeManager } from '../home/homeData.js';
import { FamilyManager, buildChildCharConfig } from '../home/familyData.js';
import { drawVectorPet, getPetMeta, PetFollowerController } from '../home/petCompanion.js';
import { SocialManager, askPersonAI, parsePetCommand } from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';
import { createPraktikumController } from './praktikumUI.js';

const COMMUNITY_META = {
  school: {
    id: 'school',
    npcId: 'teacher_sommer',
    npcName: 'Lehrerin Frau Sommer',
    shortName: 'Frau Sommer',
    icon: '👩‍🏫',
    role: 'Lehrerin an der Traumstadt-Schule',
    title: '🏫 Schule Traumstadt',
    subtitle: 'Lerne an der Tafel, lies in der Leseecke & sprich ein Schul-Praktikum mit Frau Sommer ab!',
    wallA: '#fffbeb',
    wallB: '#fef3c7',
    floorA: '#fefce8',
    floorB: '#fde68a',
    accent: '#059669',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_flower', hairColor: '#78350f' },
      clothes: {
        top: { style: 'sparkle_top', color: '#059669', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#1e3a8a' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  },
  shelter: {
    id: 'shelter',
    npcId: 'keeper_leo',
    npcName: 'Tierpfleger Leo',
    shortName: 'Leo',
    icon: '🐾',
    role: 'Tierpfleger im Tierheim Traumstadt',
    title: '🐶 Tierheim Traumstadt',
    subtitle: 'Streichle & füttere Wuschel, Mimi, Hoppel & Rex oder sprich mit Leo ein Tierheim-Praktikum ab!',
    wallA: '#f0f9ff',
    wallB: '#e0f2fe',
    floorA: '#f8fafc',
    floorB: '#dbeafe',
    accent: '#0284c7',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#451a03' },
      clothes: {
        top: { style: 'hoodie', color: '#0284c7', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#334155' },
        shoes: { style: 'boots', color: '#1e293b' }
      }
    }
  },
  kita: {
    id: 'kita',
    npcId: 'kita_becker',
    npcName: 'Erzieherin Frau Becker',
    shortName: 'Frau Becker',
    icon: '🧸',
    role: 'Erzieherin in der Kita Sonnenschein',
    title: '🧸 Kita „Sonnenschein“',
    subtitle: 'Spiele & bastle mit den Kleinen, bring deine eigenen Kinder vorbei oder mach ein Kita-Praktikum!',
    wallA: '#fff7ed',
    wallB: '#ffedd5',
    floorA: '#fffbeb',
    floorB: '#fed7aa',
    accent: '#f97316',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_2', hairColor: '#b45309' },
      clothes: {
        top: { style: 'sparkle_top', color: '#f97316', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#334155' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  }
};

const SHELTER_ANIMALS = [
  { id: 'wuschel', name: 'Wuschel', icon: '🐶', petRef: 'dog', x: 418, y: 214, sound: 'Wuff! ❤️', color: '#b45309' },
  { id: 'mimi', name: 'Mimi', icon: '🐱', petRef: 'cat', x: 526, y: 214, sound: 'Miau! 💕', color: '#64748b' },
  { id: 'hoppel', name: 'Hoppel', icon: '🐰', petRef: 'bunny', x: 634, y: 214, sound: 'Hoppel! 🥕', color: '#e2e8f0' },
  { id: 'rex', name: 'Rex', icon: '🐕', petRef: { id: 'rex', name: 'Rex', species: 'dog', body: '#f59e0b', ear: '#b45309', accent: '#fef3c7', collar: '#38bdf8', say: 'Wau wau! 🦴' }, x: 742, y: 214, sound: 'Wau wau! 🦴', color: '#d97706' }
];

const KITA_KIDS = [
  {
    id: 'kita_leni',
    name: 'Leni',
    x: 410,
    y: 232,
    say: 'Schau mein hoher Turm! 🧱',
    config: {
      body: { height: 0.85, width: 0.95, faceId: 'face_6', hairId: 'hair_flower', hairColor: '#f59e0b' },
      clothes: { top: { style: 'tshirt', color: '#ec4899', stickers: [] }, pants: { style: 'shorts', color: '#38bdf8' }, shoes: { style: 'sneakers', color: '#ffffff' } }
    }
  },
  {
    id: 'kita_benny',
    name: 'Benny',
    x: 520,
    y: 232,
    say: 'Hui, nochmal rutschen! 🛝',
    config: {
      body: { height: 0.85, width: 0.95, faceId: 'face_1', hairId: 'hair_1', hairColor: '#78350f' },
      clothes: { top: { style: 'hoodie', color: '#10b981', stickers: [] }, pants: { style: 'jeans', color: '#1e3a8a' }, shoes: { style: 'sneakers', color: '#fbbf24' } }
    }
  },
  {
    id: 'kita_maja',
    name: 'Maja',
    x: 630,
    y: 232,
    say: 'Apfel schmeckt lecker! 🍎',
    config: {
      body: { height: 0.84, width: 0.94, faceId: 'face_2', hairId: 'hair_2', hairColor: '#1e293b' },
      clothes: { top: { style: 'sparkle_top', color: '#a855f7', stickers: [] }, pants: { style: 'leggings', color: '#f472b6' }, shoes: { style: 'sneakers', color: '#ffffff' } }
    }
  }
];

const SCHOOL_QUESTIONS = [
  { prompt: '7 + 5 = ?', answer: '12', praise: 'Genau, 12 stimmt!' },
  { prompt: '9 + 6 = ?', answer: '15', praise: 'Super gerechnet, 15!' },
  { prompt: '3 × 4 = ?', answer: '12', praise: 'Klasse, 3 × 4 = 12!' },
  { prompt: '18 − 7 = ?', answer: '11', praise: 'Richtig, es bleibt 11!' }
];

export function setupCommunityScreen(stateManager) {
  const screenEl = document.getElementById('community-screen');
  const canvas = document.getElementById('communityCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const titleEl = document.getElementById('communityTitleEl');
  const subtitleEl = document.getElementById('communitySubtitleEl');
  const coinsValEl = document.getElementById('communityCoinsVal');
  const levelValEl = document.getElementById('communityLevelVal');
  const toastEl = document.getElementById('communityToast');
  const statusEl = document.getElementById('communityStatusText');

  const modeSchoolBtn = document.getElementById('communityModeSchoolBtn');
  const modeShelterBtn = document.getElementById('communityModeShelterBtn');
  const modeKitaBtn = document.getElementById('communityModeKitaBtn');
  const quickActionsEl = document.getElementById('communityQuickActions');
  const praktikumBoxEl = document.getElementById('communityPraktikumBox');

  const walkLeftBtn = document.getElementById('communityWalkLeftBtn');
  const walkRightBtn = document.getElementById('communityWalkRightBtn');
  const walkUpBtn = document.getElementById('communityWalkUpBtn');
  const walkDownBtn = document.getElementById('communityWalkDownBtn');
  const actionBtn = document.getElementById('communityActionBtn');

  const backTownBtn = document.getElementById('communityBackTownBtn');
  const toHomeBtn = document.getElementById('communityToHomeBtn');

  let activeMode = 'school'; // 'school' | 'shelter' | 'kita'
  let rafId = null;
  let animFrame = 0;
  let toastTimer = null;

  let boardSolved = false;
  let bookRead = false;
  let bellTimer = 0;
  let questionIdx = 0;
  let caredAnimals = new Set();
  const animalBubbles = new Map();
  let kitaPlayDone = false;
  let kitaSnackDone = false;
  let kitaNapDone = false;
  const childBubbles = new Map();
  let kitaPlayerChildSpots = [];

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

  const npc = {
    x: 248,
    y: 254,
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
    return COMMUNITY_META[activeMode] || COMMUNITY_META.school;
  }

  function updateHeaderStats() {
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (levelValEl) levelValEl.textContent = ShopManager.getStats().level;
  }

  function navigateInRoom(tx, ty, cb = null) {
    player.targetX = Math.max(54, Math.min(800, tx));
    player.targetY = Math.max(255, Math.min(430, ty));
    player.pendingAction = cb;
  }

  const praktikumCtrl = createPraktikumController({
    boxEl: praktikumBoxEl,
    getPlaceId: () => activeMode,
    getNpcName: () => getMeta().shortName,
    walkToNpc: (cb) => {
      navigateInRoom(225, 295, () => {
        player.facing = 1;
        cb();
      });
    },
    walkToTask: (stepIndex, _step, cb) => {
      const spots = activeMode === 'school'
        ? [{ x: 465, y: 292 }, { x: 640, y: 298 }, { x: 740, y: 292 }]
        : activeMode === 'kita'
          ? [{ x: 725, y: 292 }, { x: 455, y: 295 }, { x: 580, y: 298 }]
          : [{ x: 425, y: 292 }, { x: 580, y: 296 }, { x: 725, y: 292 }];
      const spot = spots[stepIndex % spots.length] || { x: 520, y: 295 };
      navigateInRoom(spot.x, spot.y, () => {
        player.pose = 'work';
        player.poseTimer = 28;
        cb();
      });
    },
    onGoOutdoor: (placeId) => {
      const fromKey = placeId === 'shelter'
        ? 'COMMUNITY_SHELTER'
        : placeId === 'kita'
          ? 'COMMUNITY_KITA'
          : 'COMMUNITY_SCHOOL';
      stateManager.setState('TOWN', { from: fromKey });
    },
    onNpcSpeak: (msg, dur) => {
      npc.speechText = msg;
      npc.speechTimer = dur;
    },
    onPlayerSpeak: (msg, dur) => {
      player.speechText = msg;
      player.speechTimer = dur;
    },
    onWorkTick: () => {
      player.pose = 'work';
      player.poseTimer = 25;
      if (Math.random() < 0.45) {
        spawnFX(getMeta().accent, player.x, player.y - 34, 4);
      }
    },
    onTaskCompleted: (res) => {
      spawnFX('#10b981', player.x, player.y - 36, 8);
      updateHeaderStats();
      showToast(`✅ Aufgabe erledigt! +${res.walletGain} 🪙 Bargeld & +${res.bankGain} 🪙 Bank`, 'success');
    },
    onCompleted: (res, spec) => {
      spawnFX('#10b981', player.x, player.y - 40, 14);
      updateHeaderStats();
      const debtNote = res.debtReduced > 0 ? ` & −${res.debtReduced} 🪙 Schulden abgebaut!` : '';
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

  function doSchoolBoard() {
    const q = SCHOOL_QUESTIONS[questionIdx % SCHOOL_QUESTIONS.length];
    navigateInRoom(465, 290, () => {
      player.facing = 1;
      player.pose = 'work';
      player.poseTimer = 24;
      if (!boardSolved) {
        boardSolved = true;
        questionIdx = (questionIdx + 1) % SCHOOL_QUESTIONS.length;
        BankManager.depositEarned(2, '🏫 Tafel-Aufgabe gelöst');
        ShopManager.recordProgress(0, 1);
        updateHeaderStats();
        spawnFX('#10b981', 465, 130, 12);
        player.speechText = `${q.prompt} → ${q.answer}! 📝`;
        player.speechTimer = 140;
        npc.speechText = `${q.praise} +2 🪙 auf die Bank!`;
        npc.speechTimer = 155;
        showToast(`📝 Tafel-Rätsel gelöst (${q.answer})! +2 🪙 auf dein Bankkonto!`, 'success');
      } else {
        player.speechText = 'Ordentlich an der Tafel geschrieben! ✏️';
        player.speechTimer = 120;
        showToast('📝 Du übst noch etwas Schönschrift an der Tafel!', 'info');
      }
      renderQuickActions();
    });
  }

  function doSchoolRead() {
    navigateInRoom(640, 294, () => {
      player.facing = 1;
      player.pose = 'work';
      player.poseTimer = 24;
      if (!bookRead) {
        bookRead = true;
        ShopManager.recordProgress(0, 1);
        spawnFX('#f59e0b', 648, 175, 10);
        player.speechText = 'Was für ein tolles Abenteuer-Buch! 📚';
        player.speechTimer = 135;
        npc.speechText = 'Lesen macht schlau! 🌟';
        npc.speechTimer = 135;
        showToast('📚 Du hast in der Leseecke geschmökert (+XP)!', 'success');
      } else {
        player.speechText = 'Gemütlich in der Leseecke! 📖';
        player.speechTimer = 110;
        showToast('📚 Du blätterst noch durch ein Bilderbuch!', 'info');
      }
      renderQuickActions();
    });
  }

  function doSchoolBell() {
    navigateInRoom(742, 292, () => {
      bellTimer = 65;
      spawnFX('#fbbf24', 762, 118, 12);
      player.speechText = '🔔 Klingeling — Pause!';
      player.speechTimer = 125;
      npc.speechText = 'Klingeling! Alle Kinder in die Pause! 😊';
      npc.speechTimer = 130;
      showToast('🔔 Ding-Dong! Die Schulglocke läutet fröhlich!', 'info');
    });
  }

  function interactShelterAnimal(animal) {
    if (!animal) return;
    navigateInRoom(animal.x, 290, () => {
      player.facing = 1;
      player.pose = 'pet';
      player.poseTimer = 26;
      animalBubbles.set(animal.id, { text: animal.sound, timer: 135 });
      spawnFX('#ec4899', animal.x, animal.y - 24, 10);
      player.speechText = `Braver ${animal.name}! ${animal.icon}❤️`;
      player.speechTimer = 120;

      if (!caredAnimals.has(animal.id)) {
        caredAnimals.add(animal.id);
        ShopManager.addCoins(1);
        ShopManager.recordProgress(0, 1);
        window.dispatchEvent(new CustomEvent('runner:coins-updated'));
        updateHeaderStats();
        npc.speechText = `Danke fürs Streicheln von ${animal.name}! +1 🪙`;
        npc.speechTimer = 130;
        showToast(`${animal.icon} ${animal.name} schnurrt/wedelt glücklich! +1 🪙 Dankeschön!`, 'success');
      } else {
        showToast(`${animal.icon} Du kuschelst noch eine Runde mit ${animal.name}!`, 'info');
      }
      renderQuickActions();
    });
  }

  function feedAllShelterAnimals() {
    navigateInRoom(525, 295, () => {
      player.pose = 'harvest';
      player.poseTimer = 30;
      let rewardCount = 0;
      SHELTER_ANIMALS.forEach((a) => {
        animalBubbles.set(a.id, { text: 'Lecker! 🥣', timer: 145 });
        spawnFX('#10b981', a.x, a.y - 22, 6);
        if (!caredAnimals.has(a.id)) {
          caredAnimals.add(a.id);
          rewardCount += 1;
        }
      });
      if (rewardCount > 0) {
        ShopManager.addCoins(rewardCount);
        window.dispatchEvent(new CustomEvent('runner:coins-updated'));
        updateHeaderStats();
        showToast(`🥣 Alle Tierheim-Tiere versorgt! +${rewardCount} 🪙 Dankeschön!`, 'success');
      } else {
        showToast('🥣 Alle Näpfe sind schon randvoll gefüllt!', 'info');
      }
      npc.speechText = 'Wie lieb du zu allen Tieren bist! 🐾';
      npc.speechTimer = 145;
      renderQuickActions();
    });
  }

  function doKitaPlay() {
    navigateInRoom(470, 294, () => {
      player.facing = 1;
      player.pose = 'work';
      player.poseTimer = 26;
      KITA_KIDS.forEach((k) => childBubbles.set(k.id, { text: k.say, timer: 135 }));
      FamilyManager.getChildrenAtKita().forEach((c) => {
        FamilyManager.careForChild(c.id, 'play');
        childBubbles.set(c.id, { text: 'Juhu, Bauklötze! 🧱', timer: 135 });
      });
      if (!kitaPlayDone) {
        kitaPlayDone = true;
        ShopManager.addCoins(1);
        ShopManager.recordProgress(0, 1);
        window.dispatchEvent(new CustomEvent('runner:coins-updated'));
        updateHeaderStats();
        npc.speechText = 'Toll gebaut mit den Kindern! +1 🪙';
        npc.speechTimer = 140;
        showToast('🎨 Du bastelst & baust mit den Kita-Kindern! +1 🪙 & +XP!', 'success');
      } else {
        showToast('🧱 Die Türme in der Spielecke werden immer höher!', 'info');
      }
      renderQuickActions();
    });
  }

  function doKitaSnack() {
    navigateInRoom(725, 294, () => {
      player.facing = 1;
      player.pose = 'harvest';
      player.poseTimer = 26;
      KITA_KIDS.forEach((k) => childBubbles.set(k.id, { text: 'Mhm, Obst! 🍓', timer: 130 }));
      FamilyManager.getChildrenAtKita().forEach((c) => {
        FamilyManager.careForChild(c.id, 'feed');
        FamilyManager.careForChild(c.id, 'drink');
        childBubbles.set(c.id, { text: 'Lecker Obst & Wasser! 🍎', timer: 135 });
      });
      if (!kitaSnackDone) {
        kitaSnackDone = true;
        ShopManager.recordProgress(0, 1);
        npc.speechText = 'Danke für die gesunde Obstpause! 🍎';
        npc.speechTimer = 140;
        showToast('🍓 Alle Kita-Kinder genießen Obst & Wasser (+XP)!', 'success');
      } else {
        showToast('🍎 Alle Becher und Obstteller sind gut gefüllt!', 'info');
      }
      renderQuickActions();
    });
  }

  function doKitaNap() {
    navigateInRoom(580, 298, () => {
      player.facing = 1;
      player.pose = 'pet';
      player.poseTimer = 26;
      KITA_KIDS.forEach((k) => childBubbles.set(k.id, { text: 'Zzz… gemütlich 😴', timer: 130 }));
      FamilyManager.getChildrenAtKita().forEach((c) => {
        FamilyManager.careForChild(c.id, 'sleep');
        FamilyManager.careForChild(c.id, 'cuddle');
        childBubbles.set(c.id, { text: 'Schön ausgeruht! 💤', timer: 135 });
      });
      if (!kitaNapDone) {
        kitaNapDone = true;
        ShopManager.recordProgress(0, 1);
        npc.speechText = 'Wie friedlich in der Kuschelecke! 🌙';
        npc.speechTimer = 140;
        showToast('😴 Kuschel- & Mittagsruhe in der Kita (+XP)!', 'success');
      } else {
        showToast('🛏️ Alle Kinder sind frisch ausgeruht!', 'info');
      }
      renderQuickActions();
    });
  }

  function renderQuickActions() {
    if (!quickActionsEl) return;
    if (activeMode === 'school') {
      quickActionsEl.innerHTML = `
        <button type="button" id="schoolBoardBtn" class="btn btn-small ${boardSolved ? 'btn-home' : 'btn-primary'}">
          ${boardSolved ? '✅ Tafel gelöst (+2 🪙)' : `📝 Tafel-Rätsel (${SCHOOL_QUESTIONS[questionIdx % SCHOOL_QUESTIONS.length].prompt})`}
        </button>
        <button type="button" id="schoolReadBtn" class="btn btn-small btn-secondary">
          ${bookRead ? '✅ Buch gelesen' : '📚 In Leseecke lesen'}
        </button>
        <button type="button" id="schoolBellBtn" class="btn btn-small btn-secondary">🔔 Schulglocke läuten</button>
      `;
      quickActionsEl.querySelector('#schoolBoardBtn')?.addEventListener('click', doSchoolBoard);
      quickActionsEl.querySelector('#schoolReadBtn')?.addEventListener('click', doSchoolRead);
      quickActionsEl.querySelector('#schoolBellBtn')?.addEventListener('click', doSchoolBell);
    } else if (activeMode === 'kita') {
      const myChildren = FamilyManager.getChildren();
      quickActionsEl.innerHTML = `
        <div class="praktikum-chip-row">
          <button type="button" id="kitaPlayBtn" class="btn btn-small ${kitaPlayDone ? 'btn-home' : 'btn-primary'}">
            ${kitaPlayDone ? '✅ Gespielt (+1 🪙)' : '🎨 Basteln &amp; Bauklötze'}
          </button>
          <button type="button" id="kitaSnackBtn" class="btn btn-small btn-secondary">
            ${kitaSnackDone ? '✅ Obstpause' : '🍓 Obstpause für alle'}
          </button>
          <button type="button" id="kitaNapBtn" class="btn btn-small btn-secondary">
            ${kitaNapDone ? '✅ Ausgeruht' : '😴 Mittagsruhe'}
          </button>
        </div>
        <div class="kita-family-bar" data-role="kitaChildrenRow"></div>
      `;
      quickActionsEl.querySelector('#kitaPlayBtn')?.addEventListener('click', doKitaPlay);
      quickActionsEl.querySelector('#kitaSnackBtn')?.addEventListener('click', doKitaSnack);
      quickActionsEl.querySelector('#kitaNapBtn')?.addEventListener('click', doKitaNap);

      const childRow = quickActionsEl.querySelector('[data-role="kitaChildrenRow"]');
      if (childRow) {
        if (myChildren.length === 0) {
          const hintBtn = document.createElement('button');
          hintBtn.type = 'button';
          hintBtn.className = 'btn btn-small btn-secondary';
          hintBtn.textContent = '👶 Eigenes Kind / Adoption (im Haus)';
          hintBtn.addEventListener('click', () => stateManager.setState('HOME', { room: 'living_room' }));
          childRow.appendChild(hintBtn);
        } else {
          myChildren.forEach((child) => {
            const atKita = child.location === 'kita';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `praktikum-choice-btn${atKita ? ' active' : ''}`;
            btn.textContent = atKita
              ? `🏡 ${child.name} abholen`
              : `🧸 ${child.name} in Kita bringen`;
            btn.addEventListener('click', () => {
              const nextLoc = atKita ? 'home' : 'kita';
              FamilyManager.setChildLocation(child.id, nextLoc);
              childBubbles.set(child.id, {
                text: nextLoc === 'kita' ? 'Hurra, Kita-Tag! 🧸' : 'Ab nach Hause! 🏡',
                timer: 135
              });
              npc.speechText = nextLoc === 'kita'
                ? `Willkommen ${child.name}! Wir passen gut auf! ❤️`
                : `Bis morgen, ${child.name}! 👋`;
              npc.speechTimer = 140;
              showToast(
                nextLoc === 'kita'
                  ? `🧸 ${child.name} spielt jetzt fröhlich in der Kita „Sonnenschein“!`
                  : `🏡 Du hast ${child.name} wieder für zu Hause abgeholt!`,
                'success'
              );
              renderQuickActions();
              talkPanel.refresh();
            });
            childRow.appendChild(btn);
          });
        }
      }
    } else {
      quickActionsEl.innerHTML = `
        <button type="button" id="shelterFeedAllBtn" class="btn btn-small btn-primary">🥣 Alle Tierchen füttern &amp; streicheln</button>
        <div class="praktikum-chip-row" data-role="animalRow"></div>
      `;
      quickActionsEl.querySelector('#shelterFeedAllBtn')?.addEventListener('click', feedAllShelterAnimals);
      const row = quickActionsEl.querySelector('[data-role="animalRow"]');
      SHELTER_ANIMALS.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `praktikum-choice-btn${caredAnimals.has(a.id) ? ' active' : ''}`;
        b.textContent = `${a.icon} ${a.name}${caredAnimals.has(a.id) ? ' ✓' : ''}`;
        b.addEventListener('click', () => interactShelterAnimal(a));
        row.appendChild(b);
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
        kind: activeMode
      }
    ];
    if (activeMode === 'kita') {
      FamilyManager.getChildrenAtKita().forEach((c) => {
        list.push({
          id: `child_${c.id}`,
          childId: c.id,
          name: c.name,
          icon: c.ageGroup === 'baby' ? '👶' : '🧒',
          role: 'Dein Kind in der Kita',
          type: 'person',
          kind: 'child',
          childData: c
        });
      });
    }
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
    mountEl: document.getElementById('communityTalkMount'),
    getTargets: getTalkTargets,
    onTalkPerson: async (target, phrase) => {
      player.speechText = phrase;
      player.speechTimer = 135;

      if (/praktikum|aushelfen|mitarbeiten|mithelfen|helfen/i.test(phrase) && target.id === getMeta().npcId) {
        praktikumCtrl.beginNegotiation(phrase);
      }

      if (target.id === getMeta().npcId) {
        npc.speechText = '💭 …';
        npc.speechTimer = 90;
      } else if (target.kind === 'child' && target.childId) {
        childBubbles.set(target.childId, { text: '💭 …', timer: 90 });
      }
      const res = await askPersonAI(target, phrase, {
        scene: activeMode === 'school' ? 'school' : activeMode === 'kita' ? 'kita' : 'animal_shelter'
      });
      if (!res.ok) {
        talkPanel.refresh(`💬 ${target.name} lächelt dich freundlich an.`);
        return;
      }
      if (target.id === getMeta().npcId) {
        npc.speechText = res.bubble;
        npc.speechTimer = 175;
      } else if (target.kind === 'child' && target.childId) {
        childBubbles.set(target.childId, { text: res.bubble, timer: 175 });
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

  function switchMode(mode) {
    praktikumCtrl.reset();
    activeMode = mode === 'shelter' ? 'shelter' : mode === 'kita' ? 'kita' : 'school';
    const meta = getMeta();
    if (titleEl) titleEl.textContent = meta.title;
    if (subtitleEl) subtitleEl.textContent = meta.subtitle;
    if (modeSchoolBtn) modeSchoolBtn.classList.toggle('active', activeMode === 'school');
    if (modeShelterBtn) modeShelterBtn.classList.toggle('active', activeMode === 'shelter');
    if (modeKitaBtn) modeKitaBtn.classList.toggle('active', activeMode === 'kita');

    npc.speechText = activeMode === 'school'
      ? 'Willkommen in der Schule! Lust auf ein Praktikum?'
      : activeMode === 'kita'
        ? 'Willkommen in der Kita Sonnenschein! 🧸'
        : 'Hallo im Tierheim! Möchtest du ein Praktikum absprechen?';
    npc.speechTimer = 145;
    if (statusEl) {
      statusEl.textContent = activeMode === 'school'
        ? 'Willkommen in der 🏫 Schule! Sprich mit Frau Sommer dein Praktikum ab oder löse die Tafel.'
        : activeMode === 'kita'
          ? 'Willkommen in der 🧸 Kita „Sonnenschein“! Spiel mit den Kindern, bring dein Kind vorbei oder mach ein Praktikum.'
          : 'Willkommen im 🐶 Tierheim! Streichle die Tiere oder sprich mit Leo ein Praktikum ab.';
    }
    renderQuickActions();
    praktikumCtrl.render();
    talkPanel.refresh();
  }

  if (modeSchoolBtn) modeSchoolBtn.addEventListener('click', () => switchMode('school'));
  if (modeShelterBtn) modeShelterBtn.addEventListener('click', () => switchMode('shelter'));
  if (modeKitaBtn) modeKitaBtn.addEventListener('click', () => switchMode('kita'));

  function exitToTown() {
    const fromKey = activeMode === 'shelter'
      ? 'COMMUNITY_SHELTER'
      : activeMode === 'kita'
        ? 'COMMUNITY_KITA'
        : 'COMMUNITY_SCHOOL';
    stateManager.setState('TOWN', { from: fromKey });
  }

  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (player.x <= 105 && player.y <= 295) {
        exitToTown();
        return;
      }
      navigateInRoom(225, 295, () => {
        player.facing = 1;
        praktikumCtrl.beginNegotiation();
      });
    });
  }

  if (backTownBtn) {
    backTownBtn.addEventListener('click', exitToTown);
  }

  if (toHomeBtn) {
    toHomeBtn.addEventListener('click', () => {
      stateManager.setState('HOME', { room: 'living_room' });
    });
  }

  if (canvas) {
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

      // Exit door left
      if (cx <= 95 && cy >= 85 && cy <= 265) {
        navigateInRoom(72, 278, exitToTown);
        return;
      }

      // NPC / Praktikum Desk
      if (cx >= 165 && cx <= 340 && cy <= 280) {
        navigateInRoom(225, 295, () => {
          player.facing = 1;
          praktikumCtrl.beginNegotiation();
        });
        return;
      }

      if (activeMode === 'school') {
        if (cx >= 365 && cx <= 565 && cy <= 190) {
          doSchoolBoard();
          return;
        }
        if (cx >= 585 && cx <= 715 && cy <= 250) {
          doSchoolRead();
          return;
        }
        if (cx >= 725 && cx <= 810 && cy <= 180) {
          doSchoolBell();
          return;
        }
      } else if (activeMode === 'kita') {
        const hitMyChild = kitaPlayerChildSpots.find((s) => Math.abs(cx - s.x) <= 32 && Math.abs(cy - (s.y - 26)) <= 44);
        if (hitMyChild) {
          navigateInRoom(hitMyChild.x, 304, () => {
            player.pose = 'pet';
            player.poseTimer = 26;
            FamilyManager.careForChild(hitMyChild.child.id, 'cuddle');
            childBubbles.set(hitMyChild.child.id, { text: 'Hab dich lieb! ❤️', timer: 130 });
            spawnFX('#f97316', hitMyChild.x, hitMyChild.y - 30, 8);
            talkPanel.selectTarget(`child_${hitMyChild.child.id}`, `🤗 Du knuddelst ${hitMyChild.child.name} liebevoll!`);
          });
          return;
        }
        const hitNpcKid = KITA_KIDS.find((k) => Math.abs(cx - k.x) <= 34 && cy >= 150 && cy <= 265);
        if (hitNpcKid) {
          navigateInRoom(hitNpcKid.x, 295, () => {
            player.pose = 'talk';
            player.poseTimer = 24;
            childBubbles.set(hitNpcKid.id, { text: hitNpcKid.say, timer: 135 });
            spawnFX('#fb923c', hitNpcKid.x, hitNpcKid.y - 28, 6);
            showToast(`🧸 ${hitNpcKid.name}: „${hitNpcKid.say}“`, 'info');
          });
          return;
        }
        if (cx >= 675 && cx <= 815 && cy <= 255) {
          doKitaSnack();
          return;
        }
        if (cx >= 350 && cx <= 660 && cy >= 245 && cy <= 355) {
          doKitaPlay();
          return;
        }
      } else {
        const clickedAnimal = SHELTER_ANIMALS.find((a) => Math.abs(cx - a.x) <= 46 && cy >= 145 && cy <= 260);
        if (clickedAnimal) {
          interactShelterAnimal(clickedAnimal);
          return;
        }
      }

      navigateInRoom(cx, cy, null);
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
    if (stateManager.getState() !== 'COMMUNITY') return;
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
    let mx = 0;
    let my = 0;
    if (keys.left || holdPad.left) mx -= 1;
    if (keys.right || holdPad.right) mx += 1;
    if (keys.up || holdPad.up) my -= 1;
    if (keys.down || holdPad.down) my += 1;

    const speed = 4.6;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      player.x = Math.max(54, Math.min(800, player.x + (mx / len) * speed));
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

    if (npc.speechTimer > 0) npc.speechTimer--;
    if (player.speechTimer > 0) player.speechTimer--;
    if (bellTimer > 0) bellTimer--;
    animalBubbles.forEach((b, k) => {
      b.timer -= 1;
      if (b.timer <= 0) animalBubbles.delete(k);
    });
    childBubbles.forEach((b, k) => {
      b.timer -= 1;
      if (b.timer <= 0) childBubbles.delete(k);
    });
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

    // Reception / Teacher Desk (x: 170..326)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(170, 174, 154, 72, [12]);
    ctx.fill();
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.roundRect(164, 162, 166, 16, [8]);
    ctx.fill();
    ctx.font = '22px sans-serif';
    ctx.fillText(activeMode === 'school' ? '🍎 📚' : activeMode === 'kita' ? '🧸 🎨' : '🐾 🥣', 247, 212);

    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.roundRect(172, 122, 152, 26, [12]);
    ctx.fill();
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      activeMode === 'school'
        ? '👩‍🏫 Lehrer-Pult'
        : activeMode === 'kita'
          ? '🧸 Kita-Leitung'
          : '🐾 Empfang & Pflege',
      248,
      135
    );

    if (activeMode === 'school') {
      // Green Chalkboard
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.roundRect(368, 56, 198, 96, [10]);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 5;
      ctx.stroke();

      const q = SCHOOL_QUESTIONS[questionIdx % SCHOOL_QUESTIONS.length];
      ctx.font = '800 13px "Outfit", sans-serif';
      ctx.fillStyle = '#ecfdf5';
      ctx.fillText('📝 TAFEL', 467, 78);
      ctx.font = '800 20px "Outfit", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(boardSolved ? '✅ Prima!' : q.prompt, 467, 112);

      // Two School Desks
      [405, 505].forEach((dx, idx) => {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.roundRect(dx, 192, 68, 34, [6]);
        ctx.fill();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '15px sans-serif';
        ctx.fillText(idx === 0 ? '👦 📖' : '👧 ✏️', dx + 34, 180);
      });

      // Reading Corner Bookshelf (x: 592..708)
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(594, 96, 112, 146, [10, 10, 4, 4]);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(604, 114, 92, 34);
      ctx.fillRect(604, 160, 92, 34);
      ctx.font = '17px sans-serif';
      ctx.fillText('📕 📗 📘', 650, 131);
      ctx.fillText('📙 📖 📒', 650, 177);
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.roundRect(602, 64, 96, 24, [10]);
      ctx.fill();
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('📚 Leseecke', 650, 76);

      // School Bell (x: 760)
      const swing = bellTimer > 0 ? Math.sin(animFrame * 0.6) * 0.25 : 0;
      ctx.save();
      ctx.translate(765, 102);
      ctx.rotate(swing);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 12, 16, Math.PI, 0);
      ctx.lineTo(20, 26);
      ctx.lineTo(-20, 26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#92400e';
      ctx.fillText('🔔 Glocke', 765, 148);
    } else if (activeMode === 'kita') {
      // Kita Sonnenschein Playroom Interior
      // Bunting garlands on top wall
      const garlandCols = ['#f97316', '#f43f5e', '#10b981', '#38bdf8', '#fbbf24'];
      for (let gx = 365; gx <= 795; gx += 34) {
        ctx.fillStyle = garlandCols[Math.floor((gx - 365) / 34) % garlandCols.length];
        ctx.beginPath();
        ctx.moveTo(gx, 44);
        ctx.lineTo(gx + 26, 44);
        ctx.lineTo(gx + 13, 66);
        ctx.closePath();
        ctx.fill();
      }

      // Cozy rainbow sun wall mural
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(445, 126, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 12px "Outfit", sans-serif';
      ctx.fillStyle = '#c2410c';
      ctx.fillText('🌞 KITA SONNENSCHEIN', 485, 86);

      // Colorful Soft Play Rug
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(352, 268, 304, 88, [22]);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Toy blocks & mini slide
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(374, 294, 18, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(394, 294, 18, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(384, 276, 18, 18);

      // Nap mats in back right
      [690, 748].forEach((nx) => {
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.roundRect(nx, 278, 44, 62, [10]);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(nx + 6, 284, 32, 14, [6]);
        ctx.fill();
      });

      // Snack & Craft Table (right)
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.roundRect(682, 178, 124, 52, [12]);
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '18px sans-serif';
      ctx.fillText('🍎 🍌 🥤 🖍️', 744, 204);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.roundRect(692, 144, 104, 22, [10]);
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('🍓 Obst- & Basteltisch', 744, 155);

      // NPC Kita Children
      KITA_KIDS.forEach((kid, idx) => {
        ctx.save();
        ctx.translate(kid.x, kid.y);
        ctx.scale(0.62, 0.62);
        renderCharacter(ctx, 0, 0, kid.config, {
          frame: animFrame + idx * 17,
          pose: 'idle',
          facing: -1
        });
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(kid.x - 28, kid.y + 8, 56, 16, [8]);
        ctx.fill();
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#c2410c';
        ctx.fillText(`🧸 ${kid.name}`, kid.x, kid.y + 16);

        const kb = childBubbles.get(kid.id);
        if (kb && kb.timer > 0) {
          drawCanvasSpeechBubble(ctx, kid.x, kid.y - 68, kb.text, { accent: '#f97316', maxX: w - 8 });
        }
      });

      // Player's Own / Adopted Children brought to Kita!
      kitaPlayerChildSpots = [];
      FamilyManager.getChildrenAtKita().forEach((child, idx) => {
        const cx = 415 + idx * 78;
        const cy = 324 + (idx % 2) * 16;
        const cScale = child.ageGroup === 'baby' ? 0.5 : child.ageGroup === 'toddler' ? 0.56 : 0.62;
        const cfg = buildChildCharConfig(child);
        kitaPlayerChildSpots.push({ child, x: cx, y: cy });

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(cScale, cScale);
        renderCharacter(ctx, 0, 0, cfg, {
          frame: animFrame + idx * 21,
          pose: Math.sin((animFrame + idx * 15) * 0.06) > 0.4 ? 'walk' : 'idle',
          facing: idx % 2 === 0 ? 1 : -1
        });
        ctx.restore();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.roundRect(cx - 34, cy + 8, 68, 17, [8]);
        ctx.fill();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#9a3412';
        ctx.fillText(`💛 ${child.name}`, cx, cy + 16.5);

        const cb = childBubbles.get(child.id);
        if (cb && cb.timer > 0) {
          drawCanvasSpeechBubble(ctx, cx, cy - 66, cb.text, { accent: '#ec4899', maxX: w - 8 });
        }
      });
    } else {
      // Tierheim Cozy Pens for 4 Animals
      SHELTER_ANIMALS.forEach((a) => {
        const cared = caredAnimals.has(a.id);
        ctx.fillStyle = cared ? '#ecfdf5' : '#ffffff';
        ctx.beginPath();
        ctx.roundRect(a.x - 46, 138, 92, 106, [12]);
        ctx.fill();
        ctx.strokeStyle = cared ? '#10b981' : '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Cushion
        ctx.fillStyle = cared ? '#bbf7d0' : '#bae6fd';
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 12, 30, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pet drawing
        drawVectorPet(ctx, a.petRef, a.x, a.y, {
          frame: animFrame,
          tapBounce: cared ? 6 : 0,
          facing: -1,
          scale: 0.92
        });

        // Nameplate above pen
        ctx.fillStyle = cared ? '#059669' : '#0284c7';
        ctx.beginPath();
        ctx.roundRect(a.x - 40, 108, 80, 22, [10]);
        ctx.fill();
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${a.icon} ${a.name}`, a.x, 119);

        const ab = animalBubbles.get(a.id);
        if (ab && ab.timer > 0) {
          drawCanvasSpeechBubble(ctx, a.x, a.y - 54, ab.text, { accent: '#ec4899', maxX: w - 8 });
        }
      });
    }

    // Teacher / Keeper NPC
    ctx.save();
    ctx.translate(npc.x, npc.y);
    ctx.scale(0.86, 0.86);
    renderCharacter(ctx, 0, 0, meta.config, {
      frame: animFrame,
      pose: 'idle',
      facing: npc.facing
    });
    ctx.restore();

    if (npc.speechTimer > 0 && npc.speechText) {
      drawCanvasSpeechBubble(ctx, npc.x, npc.y - 102, npc.speechText, {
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

    // Player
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

  function enterCommunity(payload = {}) {
    activeMode = payload.placeType === 'shelter'
      ? 'shelter'
      : payload.placeType === 'kita'
        ? 'kita'
        : 'school';
    boardSolved = false;
    bookRead = false;
    kitaPlayDone = false;
    kitaSnackDone = false;
    kitaNapDone = false;
    caredAnimals = new Set();
    animalBubbles.clear();
    childBubbles.clear();
    player.x = 118;
    player.y = 332;
    player.facing = 1;
    player.targetX = null;
    player.targetY = null;
    player.pendingAction = null;
    player.speechTimer = 0;
    petFollowers.reset(player.x, player.y + 4);
    if (toastEl) toastEl.classList.add('hidden');
    updateHeaderStats();
    switchMode(activeMode);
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
    if (stateManager.getState() === 'COMMUNITY') {
      updateHeaderStats();
    }
  });

  window.addEventListener('runner:family-updated', () => {
    if (stateManager.getState() === 'COMMUNITY') {
      renderQuickActions();
      talkPanel.refresh();
    }
  });

  stateManager.onStateChange((newState, payload) => {
    if (newState === 'COMMUNITY') {
      enterCommunity(payload || {});
      startLoop();
    } else {
      praktikumCtrl.dispose();
      stopLoop();
    }
  });
}
