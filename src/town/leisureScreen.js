import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';
import { PetFollowerController, getPetMeta } from '../home/petCompanion.js';
import { askPersonAI, parsePetCommand } from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';

const LEISURE_STORAGE_KEY = 'runner_leisure_state_v1';

const ZONE_META = {
  climbing: {
    id: 'climbing',
    title: '🧗 Freizeit- & Kletterpark Traumstadt',
    subtitle: 'Klettere auf den Boulder-Felsen, übers Seilnetz und hoch zum Gipfel-Turm mit Glocke!',
    statusDefault: 'Lauf zu einer Kletteranlage und drück ▲ Hoch oder klick direkt auf die Wand zum Klettern!',
    actionLabel: '🧗 Klettern',
    accent: '#f59e0b'
  },
  pool: {
    id: 'pool',
    title: '🏊 Schwimmbecken & Sprungturm',
    subtitle: 'Schwimm deine Bahnen im kühlen Nass oder spring vom 1m- & 3m-Sprungbrett ins Becken!',
    statusDefault: 'Spring direkt ins Schwimmbecken oder klettere links auf den Sprungturm fürs Sprungbrett!',
    actionLabel: '🤿 Sprungbrett',
    accent: '#0284c7'
  },
  playground: {
    id: 'playground',
    title: '🏰 Hüpfburgen & Kinderspielplatz',
    subtitle: 'Tobe auf der großen Hüpfburg, schaukle hoch hinaus, sause die Rutsche hinab & dreh das Karussell!',
    statusDefault: 'Hüpf in der bunten Hüpfburg oder probier Schaukel, Rutsche & Kinder-Karussell!',
    actionLabel: '🦘 Hüpfen / Spielen',
    accent: '#ec4899'
  },
  club: {
    id: 'club',
    title: '🎪 Freizeit-Organisationen & Jugendclub',
    subtitle: 'Tritt Traumstadt-Vereinen bei, meistere Spaß-Aufgaben & hol dir Vereins-Abzeichen und Münzen!',
    statusDefault: 'Tritt rechts einer Freizeit-Organisation bei & sprich mit Hannah, Lukas und Ben!',
    actionLabel: '💬 Mit Team sprechen',
    accent: '#8b5cf6'
  }
};

const CLIMB_WALLS = [
  {
    id: 'boulder',
    label: '🪨 Boulder-Felsen',
    x: 225,
    width: 112,
    height: 148,
    colorA: '#fb923c',
    colorB: '#ea580c',
    reward: 2,
    badge: 'Boulder-Einsteiger'
  },
  {
    id: 'net',
    label: '🕸️ Seilnetz-Parcours',
    x: 455,
    width: 118,
    height: 185,
    colorA: '#10b981',
    colorB: '#047857',
    reward: 3,
    badge: 'Netz-Kletterer'
  },
  {
    id: 'tower',
    label: '🏔️ Gipfel-Kletterturm',
    x: 695,
    width: 118,
    height: 235,
    colorA: '#8b5cf6',
    colorB: '#6d28d9',
    reward: 4,
    badge: 'Gipfel-Stürmer'
  }
];

const LEISURE_ORGS = [
  {
    id: 'climb_club',
    name: 'Alpin- & Kletterverein Traumstadt',
    icon: '🧗',
    leader: 'Coach Lukas',
    zone: 'climbing',
    accent: '#f59e0b',
    desc: 'Gemeinsam Kletterwände & Hochseil-Türme bezwingen.',
    goalText: 'Erklimme mindestens 1 Kletteranlage bis zur Gipfel-Glocke.',
    reward: 4,
    checkReady: (st) => Object.keys(st.climbedWalls || {}).length >= 1
  },
  {
    id: 'swim_club',
    name: 'Schwimmclub „Blaue Welle“',
    icon: '🏊',
    leader: 'Bademeister Ben',
    zone: 'pool',
    accent: '#0284c7',
    desc: 'Schwimm-Training, Bahnen ziehen & Sprungbrett-Kunst.',
    goalText: 'Spring vom Sprungbrett ins Becken & schwimme eine Runde.',
    reward: 4,
    checkReady: (st) => Boolean(st.divedPool && st.swamPool)
  },
  {
    id: 'family_club',
    name: 'Kinder- & Familien-Freizeitbund „Sonnenschein“',
    icon: '🏰',
    leader: 'Leiterin Hannah',
    zone: 'playground',
    accent: '#ec4899',
    desc: 'Hüpfburgen-Spaß, sichere Spielplätze & Kinderfeste.',
    goalText: 'Hüpfe auf der Hüpfburg & probiere ein Spielgerät (Schaukel/Rutsche).',
    reward: 4,
    checkReady: (st) => Boolean(st.bouncedCastle && st.playedPlayground)
  }
];

const LEISURE_STAFF = [
  {
    id: 'coach_lukas',
    name: 'Coach Lukas',
    icon: '🧗',
    role: 'Kletter-Trainer im Freizeitpark',
    zone: 'climbing',
    x: 82,
    y: 374,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_2', hairId: 'hair_2', hairColor: '#78350f' },
      clothes: {
        top: { style: 'hoodie', color: '#f59e0b', stickers: [{ type: 'lightning', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#334155' },
        shoes: { style: 'sneakers', color: '#fef08a' }
      }
    }
  },
  {
    id: 'lifeguard_ben',
    name: 'Bademeister Ben',
    icon: '🛟',
    role: 'Bademeister am Schwimmbecken',
    zone: 'pool',
    x: 785,
    y: 344,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#d97706' },
      clothes: {
        top: { style: 'tshirt', color: '#ef4444', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'shorts', color: '#0284c7' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  },
  {
    id: 'leader_hannah',
    name: 'Hannah',
    icon: '🎪',
    role: 'Leiterin Freizeit-Organisationen',
    zone: 'club',
    x: 245,
    y: 372,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_4', hairId: 'hair_flower', hairColor: '#92400e' },
      clothes: {
        top: { style: 'jacket', color: '#8b5cf6', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#1e293b' },
        shoes: { style: 'sneakers', color: '#f472b6' }
      }
    }
  }
];

const PLAYGROUND_KIDS = [
  {
    id: 'kid_mia',
    name: 'Mia',
    icon: '👧',
    role: 'Kind auf der Hüpfburg',
    activity: 'bounce',
    x: 175,
    y: 316,
    charConfig: {
      body: { height: 0.85, width: 0.9, faceId: 'face_8', hairId: 'hair_3', hairColor: '#b45309' },
      clothes: {
        top: { style: 'sparkle_top', color: '#ec4899', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'shorts', color: '#38bdf8' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  },
  {
    id: 'kid_leo',
    name: 'Lukas',
    icon: '👦',
    role: 'Kind auf der Schaukel',
    activity: 'swing',
    x: 470,
    y: 332,
    charConfig: {
      body: { height: 0.85, width: 0.9, faceId: 'face_2', hairId: 'hair_1', hairColor: '#0f172a' },
      clothes: {
        top: { style: 'tshirt', color: '#10b981', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#475569' },
        shoes: { style: 'sneakers', color: '#fbbf24' }
      }
    }
  },
  {
    id: 'kid_sophie',
    name: 'Sophie',
    icon: '🧒',
    role: 'Kind am Karussell',
    activity: 'carousel',
    x: 760,
    y: 368,
    charConfig: {
      body: { height: 0.85, width: 0.9, faceId: 'face_4', hairId: 'hair_flower', hairColor: '#7c2d12' },
      clothes: {
        top: { style: 'hoodie', color: '#a855f7', stickers: [{ type: 'rainbow', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#1e3a8a' },
        shoes: { style: 'glitter_boots', color: '#fbcfe8' }
      }
    }
  }
];

function loadLeisureState() {
  try {
    const raw = JSON.parse(localStorage.getItem(LEISURE_STORAGE_KEY));
    if (raw && typeof raw === 'object') {
      return {
        joinedOrgs: raw.joinedOrgs || {},
        claimedOrgs: raw.claimedOrgs || {},
        climbedWalls: raw.climbedWalls || {},
        divedPool: Boolean(raw.divedPool),
        swamPool: Boolean(raw.swamPool),
        bouncedCastle: Boolean(raw.bouncedCastle),
        playedPlayground: Boolean(raw.playedPlayground),
        diveCount: Number(raw.diveCount || 0)
      };
    }
  } catch {
    // ignore storage parse issue
  }
  return {
    joinedOrgs: {},
    claimedOrgs: {},
    climbedWalls: {},
    divedPool: false,
    swamPool: false,
    bouncedCastle: false,
    playedPlayground: false,
    diveCount: 0
  };
}

function saveLeisureState(st) {
  try {
    localStorage.setItem(LEISURE_STORAGE_KEY, JSON.stringify(st));
  } catch {
    // ignore quota issues
  }
}

export function setupLeisureScreen(stateManager) {
  const canvas = document.getElementById('leisureCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const titleEl = document.getElementById('leisureTitleEl');
  const subtitleEl = document.getElementById('leisureSubtitleEl');
  const statusEl = document.getElementById('leisureStatusText');
  const coinsValEl = document.getElementById('leisureCoinsVal');
  const levelValEl = document.getElementById('leisureLevelVal');
  const clubCountEl = document.getElementById('leisureClubCountVal');
  const toastEl = document.getElementById('leisureToast');
  const quickActionsEl = document.getElementById('leisureQuickActions');
  const orgsBoxEl = document.getElementById('leisureOrgsBox');

  const zoneBtns = {
    climbing: document.getElementById('leisureZoneClimbingBtn'),
    pool: document.getElementById('leisureZonePoolBtn'),
    playground: document.getElementById('leisureZonePlaygroundBtn'),
    club: document.getElementById('leisureZoneClubBtn')
  };

  const walkLeftBtn = document.getElementById('leisureWalkLeftBtn');
  const walkRightBtn = document.getElementById('leisureWalkRightBtn');
  const walkUpBtn = document.getElementById('leisureWalkUpBtn');
  const walkDownBtn = document.getElementById('leisureWalkDownBtn');
  const actionBtn = document.getElementById('leisureActionBtn');

  const backTownBtn = document.getElementById('leisureBackTownBtn');
  const toHomeBtn = document.getElementById('leisureToHomeBtn');
  const toEditorBtn = document.getElementById('leisureToEditorBtn');

  let rafId = null;
  let animFrame = 0;
  let activeZone = 'climbing';
  let leisureState = loadLeisureState();
  let toastTimer = null;

  // Interactive runtime activity state
  let climbState = { active: false, wallId: null, progress: 0, summitCelebrated: false };
  let poolActivity = {
    mode: 'deck', // 'deck' | 'ladder' | 'board' | 'diving' | 'swimming'
    boardHeight: '3m', // '1m' | '3m'
    ladderProgress: 0,
    diveX: 0,
    diveY: 0,
    diveVx: 0,
    diveVy: 0,
    boardFlex: 0
  };
  let playgroundActivity = {
    mode: 'walk', // 'walk' | 'castle' | 'swing' | 'slide_climb' | 'slide_down' | 'carousel'
    bounceHeight: 0,
    bounceVy: 0,
    swingAngle: 0,
    slideT: 0,
    carouselAngle: 0
  };

  const fxParticles = [];
  const npcSpeeches = new Map();
  const petFollowers = new PetFollowerController();

  const player = {
    x: 140,
    y: 374,
    facing: 1,
    waypoints: [],
    pendingCallback: null,
    pose: 'idle',
    poseTimer: 0,
    speechText: '',
    speechTimer: 0,
    diveAngle: 0.6
  };

  const keys = { left: false, right: false, up: false, down: false };
  const holdPad = { left: false, right: false, up: false, down: false };

  function showToast(msg, type = 'info') {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = `shop-toast shop-toast-${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3200);
  }

  function spawnFX(color, x, y, count = 10, spread = 2.6, vyBase = -2.2) {
    for (let i = 0; i < count; i++) {
      fxParticles.push({
        color,
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * spread,
        vy: vyBase - Math.random() * 2.2,
        r: 2.8 + Math.random() * 2.6,
        life: 40 + Math.floor(Math.random() * 14)
      });
    }
  }

  function setNpcSpeech(id, text, timer = 160) {
    npcSpeeches.set(id, { text, timer });
  }

  function updateHeaderStats() {
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (levelValEl) levelValEl.textContent = ShopManager.getStats().level;
    if (clubCountEl) {
      const joinedCount = Object.values(leisureState.joinedOrgs || {}).filter(Boolean).length;
      clubCountEl.textContent = `${joinedCount}/${LEISURE_ORGS.length}`;
    }
  }

  function getZonePeople() {
    if (activeZone === 'climbing') return [LEISURE_STAFF[0]];
    if (activeZone === 'pool') return [LEISURE_STAFF[1]];
    if (activeZone === 'playground') return [...PLAYGROUND_KIDS, LEISURE_STAFF[2]];
    return [...LEISURE_STAFF];
  }

  function getTalkTargets() {
    const people = getZonePeople().map((p) => ({
      ...p,
      type: 'person',
      kind: p.id.startsWith('kid_') ? 'kid' : 'leisure_staff'
    }));
    const petTargets = [];
    const compIds = petFollowers.followers.map((f) => f.petRef);
    const uniquePets = [...new Set(compIds)];
    if (uniquePets.length > 0) {
      petTargets.push({ id: 'all', type: 'pet', name: 'Alle Tiere', icon: '🐾' });
      uniquePets.forEach((pid) => {
        const m = getPetMeta(pid);
        petTargets.push({ id: pid, type: 'pet', name: m.name, icon: m.icon });
      });
    }
    return [...people, ...petTargets];
  }

  const talkPanel = mountTalkPanel({
    mountEl: document.getElementById('leisureTalkMount'),
    getTargets: getTalkTargets,
    onTalkPerson: async (target, phrase) => {
      player.speechText = phrase;
      player.speechTimer = 135;
      if (player.pose === 'idle' || player.pose === 'walk') {
        player.pose = 'talk';
        player.poseTimer = 22;
      }
      setNpcSpeech(target.id, '💭 …', 90);
      const res = await askPersonAI(target, phrase, { scene: 'leisure', zone: activeZone });
      if (!res.ok) {
        setNpcSpeech(target.id, '😊 …', 60);
        talkPanel.refresh(`💬 ${target.name}: „Schön, dass du heute hier bist!“`);
        return;
      }
      setNpcSpeech(target.id, res.bubble, 190);
      talkPanel.refresh(`${target.icon} ${target.name}: „${res.reply}“`);
      if (statusEl) statusEl.textContent = `💬 ${target.name}: „${res.reply}“`;
    },
    onCommandPet: (target, payload) => {
      const firstPet = petFollowers.followers[0];
      const meta = getPetMeta(target.id === 'all' ? (firstPet?.petRef || 'dog') : (firstPet?.petRef || target.id));
      const parsed = payload.commandId
        ? {
            command: payload.commandId,
            speech: payload.commandId === 'praise' ? `❤️ ${meta.say}` : `${payload.text} 🐾`,
            reply: `${target.name} macht im Freizeitpark mit: „${payload.text}“!`
          }
        : parsePetCommand(payload.text, meta);

      player.speechText = `${target.id === 'all' ? 'Alle' : target.name}: ${payload.text}`;
      player.speechTimer = 115;
      if (player.pose === 'idle' || player.pose === 'walk') {
        player.pose = 'talk';
        player.poseTimer = 20;
      }
      petFollowers.issueCommand(target.id, parsed.command, parsed.speech, { x: player.x, y: player.y });
      talkPanel.refresh(`🐾 ${parsed.reply}`);
      if (statusEl) statusEl.textContent = parsed.reply;
    }
  });

  function resetZoneActivities() {
    climbState = { active: false, wallId: null, progress: 0, summitCelebrated: false };
    poolActivity = {
      mode: 'deck',
      boardHeight: poolActivity.boardHeight || '3m',
      ladderProgress: 0,
      diveX: 0,
      diveY: 0,
      diveVx: 0,
      diveVy: 0,
      boardFlex: 0
    };
    playgroundActivity = {
      mode: 'walk',
      bounceHeight: 0,
      bounceVy: 0,
      swingAngle: 0,
      slideT: 0,
      carouselAngle: 0
    };
    player.waypoints = [];
    player.pendingCallback = null;
    player.pose = 'idle';
    player.poseTimer = 0;

    if (activeZone === 'climbing') {
      player.x = 140;
      player.y = 374;
    } else if (activeZone === 'pool') {
      player.x = 100;
      player.y = 346;
    } else if (activeZone === 'playground') {
      player.x = 340;
      player.y = 372;
    } else {
      player.x = 420;
      player.y = 372;
    }
  }

  function switchZone(zoneId) {
    if (!ZONE_META[zoneId]) return;
    activeZone = zoneId;
    resetZoneActivities();

    Object.entries(zoneBtns).forEach(([id, btn]) => {
      if (btn) btn.classList.toggle('active', id === activeZone);
    });

    const meta = ZONE_META[activeZone];
    if (titleEl) titleEl.textContent = meta.title;
    if (subtitleEl) subtitleEl.textContent = meta.subtitle;
    if (statusEl) statusEl.textContent = meta.statusDefault;
    if (actionBtn) actionBtn.textContent = meta.actionLabel;

    petFollowers.reset(player.x, player.y + 4);
    renderQuickActions();
    renderOrgsBox();
    talkPanel.refresh();
  }

  function celebrateClimbSummit(wall) {
    if (climbState.summitCelebrated) return;
    climbState.summitCelebrated = true;
    const firstTime = !leisureState.climbedWalls[wall.id];
    leisureState.climbedWalls[wall.id] = true;
    saveLeisureState(leisureState);

    spawnFX('#fbbf24', wall.x, 374 - wall.height - 18, 18, 3.8, -3.2);
    spawnFX('#ec4899', wall.x, 374 - wall.height - 10, 12, 3.2, -2.5);
    player.speechText = '🔔 Gipfel geschafft!!';
    player.speechTimer = 140;

    if (firstTime) {
      BankManager.depositEarned(wall.reward, `🧗 ${wall.label}`);
      ShopManager.recordProgress(0, 2);
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      showToast(`🔔 Gipfel-Glocke an ${wall.label} geläutet! +${wall.reward} 🪙 aufs Bankkonto!`, 'success');
    } else {
      ShopManager.recordProgress(0, 1);
      showToast(`🔔 Super geklettert an ${wall.label}! (+XP)`, 'success');
    }
    setNpcSpeech('coach_lukas', 'Stark geklettert! 🔔💪', 170);
    if (statusEl) statusEl.textContent = `🔔 Gipfel von ${wall.label} erreicht! Drück ▼ Runter zum Absteigen.`;
    renderOrgsBox();
    updateHeaderStats();
  }

  function startClimbingWall(wall) {
    if (activeZone !== 'climbing') switchZone('climbing');
    player.waypoints = [];
    const walkToWall = () => {
      climbState = {
        active: true,
        wallId: wall.id,
        progress: 0.14,
        summitCelebrated: false
      };
      player.x = wall.x;
      player.facing = 1;
      player.pose = 'climb';
      if (statusEl) statusEl.textContent = `🧗 Du kletterst an „${wall.label}“! Halte ▲ Hoch oder tippe auf „Weiter hoch klettern“!`;
    };
    if (Math.abs(player.x - wall.x) > 36 || climbState.active) {
      climbState.active = false;
      player.y = 374;
      player.waypoints = [{ x: wall.x, y: 374 }];
      player.pendingCallback = walkToWall;
    } else {
      walkToWall();
    }
  }

  function startDivingBoardSequence(heightMode = null) {
    if (activeZone !== 'pool') switchZone('pool');
    if (heightMode) poolActivity.boardHeight = heightMode;
    const isHigh = poolActivity.boardHeight === '3m';
    const boardY = isHigh ? 218 : 276;

    player.waypoints = [];
    poolActivity.mode = 'ladder';
    poolActivity.ladderProgress = 0;
    poolActivity.boardFlex = 0;
    player.x = 158;
    player.y = 346;
    player.facing = 1;
    player.pose = 'climb';
    if (statusEl) {
      statusEl.textContent = `🪜 Du kletterst auf das ${isHigh ? '3m' : '1m'}-Sprungbrett!`;
    }

    // Smooth guided climb -> walk out on springboard -> jump & dive!
    const stepTimer = setInterval(() => {
      if (stateManager.getState() !== 'LEISURE' || activeZone !== 'pool' || poolActivity.mode !== 'ladder') {
        clearInterval(stepTimer);
        return;
      }
      poolActivity.ladderProgress += 0.055;
      player.y = 346 - (346 - boardY) * Math.min(1, poolActivity.ladderProgress);
      player.pose = 'climb';
      if (poolActivity.ladderProgress >= 1) {
        clearInterval(stepTimer);
        poolActivity.mode = 'board';
        player.pose = 'walk';
        player.x = 175;
        player.y = boardY;
        const walkBoardTimer = setInterval(() => {
          if (stateManager.getState() !== 'LEISURE' || activeZone !== 'pool' || poolActivity.mode !== 'board') {
            clearInterval(walkBoardTimer);
            return;
          }
          player.x += 4.2;
          player.pose = 'walk';
          if (player.x >= 256) {
            clearInterval(walkBoardTimer);
            // Springboard flex & launch!
            poolActivity.mode = 'diving';
            poolActivity.boardFlex = 14;
            poolActivity.diveX = player.x;
            poolActivity.diveY = boardY;
            poolActivity.diveVx = isHigh ? 3.5 : 3.0;
            poolActivity.diveVy = isHigh ? -6.8 : -5.6;
            player.pose = 'dive';
            player.speechText = isHigh ? 'Huiiii! 3m-Sprung! 🤿' : 'Platsch! 💦';
            player.speechTimer = 95;
          }
        }, 30);
      }
    }, 30);
  }

  function jumpIntoPoolSwim() {
    if (activeZone !== 'pool') switchZone('pool');
    poolActivity.mode = 'swimming';
    player.x = 460;
    player.y = 344;
    player.pose = 'swim';
    leisureState.swamPool = true;
    saveLeisureState(leisureState);
    spawnFX('#7dd3fc', player.x, 338, 14, 3.0, -2.5);
    player.speechText = 'Herrlich erfrischend! 🏊';
    player.speechTimer = 110;
    if (statusEl) statusEl.textContent = '🏊 Du schwimmst im Becken! Mit ◀ / ▶ schwimmst du deine Bahnen!';
    renderOrgsBox();
  }

  function enterPlaygroundActivity(mode) {
    if (activeZone !== 'playground') switchZone('playground');
    player.waypoints = [];
    if (mode === 'castle') {
      player.x = 205;
      player.y = 322;
      playgroundActivity.mode = 'castle';
      playgroundActivity.bounceHeight = 10;
      playgroundActivity.bounceVy = -7.2;
      player.pose = 'bounce';
      const firstBounce = !leisureState.bouncedCastle;
      leisureState.bouncedCastle = true;
      saveLeisureState(leisureState);
      if (firstBounce) {
        BankManager.depositEarned(2, '🏰 Hüpfburgen-Spaß');
        window.dispatchEvent(new CustomEvent('runner:coins-updated'));
        showToast('🏰 Juhu! Auf der Hüpfburg getobt! +2 🪙 fürs Bankkonto!', 'success');
      }
      player.speechText = 'Boing! Die Hüpfburg federt mega! 🏰';
      player.speechTimer = 120;
      if (statusEl) statusEl.textContent = '🏰 Du hüpfst fröhlich auf der Hüpfburg! (▲ Hoch für Extra-Salto!)';
    } else if (mode === 'swing') {
      player.x = 470;
      player.y = 330;
      playgroundActivity.mode = 'swing';
      playgroundActivity.swingAngle = 0.2;
      player.pose = 'sit';
      leisureState.playedPlayground = true;
      saveLeisureState(leisureState);
      player.speechText = 'Höher schaukeln! 🌳✨';
      player.speechTimer = 120;
      if (statusEl) statusEl.textContent = '🎠 Du schaukelst auf dem Kinderspielplatz! Mit ◀ / ▶ kannst du absteigen.';
    } else if (mode === 'slide') {
      playgroundActivity.mode = 'slide_climb';
      playgroundActivity.slideT = 0;
      player.x = 582;
      player.y = 372;
      player.facing = 1;
      player.pose = 'climb';
      leisureState.playedPlayground = true;
      saveLeisureState(leisureState);
      if (statusEl) statusEl.textContent = '🛝 Du kletterst die Rutsche hoch und saust gleich hinab!';
    }
    renderOrgsBox();
    updateHeaderStats();
  }

  function renderQuickActions() {
    if (!quickActionsEl) return;
    quickActionsEl.innerHTML = '';

    if (activeZone === 'climbing') {
      CLIMB_WALLS.forEach((wall) => {
        const done = Boolean(leisureState.climbedWalls[wall.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-small ${done ? 'btn-home' : 'btn-primary'}`;
        btn.textContent = `${wall.label} ${done ? '✓' : `(+${wall.reward} 🪙)`}`;
        btn.addEventListener('click', () => startClimbingWall(wall));
        quickActionsEl.appendChild(btn);
      });
      if (climbState.active) {
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'btn btn-small btn-earn';
        upBtn.textContent = '🧗 Weiter hoch klettern';
        upBtn.addEventListener('click', () => {
          const wall = CLIMB_WALLS.find((w) => w.id === climbState.wallId);
          if (!wall) return;
          climbState.progress = Math.min(1, climbState.progress + 0.24);
          player.y = 374 - climbState.progress * wall.height;
          player.pose = 'climb';
          if (climbState.progress >= 0.96) celebrateClimbSummit(wall);
        });
        quickActionsEl.appendChild(upBtn);
      }
    } else if (activeZone === 'pool') {
      const dive1Btn = document.createElement('button');
      dive1Btn.type = 'button';
      dive1Btn.className = 'btn btn-small btn-primary';
      dive1Btn.textContent = '🤿 Vom 1m-Sprungbrett springen';
      dive1Btn.addEventListener('click', () => startDivingBoardSequence('1m'));
      quickActionsEl.appendChild(dive1Btn);

      const dive3Btn = document.createElement('button');
      dive3Btn.type = 'button';
      dive3Btn.className = 'btn btn-small btn-earn';
      dive3Btn.textContent = '🚀 Vom 3m-Sprungturm springen';
      dive3Btn.addEventListener('click', () => startDivingBoardSequence('3m'));
      quickActionsEl.appendChild(dive3Btn);

      const swimBtn = document.createElement('button');
      swimBtn.type = 'button';
      swimBtn.className = 'btn btn-small btn-town';
      swimBtn.textContent = '🏊 Direkt im Becken schwimmen';
      swimBtn.addEventListener('click', jumpIntoPoolSwim);
      quickActionsEl.appendChild(swimBtn);
    } else if (activeZone === 'playground') {
      const castleBtn = document.createElement('button');
      castleBtn.type = 'button';
      castleBtn.className = 'btn btn-small btn-primary';
      castleBtn.textContent = '🏰 Auf der Hüpfburg springen';
      castleBtn.addEventListener('click', () => enterPlaygroundActivity('castle'));
      quickActionsEl.appendChild(castleBtn);

      const swingBtn = document.createElement('button');
      swingBtn.type = 'button';
      swingBtn.className = 'btn btn-small btn-home';
      swingBtn.textContent = '🌳 Schaukeln';
      swingBtn.addEventListener('click', () => enterPlaygroundActivity('swing'));
      quickActionsEl.appendChild(swingBtn);

      const slideBtn = document.createElement('button');
      slideBtn.type = 'button';
      slideBtn.className = 'btn btn-small btn-earn';
      slideBtn.textContent = '🛝 Rutschen';
      slideBtn.addEventListener('click', () => enterPlaygroundActivity('slide'));
      quickActionsEl.appendChild(slideBtn);
    } else {
      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'btn btn-small btn-primary';
      infoBtn.textContent = '🧗 Gleich zum Kletterpark';
      infoBtn.addEventListener('click', () => switchZone('climbing'));
      quickActionsEl.appendChild(infoBtn);
    }
  }

  function renderOrgsBox() {
    if (!orgsBoxEl) return;
    orgsBoxEl.innerHTML = '';

    LEISURE_ORGS.forEach((org) => {
      const joined = Boolean(leisureState.joinedOrgs[org.id]);
      const claimed = Boolean(leisureState.claimedOrgs[org.id]);
      const goalReady = org.checkReady(leisureState);

      const card = document.createElement('div');
      card.className = `leisure-org-card${joined ? ' is-joined' : ''}${claimed ? ' is-claimed' : ''}`;
      card.style.borderColor = claimed ? '#10b981' : org.accent;
      card.innerHTML = `
        <div class="leisure-org-head">
          <span class="leisure-org-icon">${org.icon}</span>
          <div class="leisure-org-meta">
            <strong>${org.name}</strong>
            <small>Leitung: ${org.leader} · ${org.desc}</small>
          </div>
          ${claimed
            ? '<span class="leisure-org-badge done">🏆 Abzeichen</span>'
            : joined
              ? '<span class="leisure-org-badge active">✓ Mitglied</span>'
              : '<span class="leisure-org-badge">Offen</span>'}
        </div>
        <p class="leisure-org-goal">🎯 Vereins-Aufgabe: ${org.goalText}</p>
        <div class="leisure-org-actions">
          ${!joined
            ? `<button type="button" data-org-join="${org.id}" class="btn btn-small btn-primary">🤝 Kostenlos beitreten</button>`
            : !claimed && goalReady
              ? `<button type="button" data-org-claim="${org.id}" class="btn btn-small btn-earn">🏆 Vereins-Prämie (+${org.reward} 🪙)</button>`
              : `<button type="button" data-org-go="${org.zone}" class="btn btn-small btn-secondary">${org.icon} Hin gehen &amp; ausprobieren</button>`}
        </div>
      `;
      orgsBoxEl.appendChild(card);
    });

    orgsBoxEl.querySelectorAll('[data-org-join]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orgId = btn.getAttribute('data-org-join');
        const org = LEISURE_ORGS.find((o) => o.id === orgId);
        if (!org) return;
        leisureState.joinedOrgs[org.id] = true;
        saveLeisureState(leisureState);
        spawnFX(org.accent, player.x, player.y - 36, 12);
        updateHeaderStats();
        renderOrgsBox();
        showToast(`🎉 Willkommen im ${org.name}! ${org.leader} freut sich auf dich!`, 'success');
      });
    });

    orgsBoxEl.querySelectorAll('[data-org-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orgId = btn.getAttribute('data-org-claim');
        const org = LEISURE_ORGS.find((o) => o.id === orgId);
        if (!org || leisureState.claimedOrgs[org.id]) return;
        leisureState.claimedOrgs[org.id] = true;
        saveLeisureState(leisureState);
        BankManager.depositEarned(org.reward, `${org.icon} ${org.name}`);
        ShopManager.recordProgress(0, 2);
        window.dispatchEvent(new CustomEvent('runner:coins-updated'));
        spawnFX('#fbbf24', player.x, player.y - 40, 16);
        updateHeaderStats();
        renderOrgsBox();
        showToast(`🏆 Vereins-Abzeichen & +${org.reward} 🪙 vom ${org.name} erhalten!`, 'success');
      });
    });

    orgsBoxEl.querySelectorAll('[data-org-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zone = btn.getAttribute('data-org-go');
        if (zone) switchZone(zone);
      });
    });
  }

  function updateSimulation() {
    animFrame++;

    npcSpeeches.forEach((sp, id) => {
      sp.timer--;
      if (sp.timer <= 0) npcSpeeches.delete(id);
    });
    if (player.speechTimer > 0) player.speechTimer--;
    if (player.poseTimer > 0) player.poseTimer--;

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life--;
      if (p.life <= 0) fxParticles.splice(i, 1);
    }

    const moveLeft = keys.left || holdPad.left;
    const moveRight = keys.right || holdPad.right;
    const moveUp = keys.up || holdPad.up;
    const moveDown = keys.down || holdPad.down;
    const manualInput = moveLeft || moveRight || moveUp || moveDown;

    if (manualInput) {
      player.waypoints = [];
      player.pendingCallback = null;
    }

    // Zone-specific physics & animations
    if (activeZone === 'climbing') {
      if (climbState.active) {
        const wall = CLIMB_WALLS.find((w) => w.id === climbState.wallId);
        if (wall) {
          if (moveUp) {
            climbState.progress = Math.min(1, climbState.progress + 0.018);
            player.pose = 'climb';
            if (climbState.progress >= 0.96) celebrateClimbSummit(wall);
          } else if (moveDown) {
            climbState.progress = Math.max(0, climbState.progress - 0.022);
            player.pose = 'climb';
            if (climbState.progress <= 0.02) {
              climbState.active = false;
              player.y = 374;
              player.pose = 'idle';
              renderQuickActions();
            }
          } else if (moveLeft || moveRight) {
            climbState.active = false;
            player.y = 374;
            renderQuickActions();
          }
          if (climbState.active) {
            player.x = wall.x;
            player.y = 374 - climbState.progress * wall.height;
          }
        }
      } else if (moveUp) {
        const nearWall = CLIMB_WALLS.find((w) => Math.abs(player.x - w.x) <= 52);
        if (nearWall) {
          startClimbingWall(nearWall);
          renderQuickActions();
        }
      }
    } else if (activeZone === 'pool') {
      if (poolActivity.boardFlex > 0) poolActivity.boardFlex *= 0.85;

      if (poolActivity.mode === 'diving') {
        poolActivity.diveX += poolActivity.diveVx;
        poolActivity.diveY += poolActivity.diveVy;
        poolActivity.diveVy += 0.28;
        player.x = poolActivity.diveX;
        player.y = poolActivity.diveY;
        player.pose = 'dive';
        player.diveAngle = Math.max(-0.5, Math.min(1.45, Math.atan2(poolActivity.diveVy, poolActivity.diveVx) + 0.55));

        if (poolActivity.diveY >= 342) {
          poolActivity.mode = 'swimming';
          player.y = 344;
          player.pose = 'swim';
          spawnFX('#ffffff', player.x, 338, 22, 4.4, -3.8);
          spawnFX('#38bdf8', player.x, 338, 18, 3.6, -2.8);
          const firstDive = !leisureState.divedPool;
          leisureState.divedPool = true;
          leisureState.swamPool = true;
          leisureState.diveCount += 1;
          saveLeisureState(leisureState);
          if (firstDive) {
            BankManager.depositEarned(3, '🤿 Sprungbrett-Sprung');
            ShopManager.recordProgress(0, 2);
            window.dispatchEvent(new CustomEvent('runner:coins-updated'));
            showToast(`💦 Perfekter Sprung vom ${poolActivity.boardHeight}-Sprungbrett! +3 🪙 fürs Bankkonto!`, 'success');
          } else {
            showToast(`💦 Klasse Kopfsprung vom ${poolActivity.boardHeight}-Sprungbrett!`, 'success');
          }
          setNpcSpeech('lifeguard_ben', '10/10 Sprung! 🛟👏', 160);
          renderOrgsBox();
          updateHeaderStats();
        }
      } else if (poolActivity.mode === 'swimming' || (player.x >= 242 && player.x <= 738 && player.y >= 330)) {
        poolActivity.mode = 'swimming';
        if (!leisureState.swamPool) {
          leisureState.swamPool = true;
          saveLeisureState(leisureState);
          renderOrgsBox();
        }
        let vx = 0;
        if (moveLeft) { vx = -3.4; player.facing = -1; }
        if (moveRight) { vx = 3.4; player.facing = 1; }
        player.x = Math.max(246, Math.min(732, player.x + vx));
        player.y = 342 + Math.sin(animFrame * 0.12) * 3;
        player.pose = 'swim';
        if (vx !== 0 && animFrame % 8 === 0) {
          spawnFX('#bae6fd', player.x - player.facing * 20, 340, 3, 1.5, -1.2);
        }
        // Climb out on left or right pool ladder
        if ((moveLeft && player.x <= 252) || (moveRight && player.x >= 726)) {
          poolActivity.mode = 'deck';
          player.x = player.x < 480 ? 222 : 752;
          player.y = 346;
          player.pose = 'idle';
        }
      }
    } else if (activeZone === 'playground') {
      playgroundActivity.carouselAngle += 0.032;

      if (playgroundActivity.mode === 'castle') {
        playgroundActivity.bounceHeight += -playgroundActivity.bounceVy;
        playgroundActivity.bounceVy += 0.42;
        if (playgroundActivity.bounceHeight <= 0) {
          playgroundActivity.bounceHeight = 0;
          playgroundActivity.bounceVy = moveUp ? -9.4 : -6.6;
          spawnFX('#f472b6', player.x, 326, 6, 2.2, -1.5);
        }
        player.pose = 'bounce';
        player.y = 324 - playgroundActivity.bounceHeight;
        if (moveLeft) {
          player.x = Math.max(105, player.x - 3.6);
          player.facing = -1;
        } else if (moveRight) {
          player.x = Math.min(315, player.x + 3.6);
          player.facing = 1;
        }
        if (moveDown) {
          playgroundActivity.mode = 'walk';
          player.y = 372;
          player.pose = 'idle';
        }
      } else if (playgroundActivity.mode === 'swing') {
        playgroundActivity.swingAngle = Math.sin(animFrame * 0.085) * 0.52;
        player.x = 470 + Math.sin(playgroundActivity.swingAngle) * 36;
        player.y = 334 - (1 - Math.cos(playgroundActivity.swingAngle)) * 18;
        player.pose = 'sit';
        if (moveLeft || moveRight || moveDown) {
          playgroundActivity.mode = 'walk';
          player.y = 372;
          player.pose = 'idle';
        }
      } else if (playgroundActivity.mode === 'slide_climb') {
        playgroundActivity.slideT += 0.04;
        player.x = 582;
        player.y = 372 - playgroundActivity.slideT * 130;
        player.pose = 'climb';
        if (playgroundActivity.slideT >= 1) {
          playgroundActivity.mode = 'slide_down';
          playgroundActivity.slideT = 0;
          player.speechText = 'Huiiiii! 🛝';
          player.speechTimer = 95;
        }
      } else if (playgroundActivity.mode === 'slide_down') {
        playgroundActivity.slideT += 0.045;
        const t = Math.min(1, playgroundActivity.slideT);
        player.x = 585 + t * 102;
        player.y = 244 + t * t * 128;
        player.pose = 'sit';
        if (t >= 1) {
          playgroundActivity.mode = 'walk';
          player.y = 372;
          player.pose = 'idle';
          spawnFX('#fbbf24', player.x, 368, 8);
        }
      }
    }

    // Standard walking movement when not locked inside an apparatus
    const lockedInApparatus =
      (activeZone === 'climbing' && climbState.active) ||
      (activeZone === 'pool' && poolActivity.mode !== 'deck') ||
      (activeZone === 'playground' && playgroundActivity.mode !== 'walk');

    if (!lockedInApparatus) {
      let vx = 0;
      let vy = 0;
      if (moveLeft) vx -= 1;
      if (moveRight) vx += 1;
      if (moveUp) vy -= 0.7;
      if (moveDown) vy += 0.7;

      if (vx !== 0 || vy !== 0) {
        const nextX = Math.max(46, Math.min(814, player.x + vx * 4.5));
        const minY = activeZone === 'pool' ? 332 : 346;
        const maxY = activeZone === 'pool' ? 378 : 408;
        const nextY = Math.max(minY, Math.min(maxY, player.y + vy * 3.2));
        if (vx !== 0) player.facing = vx > 0 ? 1 : -1;
        player.x = nextX;
        player.y = nextY;
        player.pose = 'walk';

        // Walking directly into Pool water triggers swimming!
        if (activeZone === 'pool' && player.x >= 242 && player.x <= 738 && player.y >= 332) {
          poolActivity.mode = 'swimming';
          player.pose = 'swim';
          spawnFX('#bae6fd', player.x, 338, 10);
        }
        // Walking onto Hüpfburg in playground triggers bouncy mode!
        if (activeZone === 'playground' && player.x >= 115 && player.x <= 295 && player.y <= 356) {
          enterPlaygroundActivity('castle');
        }
      } else if (player.waypoints.length > 0) {
        const wp = player.waypoints[0];
        const dx = wp.x - player.x;
        const dy = wp.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          player.x = wp.x;
          player.y = wp.y;
          player.waypoints.shift();
          if (player.waypoints.length === 0) {
            player.pose = 'idle';
            const cb = player.pendingCallback;
            player.pendingCallback = null;
            if (cb) cb();
          }
        } else {
          player.x += (dx / dist) * 4.6;
          player.y += (dy / dist) * 4.6;
          if (Math.abs(dx) > 1) player.facing = dx >= 0 ? 1 : -1;
          player.pose = 'walk';
        }
      } else if (player.poseTimer <= 0) {
        player.pose = 'idle';
      }
    }
  }

  function drawSkyAndParkBackdrop(w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (activeZone === 'pool') {
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.55, '#bae6fd');
      sky.addColorStop(1, '#e0f2fe');
    } else if (activeZone === 'club') {
      sky.addColorStop(0, '#c4b5fd');
      sky.addColorStop(0.55, '#ede9fe');
      sky.addColorStop(1, '#fdf2f8');
    } else {
      sky.addColorStop(0, '#60a5fa');
      sky.addColorStop(0.55, '#bae6fd');
      sky.addColorStop(1, '#dcfce7');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sunny sky orb & soft clouds
    ctx.save();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(w - 78, 62, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    [130, 390, 620].forEach((cx, idx) => {
      const drift = (cx + animFrame * (0.18 + idx * 0.04)) % (w + 120) - 60;
      ctx.beginPath();
      ctx.arc(drift, 58 + idx * 14, 20, 0, Math.PI * 2);
      ctx.arc(drift + 18, 52 + idx * 14, 24, 0, Math.PI * 2);
      ctx.arc(drift + 38, 60 + idx * 14, 18, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawClimbingZone(w, h) {
    // Distant rotating Ferris wheel
    ctx.save();
    const fx = 115;
    const fy = 175;
    const fr = 72;
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = animFrame * 0.012 + (i * Math.PI) / 4;
      const gx = fx + Math.cos(ang) * fr;
      const gy = fy + Math.sin(ang) * fr;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.fillStyle = ['#f43f5e', '#fbbf24', '#38bdf8', '#10b981'][i % 4];
      ctx.beginPath();
      ctx.roundRect(gx - 7, gy - 4, 14, 10, [4]);
      ctx.fill();
    }
    ctx.restore();

    // Lush lawn & boardwalk floor
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 325, w, h - 325);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 355, w, 65);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 353, w, 4);
    ctx.fillRect(0, 418, w, 4);

    // 3 Interactive Kletteranlagen
    CLIMB_WALLS.forEach((wall) => {
      const topY = 374 - wall.height;
      const climbed = Boolean(leisureState.climbedWalls[wall.id]);

      ctx.save();
      if (wall.id === 'net') {
        // Wooden A-frame & climbing rope grid
        ctx.fillStyle = '#92400e';
        ctx.fillRect(wall.x - wall.width / 2, topY, 10, wall.height);
        ctx.fillRect(wall.x + wall.width / 2 - 10, topY, 10, wall.height);
        ctx.fillRect(wall.x - wall.width / 2 - 6, topY - 10, wall.width + 12, 14);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        for (let nx = wall.x - wall.width / 2 + 16; nx <= wall.x + wall.width / 2 - 16; nx += 18) {
          ctx.beginPath();
          ctx.moveTo(nx, topY);
          ctx.lineTo(nx, 370);
          ctx.stroke();
        }
        for (let ny = topY + 18; ny <= 355; ny += 22) {
          ctx.beginPath();
          ctx.moveTo(wall.x - wall.width / 2 + 10, ny);
          ctx.lineTo(wall.x + wall.width / 2 - 10, ny);
          ctx.stroke();
        }
      } else {
        // Textured climbing wall / boulder rock
        const grad = ctx.createLinearGradient(wall.x - wall.width / 2, topY, wall.x + wall.width / 2, 374);
        grad.addColorStop(0, wall.colorA);
        grad.addColorStop(1, wall.colorB);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(wall.x - wall.width / 2, topY, wall.width, wall.height, [18, 18, 4, 4]);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Colorful climbing grips (Klettergriffe)
        const gripColors = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'];
        for (let row = 0; row < Math.floor(wall.height / 24); row++) {
          const gy = topY + 22 + row * 22;
          const gx = wall.x + ((row % 2 === 0 ? -1 : 1) * (14 + (row % 3) * 10));
          ctx.fillStyle = gripColors[row % gripColors.length];
          ctx.beginPath();
          ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Summit Bell Badge at top
      ctx.fillStyle = climbed ? '#10b981' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(wall.x, topY - 14, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(climbed ? '✅' : '🔔', wall.x, topY - 14);

      // Base label
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.roundRect(wall.x - 66, 382, 132, 22, [11]);
      ctx.fill();
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(wall.label, wall.x, 393);
      ctx.restore();
    });
  }

  function drawPoolZone(w, h) {
    // Poolside tiled deck
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 326, w, h - 326);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    for (let tx = 0; tx < w; tx += 44) {
      ctx.beginPath();
      ctx.moveTo(tx, 326);
      ctx.lineTo(tx, h);
      ctx.stroke();
    }

    // Swimming Pool Basin (x: 238..742, y: 334..450)
    ctx.save();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(236, 334, 508, 120, [14]);
    ctx.fill();
    const waterGrad = ctx.createLinearGradient(0, 338, 0, 448);
    waterGrad.addColorStop(0, '#38bdf8');
    waterGrad.addColorStop(0.5, '#0ea5e9');
    waterGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.roundRect(242, 338, 496, 110, [10]);
    ctx.fill();

    // Animated water ripples & lane buoys
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let wx = 260; wx < 720; wx += 48) {
      const waveY = 350 + Math.sin(animFrame * 0.08 + wx * 0.04) * 3;
      ctx.beginPath();
      ctx.moveTo(wx, waveY);
      ctx.quadraticCurveTo(wx + 14, waveY - 4, wx + 28, waveY);
      ctx.stroke();
    }
    for (let bx = 260; bx < 724; bx += 22) {
      ctx.fillStyle = (bx / 22) % 2 === 0 ? '#f43f5e' : '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, 388 + Math.sin(animFrame * 0.09 + bx) * 1.5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pool entry metal ladder on right
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(718, 326);
    ctx.lineTo(718, 362);
    ctx.moveTo(732, 326);
    ctx.lineTo(732, 362);
    ctx.stroke();

    // Multi-height Diving Tower & Springboards (Sprungbrett 1m & 3m!) on Left!
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(142, 206, 10, 140);
    ctx.fillRect(172, 206, 10, 140);
    // Ladder rungs
    ctx.fillStyle = '#e2e8f0';
    for (let ry = 218; ry <= 332; ry += 18) {
      ctx.fillRect(148, ry, 28, 4);
    }

    // 1m & 3m Sprungbrett planks
    [
      { label: '1m', y: 276, active: poolActivity.boardHeight === '1m' },
      { label: '3m', y: 218, active: poolActivity.boardHeight === '3m' }
    ].forEach((b) => {
      const flex = b.active ? poolActivity.boardFlex : 0;
      ctx.strokeStyle = b.active ? '#fbbf24' : '#cbd5e1';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(168, b.y);
      ctx.quadraticCurveTo(222, b.y + flex * 0.35, 266, b.y + flex);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, 128, b.y + 4);
    });

    // Pool Sign
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(410, 294, 176, 26, [12]);
    ctx.fill();
    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏊 SCHWIMMBECKEN', 498, 307);
    ctx.restore();
  }

  function drawPlaygroundZone(w, h) {
    // Grassy park & soft playground sand patch
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 326, w, h - 326);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.roundRect(380, 344, 445, 92, [28]);
    ctx.fill();

    // 1. Giant Colorful Hüpfburg (x: 95..310)
    ctx.save();
    const squash = playgroundActivity.mode === 'castle' && playgroundActivity.bounceHeight < 10 ? 4 : 0;
    // Left & Right Castle Turrets
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.roundRect(96, 212, 46, 136, [14, 14, 6, 6]);
    ctx.roundRect(268, 212, 46, 136, [14, 14, 6, 6]);
    ctx.fill();
    // Turret cones
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(92, 214);
    ctx.lineTo(119, 174);
    ctx.lineTo(146, 214);
    ctx.closePath();
    ctx.moveTo(264, 214);
    ctx.lineTo(291, 174);
    ctx.lineTo(318, 214);
    ctx.closePath();
    ctx.fill();
    // Main inflatable base & bounce mat
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(126, 250 + squash, 158, 98 - squash, [16, 16, 8, 8]);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(138, 310 + squash, 134, 34 - squash, [12]);
    ctx.fill();
    // Label
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(142, 224, 126, 22, [11]);
    ctx.fill();
    ctx.font = '800 10.5px "Outfit", sans-serif';
    ctx.fillStyle = '#be185d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏰 HÜPFBURG', 205, 235);
    ctx.restore();

    // 2. Schaukel (Swing Set at x: 470)
    ctx.save();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(418, 368);
    ctx.lineTo(445, 218);
    ctx.lineTo(495, 218);
    ctx.lineTo(522, 368);
    ctx.stroke();
    const swAng = playgroundActivity.mode === 'swing'
      ? playgroundActivity.swingAngle
      : Math.sin(animFrame * 0.06) * 0.36;
    const seatX = 470 + Math.sin(swAng) * 44;
    const seatY = 218 + Math.cos(swAng) * 116;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(460, 218);
    ctx.lineTo(seatX - 10, seatY);
    ctx.moveTo(480, 218);
    ctx.lineTo(seatX + 10, seatY);
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.roundRect(seatX - 16, seatY - 3, 32, 7, [3]);
    ctx.fill();
    ctx.restore();

    // 3. Kinderrutsche (Slide at x: 575..695)
    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(575, 372);
    ctx.lineTo(585, 240);
    ctx.lineTo(605, 240);
    ctx.stroke();
    // Ladder rungs
    ctx.lineWidth = 3;
    for (let ry = 258; ry <= 354; ry += 22) {
      ctx.beginPath();
      ctx.moveTo(576, ry);
      ctx.lineTo(592, ry);
      ctx.stroke();
    }
    // Bright yellow slide chute
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(596, 244);
    ctx.quadraticCurveTo(638, 330, 694, 368);
    ctx.stroke();
    ctx.restore();

    // 4. Dreh-Karussell (x: 765)
    ctx.save();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(765, 374, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const ang = playgroundActivity.carouselAngle + (i * Math.PI) / 2;
      const hx = 765 + Math.cos(ang) * 34;
      const hy = 342 + Math.sin(ang) * 7;
      ctx.beginPath();
      ctx.moveTo(765, 336);
      ctx.lineTo(hx, hy);
      ctx.lineTo(hx, 372 + Math.sin(ang) * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawClubZone(w, h) {
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 326, w, h - 326);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 355, w, 72);

    // Vereinshaus Pavilion
    ctx.save();
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(140, 118, 580, 238, [20, 20, 4, 4]);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8b5cf6';
    ctx.beginPath();
    ctx.roundRect(128, 96, 604, 34, [14]);
    ctx.fill();
    ctx.font = '800 15px "Outfit", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎪 STADT-FREIZEITAMT & TRAUMSTADT VEREINE', 430, 113);

    // 3 Organization Info Boards inside Pavilion
    LEISURE_ORGS.forEach((org, idx) => {
      const bx = 175 + idx * 185;
      const claimed = Boolean(leisureState.claimedOrgs[org.id]);
      ctx.fillStyle = claimed ? '#ecfdf5' : '#ffffff';
      ctx.strokeStyle = claimed ? '#10b981' : org.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, 165, 145, 115, [12]);
      ctx.fill();
      ctx.stroke();
      ctx.font = '26px sans-serif';
      ctx.fillText(org.icon, bx + 72.5, 200);
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(org.leader, bx + 72.5, 232);
      ctx.fillStyle = claimed ? '#059669' : '#64748b';
      ctx.fillText(claimed ? '🏆 Abzeichen!' : (leisureState.joinedOrgs[org.id] ? '✓ Mitglied' : 'Beitreten!'), bx + 72.5, 256);
    });
    ctx.restore();
  }

  function drawScene() {
    if (!ctx || !canvas) return;
    updateSimulation();

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    drawSkyAndParkBackdrop(w, h);
    if (activeZone === 'climbing') drawClimbingZone(w, h);
    else if (activeZone === 'pool') drawPoolZone(w, h);
    else if (activeZone === 'playground') drawPlaygroundZone(w, h);
    else drawClubZone(w, h);

    // Draw Staff & Playground Kids
    const people = getZonePeople();
    people.forEach((person, idx) => {
      let drawX = person.x;
      let drawY = person.y;
      let pPose = npcSpeeches.has(person.id) ? 'talk' : 'idle';
      let pScale = person.id.startsWith('kid_') ? 0.68 : 0.84;

      if (activeZone === 'playground' && person.id.startsWith('kid_')) {
        if (person.activity === 'bounce') {
          const hop = Math.abs(Math.sin(animFrame * 0.09)) * 42;
          drawY = 322 - hop;
          pPose = 'bounce';
        } else if (person.activity === 'swing' && playgroundActivity.mode !== 'swing') {
          const ang = Math.sin(animFrame * 0.06) * 0.36;
          drawX = 470 + Math.sin(ang) * 44;
          drawY = 218 + Math.cos(ang) * 116 + 10;
          pPose = 'sit';
        } else if (person.activity === 'carousel') {
          drawX = 765 + Math.cos(playgroundActivity.carouselAngle + Math.PI) * 32;
          drawY = 370 + Math.sin(playgroundActivity.carouselAngle + Math.PI) * 7;
          pPose = 'jump';
        }
      }

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(pScale, pScale);
      renderCharacter(ctx, 0, 0, person.charConfig, {
        frame: animFrame + idx * 17,
        pose: pPose,
        facing: player.x >= drawX ? 1 : -1
      });
      ctx.restore();

      const sp = npcSpeeches.get(person.id);
      if (sp && sp.timer > 0) {
        drawCanvasSpeechBubble(ctx, drawX, drawY - 96 * pScale, sp.text, {
          accent: ZONE_META[activeZone].accent,
          maxX: w - 12
        });
      }
    });

    // Companion Pets following player (keeping clear of deep pool!)
    petFollowers.update(
      activeZone === 'pool' && poolActivity.mode === 'swimming' ? 215 : player.x,
      activeZone === 'pool' ? 350 : Math.min(408, Math.max(346, player.y + 4)),
      player.facing,
      { minX: 44, maxX: w - 44, minY: 342, maxY: 412 }
    );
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
    ctx.scale(0.84, 0.84);
    renderCharacter(ctx, 0, 0, PlayerConfig, {
      frame: animFrame,
      pose: player.pose,
      facing: player.facing,
      diveAngle: player.diveAngle
    });
    ctx.restore();

    // Water shimmer overlay over lower torso while swimming
    if (activeZone === 'pool' && poolActivity.mode === 'swimming') {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.fillRect(242, 344, 496, 102);
      ctx.restore();
    }

    if (player.speechTimer > 0 && player.speechText) {
      drawCanvasSpeechBubble(ctx, player.x, player.y - 98, player.speechText, {
        accent: '#ec4899',
        maxX: w - 12
      });
    }

    // FX Particles
    fxParticles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / 48);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    rafId = requestAnimationFrame(drawScene);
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

  // Zone Tab Bindings
  Object.entries(zoneBtns).forEach(([id, btn]) => {
    if (btn) btn.addEventListener('click', () => switchZone(id));
  });

  // Navigation Bindings
  if (backTownBtn) {
    backTownBtn.addEventListener('click', () => {
      stateManager.setState('TOWN', { from: 'LEISURE', leisureZone: activeZone });
    });
  }
  if (toHomeBtn) {
    toHomeBtn.addEventListener('click', () => stateManager.setState('HOME', { room: 'living_room' }));
  }
  if (toEditorBtn) {
    toEditorBtn.addEventListener('click', () => stateManager.setState('EDITOR'));
  }

  // Canvas Click Interactions
  if (canvas) {
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

      const petTap = petFollowers.handleTap(cx, cy);
      if (petTap.hit) {
        player.pose = 'pet';
        player.poseTimer = 24;
        talkPanel.selectTarget(petTap.petId, `🐾 ${petTap.meta.name} gestreichelt!`);
        showToast(`❤️ ${petTap.meta.name} hat riesigen Spaß im Freizeitpark!`, 'success');
        return;
      }

      if (activeZone === 'climbing') {
        const clickedWall = CLIMB_WALLS.find((w) => Math.abs(cx - w.x) <= w.width / 2 + 12 && cy <= 390);
        if (clickedWall) {
          startClimbingWall(clickedWall);
          return;
        }
      } else if (activeZone === 'pool') {
        if (cx >= 120 && cx <= 275 && cy >= 195 && cy <= 345) {
          startDivingBoardSequence(cy < 252 ? '3m' : '1m');
          return;
        }
        if (cx >= 242 && cx <= 738 && cy >= 332) {
          jumpIntoPoolSwim();
          return;
        }
      } else if (activeZone === 'playground') {
        if (cx >= 90 && cx <= 320 && cy >= 170 && cy <= 360) {
          enterPlaygroundActivity('castle');
          return;
        }
        if (cx >= 415 && cx <= 525 && cy >= 210 && cy <= 380) {
          enterPlaygroundActivity('swing');
          return;
        }
        if (cx >= 565 && cx <= 705 && cy >= 230 && cy <= 380) {
          enterPlaygroundActivity('slide');
          return;
        }
      }

      player.waypoints = [{ x: Math.max(46, Math.min(814, cx)), y: Math.max(346, Math.min(406, cy)) }];
      player.pendingCallback = null;
    });
  }

  // Action & D-Pad Bindings
  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (activeZone === 'climbing') {
        const wall = CLIMB_WALLS.find((w) => Math.abs(player.x - w.x) <= 65) || CLIMB_WALLS[0];
        startClimbingWall(wall);
      } else if (activeZone === 'pool') {
        startDivingBoardSequence(poolActivity.boardHeight || '3m');
      } else if (activeZone === 'playground') {
        enterPlaygroundActivity('castle');
      } else {
        talkPanel.selectTarget('leader_hannah', '💬 Sprich mit Freizeit-Leiterin Hannah!');
      }
    });
  }

  const bindHold = (btn, dir) => {
    if (!btn) return;
    const on = (e) => { e.preventDefault(); holdPad[dir] = true; };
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
    if (stateManager.getState() !== 'LEISURE') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  window.addEventListener('runner:coins-updated', () => {
    if (stateManager.getState() === 'LEISURE') updateHeaderStats();
  });

  stateManager.onStateChange((newState, payload) => {
    if (newState === 'LEISURE') {
      const requestedZone = payload?.zone || 'climbing';
      switchZone(requestedZone);
      updateHeaderStats();
      startLoop();
    } else {
      stopLoop();
    }
  });
}
