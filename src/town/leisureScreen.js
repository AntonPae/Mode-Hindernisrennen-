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
    title: '🌲 Baum-zu-Baum Kletteranlage & Hochseilgarten',
    subtitle: 'Klettere hoch in die Baumkronen, balanciere über Seilbrücken von Baum zu Baum & sause die Seilrutsche hinab!',
    statusDefault: 'Lauf zu Baum 1 (links) und drück ▲ Hoch – oder tippe oben auf eine Baum-Plattform oder Seilbrücke!',
    actionLabel: '🪜 Baum hoch / Weiter',
    accent: '#16a34a'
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
    title: '🎪 Freizeitvereine & Vereinsheim Traumstadt',
    subtitle: 'Tritt Traumstadt-Freizeitvereinen bei, starte Vereins-Treffen & hol dir Vereins-Abzeichen und Münzen!',
    statusDefault: 'Tritt rechts einem Freizeitverein bei, starte ein Vereins-Treffen & sprich mit dem Team!',
    actionLabel: '🎉 Vereins-Treffen',
    accent: '#8b5cf6'
  }
};

const TREETOP_TREES = [
  { id: 'tree1', idx: 0, label: '🌲 Start-Baum 1', x: 145, platY: 222, canopyR: 60, trunkW: 26, bark: '#78350f', leafA: '#15803d', leafB: '#22c55e' },
  { id: 'tree2', idx: 1, label: '🌳 Eiche 2', x: 345, platY: 184, canopyR: 66, trunkW: 28, bark: '#6b2f0e', leafA: '#166534', leafB: '#4ade80' },
  { id: 'tree3', idx: 2, label: '🌲 Riesen-Tanne 3', x: 555, platY: 156, canopyR: 72, trunkW: 30, bark: '#5c280b', leafA: '#14532d', leafB: '#10b981' },
  { id: 'tree4', idx: 3, label: '🏆 Gipfel-Baum 4', x: 760, platY: 192, canopyR: 66, trunkW: 28, bark: '#78350f', leafA: '#15803d', leafB: '#34d399' }
];

const TREE_BRIDGES = [
  { id: 'bridge_1_2', fromIdx: 0, toIdx: 1, style: 'planks', label: '🌉 Hängebrücke 1 → 2', sag: 16 },
  { id: 'bridge_2_3', fromIdx: 1, toIdx: 2, style: 'net', label: '🕸️ Kletternetz 2 → 3', sag: 14 },
  { id: 'bridge_3_4', fromIdx: 2, toIdx: 3, style: 'rope', label: '🤸 Hochseil 3 → 4', sag: 18 }
];

const LEISURE_ORGS = [
  {
    id: 'climb_club',
    name: 'Baumkletter- & Hochseilverein „Wipfelstürmer“',
    icon: '🌲',
    leader: 'Coach Lukas',
    zone: 'climbing',
    accent: '#16a34a',
    desc: 'Große Baum-zu-Baum-Klettertouren, Hängebrücken & Seilrutsche.',
    goalText: 'Klettere von Baum zu Baum bis zu Gipfel-Baum 4 oder nimm die Seilrutsche.',
    reward: 4,
    checkReady: (st) => Boolean(st.climbedWalls?.treetop_summit || st.climbedWalls?.zipline)
  },
  {
    id: 'swim_club',
    name: 'Schwimmverein „Blaue Welle“',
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
    name: 'Kinder- & Familien-Freizeitverein „Sonnenschein“',
    icon: '🏰',
    leader: 'Leiterin Hannah',
    zone: 'playground',
    accent: '#ec4899',
    desc: 'Hüpfburgen-Spaß, Spielplätze, Kita-Ausflüge & Kinderfeste.',
    goalText: 'Hüpfe auf der Hüpfburg & probiere Schaukel oder Rutsche.',
    reward: 4,
    checkReady: (st) => Boolean(st.bouncedCastle && st.playedPlayground)
  },
  {
    id: 'allround_club',
    name: 'Freizeitverein „Traumstadt Aktiv“',
    icon: '🎪',
    leader: 'Leiterin Hannah',
    zone: 'club',
    accent: '#8b5cf6',
    desc: 'Gemeinsame Vereins-Treffen, Sportabzeichen & Nachbarschaftsfeste.',
    goalText: 'Starte ein gemeinsames Vereins-Treffen im Vereinsheim!',
    reward: 4,
    checkReady: (st) => Boolean(st.clubMeetDone)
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
        clubMeetDone: Boolean(raw.clubMeetDone),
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
    clubMeetDone: false,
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
  // treeClimb: mode = 'ground' | 'trunk' | 'canopy' | 'zipline'
  let treeClimb = {
    mode: 'ground',
    trunkTreeIdx: 0,
    trunkProgress: 0,
    canopyX: 145,
    autoTargetX: null,
    summitCelebrated: false,
    ziplineT: 0
  };
  let clubMeetTimer = 0;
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
    treeClimb = {
      mode: 'ground',
      trunkTreeIdx: 0,
      trunkProgress: 0,
      canopyX: 145,
      autoTargetX: null,
      summitCelebrated: false,
      ziplineT: 0
    };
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
      player.x = 110;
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

  function getCanopyYForX(cx) {
    const t1 = TREETOP_TREES[0];
    const t4 = TREETOP_TREES[3];
    if (cx <= t1.x) return t1.platY;
    if (cx >= t4.x) return t4.platY;

    for (const br of TREE_BRIDGES) {
      const a = TREETOP_TREES[br.fromIdx];
      const b = TREETOP_TREES[br.toIdx];
      if (cx >= a.x && cx <= b.x) {
        const t = (cx - a.x) / (b.x - a.x);
        const linearY = a.platY + (b.platY - a.platY) * t;
        const sagOffset = Math.sin(t * Math.PI) * br.sag;
        return linearY + sagOffset;
      }
    }
    return t1.platY;
  }

  function isOnBridgeSection(cx) {
    return TREETOP_TREES.every((tree) => Math.abs(cx - tree.x) > 22);
  }

  function celebrateTreetopCourse() {
    if (treeClimb.summitCelebrated) return;
    treeClimb.summitCelebrated = true;
    const firstTime = !leisureState.climbedWalls.treetop_summit;
    leisureState.climbedWalls.treetop_summit = true;
    saveLeisureState(leisureState);

    const t4 = TREETOP_TREES[3];
    spawnFX('#fbbf24', t4.x, t4.platY - 46, 20, 4.0, -3.4);
    spawnFX('#22c55e', t4.x, t4.platY - 34, 14, 3.2, -2.5);
    player.speechText = '🔔 Alle 4 Bäume geschafft!!';
    player.speechTimer = 145;

    if (firstTime) {
      BankManager.depositEarned(5, '🌲 Baum-zu-Baum Hochseilgarten');
      ShopManager.recordProgress(0, 2);
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      showToast('🔔 Großartig! Du hast den Baum-zu-Baum-Hochseilgarten bezwungen! +5 🪙 aufs Bankkonto!', 'success');
    } else {
      ShopManager.recordProgress(0, 1);
      showToast('🔔 Super von Baum zu Baum balanciert! Jetzt ab auf die Seilrutsche!', 'success');
    }
    setNpcSpeech('coach_lukas', 'Mega Hochseil-Lauf! 🌲🔔', 175);
    if (statusEl) statusEl.textContent = '🔔 Gipfel-Baum 4 erreicht! Klick auf „⚡ Seilrutsche runter“ oder lauf weiter rechts!';
    renderOrgsBox();
    renderQuickActions();
    updateHeaderStats();
  }

  function startTreeTrunkClimb(treeIdx = 0) {
    if (activeZone !== 'climbing') switchZone('climbing');
    const tree = TREETOP_TREES[treeIdx] || TREETOP_TREES[0];
    player.waypoints = [];
    const beginClimb = () => {
      treeClimb.mode = 'trunk';
      treeClimb.trunkTreeIdx = tree.idx;
      treeClimb.trunkProgress = 0.14;
      treeClimb.autoTargetX = null;
      player.x = tree.x;
      player.facing = 1;
      player.pose = 'climb';
      if (statusEl) {
        statusEl.textContent = `🪜 Du kletterst auf ${tree.label}! Halte ▲ Hoch bis zur Baum-Plattform!`;
      }
      renderQuickActions();
    };
    if (treeClimb.mode === 'canopy' || treeClimb.mode === 'zipline') {
      return;
    }
    if (Math.abs(player.x - tree.x) > 36 || treeClimb.mode === 'trunk') {
      treeClimb.mode = 'ground';
      player.y = 374;
      player.waypoints = [{ x: tree.x, y: 374 }];
      player.pendingCallback = beginClimb;
    } else {
      beginClimb();
    }
  }

  function climbFullTreeToTreeCourse(targetTreeIdx = 3) {
    if (activeZone !== 'climbing') switchZone('climbing');
    const targetTree = TREETOP_TREES[targetTreeIdx] || TREETOP_TREES[3];
    if (treeClimb.mode === 'ground') {
      startTreeTrunkClimb(0);
      treeClimb.autoTargetX = targetTree.x;
      return;
    }
    if (treeClimb.mode === 'trunk') {
      const startTree = TREETOP_TREES[treeClimb.trunkTreeIdx] || TREETOP_TREES[0];
      treeClimb.mode = 'canopy';
      treeClimb.canopyX = startTree.x;
      treeClimb.autoTargetX = targetTree.x;
      renderQuickActions();
      return;
    }
    if (treeClimb.mode === 'canopy') {
      treeClimb.autoTargetX = targetTree.x;
      if (statusEl) {
        statusEl.textContent = `🌉 Du balancierst hoch oben von Baum zu Baum bis zu ${targetTree.label}!`;
      }
    }
  }

  function startZiplineRide() {
    if (activeZone !== 'climbing') switchZone('climbing');
    if (treeClimb.mode === 'ground') {
      climbFullTreeToTreeCourse(3);
      showToast('🪜 Erst geht’s hoch in die Bäume zur Seilrutsche!', 'info');
      return;
    }
    treeClimb.mode = 'zipline';
    treeClimb.ziplineT = 0;
    treeClimb.autoTargetX = null;
    player.facing = -1;
    player.pose = 'zipline';
    player.speechText = 'Huiiiii! Baum-Seilrutsche! ⚡🌲';
    player.speechTimer = 120;
    if (statusEl) statusEl.textContent = '⚡ Du saust an der langen Seilrutsche von Baum 4 zurück zur Wiese!';
    renderQuickActions();
  }

  function triggerClubMeeting() {
    if (activeZone !== 'club') switchZone('club');
    clubMeetTimer = 150;
    const firstMeet = !leisureState.clubMeetDone;
    leisureState.clubMeetDone = true;
    saveLeisureState(leisureState);

    player.pose = 'talk';
    player.poseTimer = 50;
    player.speechText = 'Schön, dass unser Freizeitverein heute zusammenkommt! 🎪🎉';
    player.speechTimer = 150;
    setNpcSpeech('leader_hannah', 'Willkommen beim Vereins-Treff! 🎪❤️', 170);
    setNpcSpeech('coach_lukas', 'Nächste Tour: Baum-Hochseilgarten! 🌲', 170);
    setNpcSpeech('lifeguard_ben', 'Danach ins Schwimmbecken! 🏊', 170);
    spawnFX('#8b5cf6', 430, 260, 16, 3.8, -2.5);
    spawnFX('#fbbf24', 320, 280, 12, 3.4, -2.4);

    if (firstMeet) {
      BankManager.depositEarned(3, '🎪 Freizeitvereins-Treffen');
      ShopManager.recordProgress(0, 2);
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      showToast('🎉 Tolles Vereins-Treffen in Traumstadt! +3 🪙 fürs Bankkonto!', 'success');
    } else {
      ShopManager.recordProgress(0, 1);
      showToast('🎉 Ihr plant gemeinsam den nächsten Vereins-Ausflug! (+XP)', 'success');
    }
    renderOrgsBox();
    updateHeaderStats();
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
      const climbBtn = document.createElement('button');
      climbBtn.type = 'button';
      climbBtn.className = 'btn btn-small btn-primary';
      climbBtn.textContent = treeClimb.mode === 'canopy'
        ? '🔔 Bis Gipfel-Baum 4 balancieren'
        : '🪜 Baum 1 hoch & von Baum zu Baum!';
      climbBtn.addEventListener('click', () => climbFullTreeToTreeCourse(3));
      quickActionsEl.appendChild(climbBtn);

      if (treeClimb.mode === 'canopy') {
        const zipBtn = document.createElement('button');
        zipBtn.type = 'button';
        zipBtn.className = 'btn btn-small btn-earn';
        zipBtn.textContent = '⚡ Über Seilrutsche runter sausen!';
        zipBtn.addEventListener('click', startZiplineRide);
        quickActionsEl.appendChild(zipBtn);

        const downBtn = document.createElement('button');
        downBtn.type = 'button';
        downBtn.className = 'btn btn-small btn-secondary';
        downBtn.textContent = '⬇️ Über Baumleiter absteigen';
        downBtn.addEventListener('click', () => {
          treeClimb.mode = 'ground';
          treeClimb.autoTargetX = null;
          player.y = 374;
          player.pose = 'idle';
          renderQuickActions();
        });
        quickActionsEl.appendChild(downBtn);
      } else if (treeClimb.mode === 'ground') {
        TREETOP_TREES.slice(0, 3).forEach((t) => {
          const tb = document.createElement('button');
          tb.type = 'button';
          tb.className = 'btn btn-small btn-home';
          tb.textContent = t.label;
          tb.addEventListener('click', () => startTreeTrunkClimb(t.idx));
          quickActionsEl.appendChild(tb);
        });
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
      const meetBtn = document.createElement('button');
      meetBtn.type = 'button';
      meetBtn.className = 'btn btn-small btn-earn';
      meetBtn.textContent = '🎉 Vereins-Treffen starten (+3 🪙)';
      meetBtn.addEventListener('click', triggerClubMeeting);
      quickActionsEl.appendChild(meetBtn);

      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'btn btn-small btn-primary';
      infoBtn.textContent = '🌲 Zum Baum-Hochseilgarten';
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

    if (clubMeetTimer > 0) clubMeetTimer--;

    // Zone-specific physics & animations
    if (activeZone === 'climbing') {
      if (treeClimb.mode === 'trunk') {
        const tree = TREETOP_TREES[treeClimb.trunkTreeIdx] || TREETOP_TREES[0];
        if (treeClimb.autoTargetX !== null) {
          treeClimb.trunkProgress = Math.min(1, treeClimb.trunkProgress + 0.032);
          player.pose = 'climb';
        } else if (moveUp) {
          treeClimb.trunkProgress = Math.min(1, treeClimb.trunkProgress + 0.022);
          player.pose = 'climb';
        } else if (moveDown) {
          treeClimb.trunkProgress = Math.max(0, treeClimb.trunkProgress - 0.025);
          player.pose = 'climb';
          if (treeClimb.trunkProgress <= 0.02) {
            treeClimb.mode = 'ground';
            player.y = 374;
            player.pose = 'idle';
            renderQuickActions();
          }
        }
        if (treeClimb.mode === 'trunk') {
          player.x = tree.x;
          player.y = 374 - treeClimb.trunkProgress * (374 - tree.platY);
          if (treeClimb.trunkProgress >= 0.98) {
            treeClimb.mode = 'canopy';
            treeClimb.canopyX = tree.x;
            player.x = tree.x;
            player.y = tree.platY;
            player.pose = 'idle';
            if (statusEl) {
              statusEl.textContent = `🌲 Oben auf ${tree.label}! Mit ▶ / ◀ balancierst du über die Seilbrücken von Baum zu Baum!`;
            }
            renderQuickActions();
          }
        }
      } else if (treeClimb.mode === 'canopy') {
        if (moveLeft || moveRight) {
          treeClimb.autoTargetX = null;
        }
        let vx = 0;
        if (moveLeft) {
          vx = -3.4;
          player.facing = -1;
        } else if (moveRight) {
          vx = 3.4;
          player.facing = 1;
        } else if (treeClimb.autoTargetX !== null) {
          const dx = treeClimb.autoTargetX - treeClimb.canopyX;
          if (Math.abs(dx) <= 4) {
            treeClimb.canopyX = treeClimb.autoTargetX;
            treeClimb.autoTargetX = null;
          } else {
            vx = dx > 0 ? 3.2 : -3.2;
            player.facing = dx > 0 ? 1 : -1;
          }
        }

        if (vx !== 0) {
          treeClimb.canopyX = Math.max(TREETOP_TREES[0].x - 16, Math.min(TREETOP_TREES[3].x + 16, treeClimb.canopyX + vx));
          player.x = treeClimb.canopyX;
          player.y = getCanopyYForX(treeClimb.canopyX);
          player.pose = isOnBridgeSection(treeClimb.canopyX) ? 'balance' : 'walk';
        } else {
          player.x = treeClimb.canopyX;
          player.y = getCanopyYForX(treeClimb.canopyX);
          player.pose = isOnBridgeSection(treeClimb.canopyX) ? 'balance' : 'idle';
        }

        // Reaching Baum 4 summit bell!
        if (Math.abs(treeClimb.canopyX - TREETOP_TREES[3].x) <= 22) {
          celebrateTreetopCourse();
        }

        // Pressing Down at any tree trunk climbs back down its ladder!
        if (moveDown) {
          const nearestTree = TREETOP_TREES.find((t) => Math.abs(treeClimb.canopyX - t.x) <= 28);
          if (nearestTree) {
            treeClimb.mode = 'trunk';
            treeClimb.trunkTreeIdx = nearestTree.idx;
            treeClimb.trunkProgress = 0.92;
            treeClimb.autoTargetX = null;
            player.pose = 'climb';
            renderQuickActions();
          }
        }
      } else if (treeClimb.mode === 'zipline') {
        treeClimb.ziplineT += 0.022;
        const t = Math.min(1, treeClimb.ziplineT);
        const startX = TREETOP_TREES[3].x;
        const startY = TREETOP_TREES[3].platY + 26;
        const endX = 215;
        const endY = 374;
        player.x = startX + (endX - startX) * t;
        player.y = startY + (endY - startY) * t;
        player.facing = -1;
        player.pose = 'zipline';
        if (animFrame % 5 === 0) {
          spawnFX('#fde047', player.x, player.y - 78, 2, 1.4, -0.5);
        }
        if (t >= 1) {
          treeClimb.mode = 'ground';
          player.x = endX;
          player.y = 374;
          player.pose = 'idle';
          if (!leisureState.climbedWalls.zipline) {
            leisureState.climbedWalls.zipline = true;
            saveLeisureState(leisureState);
            BankManager.depositEarned(3, '⚡ Baum-Seilrutsche');
            window.dispatchEvent(new CustomEvent('runner:coins-updated'));
            showToast('⚡ Juhu! Lange Baum-Seilrutsche gemeistert! +3 🪙 aufs Bankkonto!', 'success');
          } else {
            showToast('⚡ Sichere Landung nach der Baum-Seilrutsche!', 'success');
          }
          renderOrgsBox();
          renderQuickActions();
          updateHeaderStats();
        }
      } else if (moveUp) {
        const nearTree = TREETOP_TREES.find((t) => Math.abs(player.x - t.x) <= 44);
        if (nearTree) {
          startTreeTrunkClimb(nearTree.idx);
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
      (activeZone === 'climbing' && treeClimb.mode !== 'ground') ||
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
    // Soft forest hillside in distance
    ctx.save();
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.moveTo(0, 326);
    ctx.quadraticCurveTo(220, 278, 460, 314);
    ctx.quadraticCurveTo(670, 270, w, 318);
    ctx.lineTo(w, 340);
    ctx.lineTo(0, 340);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Lush lawn & forest trail floor
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 325, w, h - 325);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 358, w, 58);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 356, w, 4);
    ctx.fillRect(0, 414, w, 4);

    // 1. Tall Forest Tree Trunks & Climbing Ladders
    TREETOP_TREES.forEach((tree) => {
      ctx.save();
      // Roots & Trunk
      ctx.fillStyle = tree.bark;
      ctx.beginPath();
      ctx.roundRect(tree.x - tree.trunkW / 2, tree.platY - 12, tree.trunkW, 378 - tree.platY + 12, [6]);
      ctx.fill();
      // Bark texture stripes
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tree.x - 4, tree.platY + 12);
      ctx.lineTo(tree.x - 5, 366);
      ctx.moveTo(tree.x + 5, tree.platY + 24);
      ctx.lineTo(tree.x + 4, 368);
      ctx.stroke();

      // Climbing Rungs / Rope Ladder up the trunk!
      ctx.fillStyle = '#fbbf24';
      for (let ry = tree.platY + 14; ry <= 356; ry += 20) {
        ctx.beginPath();
        ctx.roundRect(tree.x - 13, ry, 26, 5, [2]);
        ctx.fill();
      }

      // Lush Multi-Circle Forest Canopy behind platform
      ctx.fillStyle = tree.leafA;
      ctx.beginPath();
      ctx.arc(tree.x - tree.canopyR * 0.45, tree.platY - 38, tree.canopyR * 0.62, 0, Math.PI * 2);
      ctx.arc(tree.x + tree.canopyR * 0.45, tree.platY - 38, tree.canopyR * 0.62, 0, Math.PI * 2);
      ctx.arc(tree.x, tree.platY - 62, tree.canopyR * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = tree.leafB;
      ctx.beginPath();
      ctx.arc(tree.x - tree.canopyR * 0.3, tree.platY - 46, tree.canopyR * 0.45, 0, Math.PI * 2);
      ctx.arc(tree.x + tree.canopyR * 0.3, tree.platY - 46, tree.canopyR * 0.45, 0, Math.PI * 2);
      ctx.arc(tree.x, tree.platY - 68, tree.canopyR * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 2. Elevated Tree-to-Tree Sky Bridges!
    TREE_BRIDGES.forEach((br) => {
      const a = TREETOP_TREES[br.fromIdx];
      const b = TREETOP_TREES[br.toIdx];
      const x1 = a.x + 28;
      const y1 = a.platY;
      const x2 = b.x - 28;
      const y2 = b.platY;

      ctx.save();
      // Upper safety handrail cables
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 30);
      ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 30 + br.sag * 0.65, x2, y2 - 30);
      ctx.stroke();

      // Main bottom walking cables
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + br.sag, x2, y2);
      ctx.stroke();

      const steps = br.style === 'rope' ? 9 : 11;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const bx = x1 + (x2 - x1) * t;
        const by = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * br.sag;
        const railY = y1 - 30 + (y2 - y1) * t + Math.sin(t * Math.PI) * (br.sag * 0.65);

        // Vertical net/safety rope posts
        ctx.strokeStyle = br.style === 'net' ? '#10b981' : '#fcd34d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, railY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Wooden planks or rope footholds
        if (br.style === 'planks' || i % 2 === 0) {
          ctx.fillStyle = br.style === 'net' ? '#a7f3d0' : '#d97706';
          ctx.beginPath();
          ctx.roundRect(bx - 7, by - 3, 14, 6, [2]);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // 3. Long Tree-to-Ground Zipline Cable (Tree 4 -> Meadow!)
    {
      const t4 = TREETOP_TREES[3];
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(t4.x - 10, t4.platY - 46);
      ctx.lineTo(205, 306);
      ctx.stroke();
      // Landing pole on ground
      ctx.fillStyle = '#78350f';
      ctx.fillRect(198, 304, 12, 74);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(148, 308, 108, 20, [10]);
      ctx.fill();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡ Seilrutsche Ziel', 202, 318);
      ctx.restore();
    }

    // 4. Wooden Treehouse Platforms & Summit Bell
    TREETOP_TREES.forEach((tree) => {
      ctx.save();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(tree.x - 34, tree.platY - 4, 68, 13, [6]);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Platform railing posts
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tree.x - 32, tree.platY - 30, 5, 28);
      ctx.fillRect(tree.x + 27, tree.platY - 30, 5, 28);

      // Ground tree label
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.roundRect(tree.x - 58, 384, 116, 22, [11]);
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tree.label, tree.x, 395);

      // Summit Bell on Tree 4
      if (tree.idx === 3) {
        const done = Boolean(leisureState.climbedWalls.treetop_summit);
        ctx.fillStyle = done ? '#10b981' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(tree.x, tree.platY - 56, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '14px sans-serif';
        ctx.fillText(done ? '✅' : '🔔', tree.x, tree.platY - 56);
      }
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
    ctx.fillText('🎪 TRAUMSTADT FREIZEITVEREINE & VEREINSHEIM', 430, 113);

    if (clubMeetTimer > 0) {
      const fCols = ['#ec4899', '#fbbf24', '#38bdf8', '#10b981'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = fCols[(i + Math.floor(animFrame / 10)) % fCols.length];
        ctx.beginPath();
        ctx.moveTo(165 + i * 74, 132);
        ctx.lineTo(185 + i * 74, 132);
        ctx.lineTo(175 + i * 74, 152);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 4 Freizeitvereine Info Boards inside Pavilion
    LEISURE_ORGS.forEach((org, idx) => {
      const bx = 154 + idx * 140;
      const claimed = Boolean(leisureState.claimedOrgs[org.id]);
      ctx.fillStyle = claimed ? '#ecfdf5' : '#ffffff';
      ctx.strokeStyle = claimed ? '#10b981' : org.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, 165, 128, 115, [12]);
      ctx.fill();
      ctx.stroke();
      ctx.font = '24px sans-serif';
      ctx.fillText(org.icon, bx + 64, 198);
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(org.leader, bx + 64, 230);
      ctx.fillStyle = claimed ? '#059669' : '#64748b';
      ctx.fillText(claimed ? '🏆 Abzeichen!' : (leisureState.joinedOrgs[org.id] ? '✓ Mitglied' : 'Beitreten!'), bx + 64, 254);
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
    const inTreetops = activeZone === 'climbing' && treeClimb.mode !== 'ground';
    if (activeZone === 'climbing' && treeClimb.mode === 'zipline') {
      // Zipline trolley pulley above hands
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 76);
      ctx.lineTo(player.x, player.y - 96);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(player.x, player.y - 98, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(0.84, 0.84);
    renderCharacter(ctx, 0, 0, PlayerConfig, {
      frame: animFrame,
      pose: player.pose,
      facing: player.facing,
      diveAngle: player.diveAngle,
      noShadow: inTreetops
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
        // Click on Zipline landing or line -> ride zipline!
        if (treeClimb.mode === 'canopy' && cx <= 255 && cy >= 245 && cy <= 355) {
          startZiplineRide();
          return;
        }
        // Click up in the trees/bridges -> climb & cross from tree to tree!
        if (cy < 285) {
          const nearestTree = TREETOP_TREES.reduce((best, t) =>
            Math.abs(cx - t.x) < Math.abs(cx - best.x) ? t : best
          , TREETOP_TREES[0]);
          if (treeClimb.mode === 'canopy') {
            treeClimb.autoTargetX = Math.max(TREETOP_TREES[0].x, Math.min(TREETOP_TREES[3].x, cx));
          } else {
            climbFullTreeToTreeCourse(nearestTree.idx);
          }
          return;
        }
        // Click on a tree trunk at ground level -> climb up that tree!
        const clickedTree = TREETOP_TREES.find((t) => Math.abs(cx - t.x) <= 44 && cy <= 395);
        if (clickedTree) {
          startTreeTrunkClimb(clickedTree.idx);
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

      if (activeZone === 'climbing' && treeClimb.mode !== 'ground') {
        treeClimb.autoTargetX = Math.max(TREETOP_TREES[0].x, Math.min(TREETOP_TREES[3].x, cx));
        return;
      }

      player.waypoints = [{ x: Math.max(46, Math.min(814, cx)), y: Math.max(346, Math.min(406, cy)) }];
      player.pendingCallback = null;
    });
  }

  // Action & D-Pad Bindings
  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (activeZone === 'climbing') {
        if (treeClimb.mode === 'canopy' && Math.abs(treeClimb.canopyX - TREETOP_TREES[3].x) <= 40) {
          startZiplineRide();
        } else {
          climbFullTreeToTreeCourse(3);
        }
      } else if (activeZone === 'pool') {
        startDivingBoardSequence(poolActivity.boardHeight || '3m');
      } else if (activeZone === 'playground') {
        enterPlaygroundActivity('castle');
      } else {
        triggerClubMeeting();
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
