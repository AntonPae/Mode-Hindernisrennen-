import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { HomeManager } from '../home/homeData.js';
import { MailboxManager } from '../mailbox/mailboxData.js';
import { PetFollowerController, getPetMeta } from '../home/petCompanion.js';
import {
  NEW_ACQUAINTANCES,
  SocialManager,
  askPersonAI,
  parsePetCommand
} from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';
import { drawMountVector, drawPlayerWithTransport, drawVehicleVector, getCompanionRideOffsets, getTransportMeta, isCarVariant } from './transportRenderer.js';
import { BankManager } from '../economy/bankData.js';
import { FestivalManager } from './festivalData.js';
import { FleamarketManager } from './fleamarketData.js';
import { PraktikumManager } from './praktikumData.js';

const WORLD_WIDTH = 7780;
const GARDEN_LEFT_X = 280;
const GARDEN_RIGHT_X = 560;
const LEFT_GATE_X = 280;
const RIGHT_GATE_X = 560;
const STREET_START_X = 1170;

const SIDEWALK_MIN_Y = 256;
const SIDEWALK_MAX_Y = 286;
const ROAD_MIN_Y = 314;
const ROAD_MAX_Y = 384;
const ROAD_LANE_LEFT_Y = 328;
const ROAD_LANE_RIGHT_Y = 374;
const LOWER_WALK_MIN_Y = 400;
const LOWER_WALK_MAX_Y = 434;
const GARDEN_PATH_MIN_Y = 286;
const GARDEN_PATH_MAX_Y = 376;
const CROSSWALK_XS = [1350, 1665, 1980, 2295, 2452, 2610, 2925, 3240, 3555, 3870, 4185, 4500, 4815, 5130, 5445, 5760, 6075, 6390, 6720, 7080, 7440];
const CROSSWALK_HALF_W = 26;
const TRAFFIC_LIGHT_XS = [1980, 2925, 3555, 4500, 5130, 5760, 6720];
const RESIDENTIAL_NEIGHBORS = [
  {
    id: 'weber',
    name: 'Herr Weber',
    icon: '🐕',
    role: 'Nachbar & Hundefreund',
    x: 660,
    y: 238,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#78350f' },
      clothes: {
        top: { style: 'jacket', color: '#0284c7', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#334155' },
        shoes: { style: 'sneakers', color: '#f8fafc' }
      }
    }
  },
  {
    id: 'frieda',
    name: 'Oma Frieda',
    icon: '🏡',
    role: 'Nachbarin & Bäckerin',
    x: 845,
    y: 238,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_flower', hairColor: '#cbd5e1' },
      clothes: {
        top: { style: 'princess_coat', color: '#a855f7', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#475569' },
        shoes: { style: 'glitter_boots', color: '#be185d' }
      }
    }
  },
  {
    id: 'kaya',
    name: 'Frau Kaya',
    icon: '🐱',
    role: 'Tierliebhaberin & Gärtnerin',
    x: 1030,
    y: 238,
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_8', hairId: 'hair_crown', hairColor: '#1e1b4b' },
      clothes: {
        top: { style: 'sparkle_top', color: '#10b981', stickers: [{ type: 'rainbow', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'star_jeans', color: '#1e3a8a' },
        shoes: { style: 'wings', color: '#fef08a' }
      }
    }
  }
];

export const TOWN_PLACES = [
  {
    id: 'home',
    label: '🏡 Dein Haus',
    x: 155,
    y: 266,
    targetState: 'HOME',
    badge: 'Betreten',
    color: '#ec4899',
    desc: 'Dein offenes Zuhause (ohne Türen im Weg)'
  },
  {
    id: 'garden',
    label: '🌳 Dein Garten',
    x: 420,
    y: 320,
    targetState: 'HOME_GARDEN',
    badge: 'Durchs Gartentor',
    color: '#10b981',
    desc: 'Eingezäunter Garten mit Gartentor & Blick aufs Haus'
  },
  {
    id: 'neighbors',
    label: '🐾 Nachbarn & Hunde',
    x: 880,
    y: 274,
    targetState: 'PETSITTING',
    badge: 'Hundesitting',
    color: '#8b5cf6',
    desc: 'Herr Weber, Oma Frieda & Frau Kaya warten draußen'
  },
  {
    id: 'supermarket',
    label: '🛒 Supermarkt',
    x: 1350,
    y: 266,
    shopId: 'supermarket',
    badge: 'Essen kaufen',
    color: '#10b981',
    desc: 'Frisches Essen & Zutaten für deinen Kühlschrank'
  },
  {
    id: 'salon',
    label: '💇 Friseurladen',
    x: 1665,
    y: 266,
    shopId: 'salon',
    badge: 'Frisur & Farbe',
    color: '#9333ea',
    desc: 'Neue Frisuren, Haar-Schmuck & bunte Haarfarben'
  },
  {
    id: 'boutique',
    label: '👗 Mode-Boutique',
    x: 1980,
    y: 266,
    shopId: 'boutique',
    badge: 'Kleidung kaufen',
    color: '#db2777',
    desc: 'Outfits, Schuhe, Gesichter, Kräfte & Reise-Welten'
  },
  {
    id: 'furniture',
    label: '🛋️ Möbel & Bau',
    x: 2295,
    y: 266,
    shopId: 'furniture',
    badge: 'Möbel & Zimmer',
    color: '#f59e0b',
    desc: 'Neue Räume, Möbel, Deko, Garten & Haus-Geräte'
  },
  {
    id: 'petshop',
    label: '🐾 Tierhandlung',
    x: 2610,
    y: 266,
    shopId: 'petshop',
    badge: 'Tiere & Reittiere',
    color: '#0ea5e9',
    desc: 'Haustiere, Reittiere (Pony, Pferd, Einhorn), Stall-Zubehör & Futter'
  },
  {
    id: 'vehicles',
    label: '🚗 Fahrzeug-Haus',
    x: 2925,
    y: 266,
    shopId: 'vehicles',
    badge: 'Gefährte',
    color: '#0284c7',
    desc: 'Skateboards, Roller, Fahrräder, Motorräder & Autos – Sparziele fürs echte Leben!'
  },
  {
    id: 'bank',
    label: '🏦 Traum-Bank',
    x: 3240,
    y: 266,
    targetState: 'BANK',
    badge: 'Geld abheben',
    color: '#0369a1',
    desc: 'Hier hebst du dein verdientes Geld vom Bankkonto als Bargeld ab!'
  },
  {
    id: 'cafe',
    label: '🍦 Café & Eisdiele',
    x: 3555,
    y: 266,
    targetState: 'ICECREAM',
    badge: 'Arbeiten',
    color: '#f43f5e',
    desc: 'Eis, Waffeln, warmes Essen & Getränke servieren'
  },
  {
    id: 'fleamarket',
    label: '🧺 Flohmarktstand',
    x: 2452,
    y: 408,
    targetState: 'FLEAMARKET',
    badge: 'Stand aufbauen',
    color: '#f59e0b',
    desc: 'Stell deinen eigenen Flohmarktstand auf & verkauf Sachen an Besucher!'
  },
  {
    id: 'vet',
    label: '🩺 Tierarztpraxis',
    x: 3870,
    y: 266,
    targetState: 'CLINIC',
    clinicType: 'vet',
    badge: 'Tiere heilen',
    color: '#10b981',
    desc: 'Dr. Pfote untersucht deine Haustiere & Reittiere liebevoll!'
  },
  {
    id: 'doctor',
    label: '🏥 Arztpraxis',
    x: 4185,
    y: 266,
    targetState: 'CLINIC',
    clinicType: 'human',
    badge: 'Arzt-Besuch',
    color: '#0284c7',
    desc: 'Dr. Sonnenschein untersucht dich & deine/n Mitbewohner/in!'
  },
  {
    id: 'police',
    label: '🚓 Polizeiwache',
    x: 4500,
    y: 266,
    targetState: 'STATION',
    stationType: 'police',
    badge: 'Wache & Praktikum',
    color: '#1d4ed8',
    desc: 'Polizei-Praktikum, Schulden-Klärung, Kompromiss & Zelle!'
  },
  {
    id: 'fire',
    label: '🚒 Feuerwehrwache',
    x: 4815,
    y: 266,
    targetState: 'STATION',
    stationType: 'fire',
    badge: 'Wache & Praktikum',
    color: '#dc2626',
    desc: 'Feuerwehr-Praktikum & großes rotes Löschfahrzeug!'
  },
  {
    id: 'school',
    label: '🏫 Schule',
    x: 5130,
    y: 266,
    targetState: 'COMMUNITY',
    placeType: 'school',
    badge: 'Schule & Praktikum',
    color: '#059669',
    desc: 'Tafel-Rätsel lösen, lesen & mit Frau Sommer ein Praktikum absprechen!'
  },
  {
    id: 'shelter',
    label: '🐶 Tierheim',
    x: 5445,
    y: 266,
    targetState: 'COMMUNITY',
    placeType: 'shelter',
    badge: 'Tiere & Praktikum',
    color: '#0284c7',
    desc: 'Wuschel, Mimi, Hoppel & Rex pflegen & mit Leo ein Praktikum absprechen!'
  },
  {
    id: 'kita',
    label: '🧸 Kita Sonnenschein',
    x: 5760,
    y: 266,
    targetState: 'COMMUNITY',
    placeType: 'kita',
    badge: 'Kinder & Kita',
    color: '#f97316',
    desc: 'Bring deine Kinder in die Kita, spiele mit Leni, Benny & Maja oder mach ein Praktikum!'
  },
  {
    id: 'parking',
    label: '🅿️ Parkplatz',
    x: 6075,
    y: 266,
    targetState: 'PARKING_LOT',
    badge: 'Einparken',
    color: '#2563eb',
    desc: 'Großer Stadt-Parkplatz für deine Autos, Roller & Reittiere!'
  },
  {
    id: 'stadium',
    label: '🏃 Renn-Stadion',
    x: 6390,
    y: 266,
    targetState: 'BACKGROUND_SELECT',
    badge: 'Rennen starten',
    color: '#eab308',
    desc: 'Rennen durch Traumwelten & Münzen sammeln'
  },
  {
    id: 'climbing_park',
    label: '🌲 Baum-Kletterpark',
    x: 6720,
    y: 266,
    targetState: 'LEISURE',
    leisureZone: 'climbing',
    badge: 'Baum-Klettern & Vereine',
    color: '#f59e0b',
    desc: 'Große Baum-zu-Baum-Kletteranlage im Wald, Seilrutsche & Freizeitvereine!'
  },
  {
    id: 'waterpark',
    label: '🏊 Schwimmbecken & Sprungbrett',
    x: 7080,
    y: 266,
    targetState: 'LEISURE',
    leisureZone: 'pool',
    badge: 'Schwimmen & Springen',
    color: '#0284c7',
    desc: 'Freibad mit großem Schwimmbecken und 1m- & 3m-Sprungbrett!'
  },
  {
    id: 'playground',
    label: '🏰 Hüpfburgen & Spielplatz',
    x: 7440,
    y: 266,
    targetState: 'LEISURE',
    leisureZone: 'playground',
    badge: 'Hüpfen & Spielen',
    color: '#ec4899',
    desc: 'Riesen-Hüpfburg, Schaukel, Rutsche, Karussell & Kinder-Freizeitbund!'
  }
];

export function setupTownScreen(stateManager) {
  const canvas = document.getElementById('townCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const coinsValEl = document.getElementById('townCoinsVal');
  const levelValEl = document.getElementById('townLevelVal');
  const statusEl = document.getElementById('townStatusText');
  const districtBarEl = document.getElementById('townDistrictBar');
  const transportBarEl = document.getElementById('townTransportBar');
  const festivalBannerEl = document.getElementById('townFestivalBanner');
  const praktikumBannerEl = document.getElementById('townPraktikumBanner');
  const enterPlaceBtn = document.getElementById('townEnterBtn');

  const walkLeftBtn = document.getElementById('townWalkLeftBtn');
  const walkRightBtn = document.getElementById('townWalkRightBtn');
  const walkUpBtn = document.getElementById('townWalkUpBtn');
  const walkDownBtn = document.getElementById('townWalkDownBtn');

  const toHomeBtn = document.getElementById('townToHomeBtn');
  const toLeisureBtn = document.getElementById('townToLeisureBtn');
  const toEditorBtn = document.getElementById('townToEditorBtn');

  let rafId = null;
  let animFrame = 0;
  let cameraX = 0;
  let leftGateOpen = 0;
  let rightGateOpen = 0;
  let lastCompletedOutdoorPlaceId = null;

  const player = {
    x: 1310,
    y: 268,
    facing: 1,
    waypoints: [],
    pendingPlace: null,
    pendingCallback: null,
    pose: 'idle',
    poseTimer: 0,
    speechText: '',
    speechTimer: 0
  };

  const npcSpeeches = new Map();
  const petFollowers = new PetFollowerController();

  const townPeople = [
    ...RESIDENTIAL_NEIGHBORS.map((n) => ({
      ...n,
      type: 'person',
      kind: 'neighbor',
      isNewPerson: false
    })),
    ...NEW_ACQUAINTANCES.map((a) => ({
      ...a,
      x: a.townX,
      y: a.townY,
      type: 'person',
      kind: 'acquaintance',
      isNewPerson: true
    }))
  ];

  const setNpcSpeech = (id, text, duration = 150) => {
    npcSpeeches.set(id, { text, timer: duration });
  };

  const getTownTalkTargets = () => {
    // Sort people by proximity to player so nearby people appear first!
    const sortedPeople = [...townPeople].sort(
      (a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)
    );
    const companionIds = HomeManager.getCompanionPets();
    const sitPets = HomeManager.getSittingCompanions();
    const petTargets = [];
    if (companionIds.length + sitPets.length > 0) {
      petTargets.push({ id: 'all', type: 'pet', name: 'Alle Tiere', icon: '🐾' });
      companionIds.forEach((id) => {
        const meta = getPetMeta(id);
        petTargets.push({ id, type: 'pet', name: meta.name, icon: meta.icon });
      });
      sitPets.forEach((sit) => {
        const meta = getPetMeta(sit);
        petTargets.push({ id: sit.id, type: 'pet', name: meta.name, icon: meta.icon });
      });
    }
    return [...sortedPeople, ...petTargets];
  };

  const talkPanel = mountTalkPanel({
    mountEl: document.getElementById('townTalkMount'),
    getTargets: getTownTalkTargets,
    onFocusTarget: (target) => {
      if (target.type === 'person') {
        const standX = target.x + (player.x < target.x ? -44 : 44);
        const standY = target.y >= LOWER_WALK_MIN_Y ? target.y : 268;
        navigateInTown(standX, standY, null, () => {
          player.facing = target.x >= player.x ? 1 : -1;
        });
      }
    },
    onTalkPerson: async (target, phrase) => {
      const standX = target.x + (player.x < target.x ? -44 : 44);
      const standY = target.y >= LOWER_WALK_MIN_Y ? target.y : 268;
      player.facing = target.x >= player.x ? 1 : -1;
      player.speechText = phrase;
      player.speechTimer = 135;
      player.pose = 'talk';
      player.poseTimer = 20;
      setNpcSpeech(target.id, '💭 …', 90);
      if (Math.hypot(player.x - target.x, player.y - target.y) > 130) {
        navigateInTown(standX, standY, null, () => {
          player.facing = target.x >= player.x ? 1 : -1;
        });
      }
      const res = await askPersonAI(target, phrase, { scene: 'town' });
      if (!res.ok) {
        const errMsg = `💬 ${target.name} winkt dir freundlich zu.`;
        setNpcSpeech(target.id, '👋 Schön, dich zu sehen!', 110);
        talkPanel.refresh(errMsg);
        if (statusEl) statusEl.textContent = errMsg;
        return;
      }
      setNpcSpeech(target.id, res.bubble, 200);
      talkPanel.refresh(`${target.icon} ${target.name}: „${res.reply}“`);
      if (res.movedIn) {
        if (statusEl) {
          statusEl.textContent = `🏡 Hurra! ${target.name} wohnt jetzt mit dir zusammen! Klick auf „🏡 Ins Haus“!`;
        }
      } else if (statusEl) {
        statusEl.textContent = `💬 ${target.name}: „${res.reply}“`;
      }
    },
    onMoveInRequest: async (target) => {
      const standX = target.x + (player.x < target.x ? -44 : 44);
      const standY = target.y >= LOWER_WALK_MIN_Y ? target.y : 268;
      player.facing = target.x >= player.x ? 1 : -1;
      player.speechText = 'Wollen wir zusammenziehen? 🏡';
      player.speechTimer = 140;
      player.pose = 'talk';
      player.poseTimer = 24;
      setNpcSpeech(target.id, '💭 …', 90);
      talkPanel.setStatusLine(`💭 ${target.name} überlegt...`);
      if (Math.hypot(player.x - target.x, player.y - target.y) > 130) {
        navigateInTown(standX, standY, null, () => {
          player.facing = target.x >= player.x ? 1 : -1;
        });
      }
      const res = await askPersonAI(target, 'Wollen wir zusammenziehen?', { scene: 'town' });
      if (!res.ok) {
        const errMsg = `💬 ${target.name} überlegt noch – sprich gleich einfach nochmal!`;
        talkPanel.refresh(errMsg);
        if (statusEl) statusEl.textContent = errMsg;
        return;
      }
      setNpcSpeech(target.id, res.bubble, 210);
      talkPanel.refresh(`${target.icon} ${target.name}: „${res.reply}“`);
      if (statusEl) {
        statusEl.textContent = res.movedIn
          ? `🏡 Hurra! ${target.name} ist bei dir eingezogen! Geh ins Haus („🏡 Ins Haus“), um zusammen zu wohnen!`
          : `💬 ${target.name}: „${res.reply}“`;
      }
    },
    onMoveOutRequest: (target) => {
      SocialManager.moveOutRoommate();
      setNpcSpeech(target.id, 'Bis bald in der Stadt! 👋', 150);
      talkPanel.refresh(`👋 ${target.name} ist ausgezogen – ihr bleibt natürlich gute Freunde!`);
      if (statusEl) statusEl.textContent = `👋 ${target.name} wohnt jetzt wieder in der Traumstadt – ihr bleibt Freunde!`;
    },
    onGoHome: () => stateManager.setState('HOME', { room: 'living_room' }),
    onCommandPet: (target, payload) => {
      const firstPet = petFollowers.followers[0];
      const meta = getPetMeta(target.id === 'all' ? (firstPet?.petRef || 'dog') : (firstPet?.petRef || target.id));
      const parsed = payload.commandId
        ? {
            command: payload.commandId,
            speech: payload.commandId === 'praise'
              ? `❤️ ${meta.say}`
              : `${payload.text} 🐾`,
            reply: `${target.name} führt „${payload.text}“ sofort aus!`
          }
        : parsePetCommand(payload.text, meta);

      player.speechText = `${target.id === 'all' ? 'Alle' : target.name}: ${payload.text}`;
      player.speechTimer = 115;
      player.pose = 'talk';
      player.poseTimer = 22;

      petFollowers.issueCommand(target.id, parsed.command, parsed.speech, { x: player.x, y: player.y });
      talkPanel.refresh(`🐾 ${parsed.reply}`);
      if (statusEl) statusEl.textContent = parsed.reply;
    }
  });

  const streetCars = [
    { x: 1320, speed: 1.5, color: '#f43f5e', roof: '#ffe4e6', dir: 1 },
    { x: 2050, speed: 1.25, color: '#0284c7', roof: '#e0f2fe', dir: -1 },
    { x: 2640, speed: 1.65, color: '#fbbf24', roof: '#fef3c7', dir: 1 },
    { x: 3720, speed: 1.4, color: '#10b981', roof: '#d1fae5', dir: 1 },
    { x: 4940, speed: 1.35, color: '#a855f7', roof: '#f3e8ff', dir: -1 }
  ];

  const trafficLights = TRAFFIC_LIGHT_XS.map((x, idx) => ({
    x,
    phase: idx % 2 === 0 ? 'car_green' : 'ped_green',
    timer: idx % 2 === 0 ? 180 + idx * 55 : 140 + idx * 35,
    pedPressed: false
  }));
  let redWarningCooldown = 0;

  function getTrafficLightNear(x, tolerance = 34) {
    return trafficLights.find((tl) => Math.abs(x - tl.x) <= tolerance) || null;
  }

  function pressTrafficLightButton(tl, silent = false) {
    if (!tl) return;
    if (tl.phase === 'ped_green') {
      if (!silent && statusEl) statusEl.textContent = '🟢 Die Fußgänger-Ampel ist schon grün — du kannst rübergehen!';
      return;
    }
    if (!tl.pedPressed) {
      tl.pedPressed = true;
      if (tl.phase === 'car_green' && tl.timer < 420) {
        tl.timer = 420;
      }
      if (!silent) {
        player.speechText = '🚦 Ampel gedrückt!';
        player.speechTimer = 95;
        if (statusEl) statusEl.textContent = '🟡 Ampel-Knopf gedrückt! Gleich wird es für dich grün.';
      }
    }
  }

  const keys = { left: false, right: false, up: false, down: false };
  const holdPad = { left: false, right: false, up: false, down: false };

  function updateCoinsUI() {
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (levelValEl) levelValEl.textContent = ShopManager.getStats().level;
  }

  function getNearestPlace(px, py) {
    let best = null;
    let bestDist = 130;
    TOWN_PLACES.forEach((p) => {
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    });
    return best;
  }

  let lastParkBonusAt = 0;

  function enterPlace(place) {
    if (!place) return;
    if (place.shopId) {
      stateManager.setState('STORE', { shopId: place.shopId, aisle: place.preferredTab || null, from: 'TOWN' });
      return;
    }
    if (place.targetState === 'CLINIC') {
      stateManager.setState('CLINIC', { clinicType: place.clinicType || 'human', from: 'TOWN' });
      return;
    }
    if (place.targetState === 'STATION') {
      stateManager.setState('STATION', { stationType: place.stationType || 'police', from: 'TOWN' });
      return;
    }
    if (place.targetState === 'COMMUNITY') {
      stateManager.setState('COMMUNITY', { placeType: place.placeType || 'school', from: 'TOWN' });
      return;
    }
    if (place.targetState === 'PARKING_LOT') {
      const activeTr = HomeManager.getActiveTransport();
      const vehicles = HomeManager.getOwnedVehicles();
      const mounts = HomeManager.getOwnedMounts();
      if (activeTr) {
        HomeManager.setActiveTransport(null, null);
        const now = Date.now();
        let bonusMsg = '';
        if (now - lastParkBonusAt > 45000) {
          lastParkBonusAt = now;
          ShopManager.addCoins(2);
          window.dispatchEvent(new CustomEvent('runner:coins-updated'));
          bonusMsg = ' (+2 🪙 Ordentlich-Geparkt-Bonus!)';
        }
        player.speechText = `🅿️ Ordentlich eingeparkt!${bonusMsg ? ' +2 🪙' : ''}`;
        player.speechTimer = 140;
        if (statusEl) statusEl.textContent = `🅿️ Gefährt sauber auf dem Parkplatz geparkt!${bonusMsg}`;
      } else if (vehicles.length > 0) {
        const v = vehicles[0];
        HomeManager.setActiveTransport('vehicle', v.id);
        player.speechText = `${v.icon} ${v.name} ausgeparkt!`;
        player.speechTimer = 135;
        if (statusEl) statusEl.textContent = `🅿️ Du hast ${v.icon} ${v.name} vom Parkplatz geholt!`;
      } else if (mounts.length > 0) {
        const m = mounts[0];
        HomeManager.setActiveTransport('mount', m.id);
        player.speechText = `${m.icon} ${m.name} gesattelt!`;
        player.speechTimer = 135;
        if (statusEl) statusEl.textContent = `🅿️ Du hast ${m.icon} ${m.name} am Parkplatz-Rastplatz gesattelt!`;
      } else {
        player.speechText = '🅿️ Großer Parkplatz — schick!';
        player.speechTimer = 130;
        if (statusEl) statusEl.textContent = '🅿️ Hier kannst du Gefährte aus dem 🚗 Fahrzeug-Haus parken!';
      }
      renderTransportBar();
      return;
    }
    if (place.targetState === 'LEISURE') {
      stateManager.setState('LEISURE', { zone: place.leisureZone || 'climbing', from: 'TOWN' });
      return;
    }
    if (place.targetState === 'HOME_GARDEN') {
      stateManager.setState('HOME', { room: 'garden' });
    } else if (place.targetState === 'HOME') {
      stateManager.setState('HOME', { room: 'living_room' });
    } else {
      stateManager.setState(place.targetState);
    }
  }

  function renderFestivalBanner() {
    if (!festivalBannerEl) return;
    const fest = FestivalManager.getActiveFestival();
    if (!fest) {
      festivalBannerEl.classList.add('hidden');
      festivalBannerEl.innerHTML = '';
      return;
    }
    festivalBannerEl.classList.remove('hidden');
    if (fest.kind === 'town') {
      festivalBannerEl.innerHTML = `
        <div class="fest-banner-info">
          <strong>${fest.icon} Stadtfest heute: ${fest.title}!</strong>
          <span>${fest.subtitle}</span>
        </div>
        <button type="button" id="townGoFestBtn" class="btn btn-small btn-primary">
          ${fest.claimedGift ? '✓ Fest-Stand ansehen' : '🎁 Zum Fest-Stand laufen!'}
        </button>
      `;
      festivalBannerEl.querySelector('#townGoFestBtn')?.addEventListener('click', () => {
        navigateInTown(fest.boothX, fest.boothY, null, () => {
          const res = FestivalManager.claimFestivalGift();
          if (res.ok) {
            player.speechText = 'Hurra! Fest-Geschenk! 🎉';
            player.speechTimer = 140;
            if (statusEl) statusEl.textContent = res.festival.giftText;
            renderFestivalBanner();
          } else {
            if (statusEl) statusEl.textContent = `${fest.icon} Du genießt das ${fest.title} auf der Promenade!`;
          }
        });
        if (statusEl) statusEl.textContent = `🎉 Du läufst zum ${fest.boothLabel}!`;
      });
    } else {
      const targetPlace = TOWN_PLACES.find((p) => p.shopId === fest.shopId);
      festivalBannerEl.innerHTML = `
        <div class="fest-banner-info">
          <strong>${fest.icon} Laden-Fest: ${fest.title}</strong>
          <span>${fest.subtitle}</span>
        </div>
        <button type="button" id="townGoShopFestBtn" class="btn btn-small btn-primary">
          🎉 Direkt zum Geschäft!
        </button>
      `;
      festivalBannerEl.querySelector('#townGoShopFestBtn')?.addEventListener('click', () => {
        if (targetPlace) {
          navigateInTown(targetPlace.x, targetPlace.y, targetPlace);
          if (statusEl) statusEl.textContent = `🎉 Du läufst zum Fest bei ${targetPlace.label}!`;
        }
      });
    }
  }

  function executeOutdoorStop(stop, mission) {
    if (!stop || !mission || stop.done) return;
    const dist = Math.hypot(player.x - stop.x, player.y - stop.y);
    if (dist > 78) {
      navigateInTown(stop.x, stop.y, null, () => {
        executeOutdoorStop(stop, PraktikumManager.getActiveOutdoorMission() || mission);
      });
      if (statusEl) statusEl.textContent = `🚶 Unterwegs für dein Praktikum: ${stop.label}…`;
      return;
    }

    player.pose = 'work';
    player.poseTimer = 28;
    const res = PraktikumManager.completeOutdoorStop(stop.id);
    if (!res.ok) {
      renderPraktikumBanner();
      return;
    }

    if (res.missionDone) {
      lastCompletedOutdoorPlaceId = mission.placeId;
      updateCoinsUI();
      const sr = res.stepResult || {};
      player.speechText = '🎉 Straßen-Aufgabe geschafft!';
      player.speechTimer = 155;
      if (statusEl) {
        statusEl.textContent = `✅ ${mission.doneText || stop.label} (+${sr.walletGain || 0} 🪙 Bargeld & +${sr.bankGain || 0} 🪙 Bank)! Kehr jetzt zurück zu ${mission.placeLabel}!`;
      }
    } else {
      player.speechText = stop.doneBubble || `✅ ${stop.label}!`;
      player.speechTimer = 145;
      if (statusEl) {
        statusEl.textContent = `✅ ${stop.label}: „${stop.doneBubble}“ Noch ${res.remainingStops} Station draußen in Traumstadt!`;
      }
    }
    renderPraktikumBanner();
  }

  function renderPraktikumBanner() {
    if (!praktikumBannerEl) return;
    const mission = PraktikumManager.getActiveOutdoorMission();
    if (mission) {
      lastCompletedOutdoorPlaceId = null;
      const doneCount = (mission.stops || []).filter((s) => s.done).length;
      const totalCount = (mission.stops || []).length;
      const nextStop = (mission.stops || []).find((s) => !s.done);
      const ret = PraktikumManager.getReturnNavigation(mission.placeId);

      praktikumBannerEl.classList.remove('hidden');
      praktikumBannerEl.innerHTML = `
        <div class="fest-banner-info">
          <strong>💼 Draußen-Aufgabe · ${mission.placeLabel} (Tag ${mission.currentDay}/${mission.daysTotal} · ${doneCount}/${totalCount})</strong>
          <span>${nextStop ? `Nächster Halt: ${nextStop.icon} ${nextStop.label} (oder tippe aufs Ziel im Bild!)` : 'Alle Ziele erledigt!'}</span>
        </div>
        <div class="town-praktikum-actions">
          ${nextStop ? `<button type="button" id="townPraktikumGoBtn" class="btn btn-small btn-primary">${nextStop.actionLabel}</button>` : ''}
          <button type="button" id="townPraktikumReturnBtn" class="btn btn-small btn-secondary">🔙 Zurück zu ${ret.label}</button>
        </div>
      `;
      praktikumBannerEl.querySelector('#townPraktikumGoBtn')?.addEventListener('click', () => {
        if (nextStop) executeOutdoorStop(nextStop, mission);
      });
      praktikumBannerEl.querySelector('#townPraktikumReturnBtn')?.addEventListener('click', () => {
        stateManager.setState(ret.state, ret.payload);
      });
      return;
    }

    if (lastCompletedOutdoorPlaceId) {
      const ret = PraktikumManager.getReturnNavigation(lastCompletedOutdoorPlaceId);
      praktikumBannerEl.classList.remove('hidden');
      praktikumBannerEl.innerHTML = `
        <div class="fest-banner-info">
          <strong>✅ Straßen-Aufgabe im ${ret.label} geschafft!</strong>
          <span>Geh jetzt zurück an deinen Arbeitsplatz für die nächste Aufgabe oder Feierabend.</span>
        </div>
        <div class="town-praktikum-actions">
          <button type="button" id="townPraktikumReturnDoneBtn" class="btn btn-small btn-primary">🔙 Zurück zu ${ret.label}</button>
          <button type="button" id="townPraktikumDismissBtn" class="btn btn-small btn-secondary">✕</button>
        </div>
      `;
      praktikumBannerEl.querySelector('#townPraktikumReturnDoneBtn')?.addEventListener('click', () => {
        const targetRet = PraktikumManager.getReturnNavigation(lastCompletedOutdoorPlaceId);
        lastCompletedOutdoorPlaceId = null;
        stateManager.setState(targetRet.state, targetRet.payload);
      });
      praktikumBannerEl.querySelector('#townPraktikumDismissBtn')?.addEventListener('click', () => {
        lastCompletedOutdoorPlaceId = null;
        renderPraktikumBanner();
      });
      return;
    }

    praktikumBannerEl.classList.add('hidden');
    praktikumBannerEl.innerHTML = '';
  }

  function getNearestCrosswalkX(x) {
    let best = CROSSWALK_XS[0];
    let bestD = Infinity;
    for (const cx of CROSSWALK_XS) {
      const d = Math.abs(x - cx);
      if (d < bestD) {
        bestD = d;
        best = cx;
      }
    }
    return best;
  }

  function isPointOnCrosswalk(x) {
    return CROSSWALK_XS.some((cx) => Math.abs(x - cx) <= CROSSWALK_HALF_W);
  }

  function canDriveStreetRoad() {
    const tr = getTransportMeta(HomeManager.getActiveTransport());
    return Boolean(tr?.allowRoad);
  }

  function isDrivingCar() {
    const tr = getTransportMeta(HomeManager.getActiveTransport());
    return isCarVariant(tr);
  }

  function putCarOnStreet() {
    if (!isDrivingCar()) return;
    if (player.x < STREET_START_X + 20) {
      player.x = STREET_START_X + 45;
      player.y = ROAD_LANE_RIGHT_Y;
      player.facing = 1;
      player.waypoints = [];
    } else if (player.y < ROAD_MIN_Y || player.y > ROAD_MAX_Y) {
      player.y = player.facing < 0 ? ROAD_LANE_LEFT_Y : ROAD_LANE_RIGHT_Y;
    }
  }

  function snapToTownPath(tx, ty) {
    let x = Math.max(48, Math.min(WORLD_WIDTH - 48, tx));
    let y = Math.max(SIDEWALK_MIN_Y, Math.min(LOWER_WALK_MAX_Y, ty));

    if (isDrivingCar()) {
      x = Math.max(STREET_START_X + 24, Math.min(WORLD_WIDTH - 48, tx));
      if (ty < ROAD_MIN_Y) {
        y = ROAD_LANE_LEFT_Y;
      } else if (ty > ROAD_MAX_Y) {
        y = ROAD_LANE_RIGHT_Y;
      } else {
        y = Math.max(ROAD_MIN_Y, Math.min(ROAD_MAX_Y, ty));
      }
      return { x, y };
    }

    if (x > GARDEN_LEFT_X + 8 && x < GARDEN_RIGHT_X - 8) {
      // Garden area: allow upper sidewalk OR garden stone path
      if (ty <= SIDEWALK_MAX_Y + 6) {
        y = Math.max(SIDEWALK_MIN_Y, Math.min(SIDEWALK_MAX_Y, ty));
      } else {
        y = Math.max(GARDEN_PATH_MIN_Y, Math.min(GARDEN_PATH_MAX_Y, ty));
        // Avoid stepping inside garden flowerbed (x: 318..402, y: 328..366) or apple tree (x: 454..494, y: 300..366)
        if (x >= 316 && x <= 404 && y >= 326 && y <= 368) {
          y = 314;
        }
        if (HomeManager.hasItem('garden', 'apple_tree') && x >= 452 && x <= 496 && y >= 300 && y <= 368) {
          y = 296;
        }
      }
      return { x, y };
    }

    if (x >= STREET_START_X) {
      // Motorized street vehicles (e.g. moped/motorcycle/quad) can drive along the asphalt road as well as sidewalks!
      if (canDriveStreetRoad()) {
        y = Math.max(SIDEWALK_MIN_Y, Math.min(LOWER_WALK_MAX_Y, y));
        return { x, y };
      }
      // Shopping street: upper sidewalk, crosswalks, or lower promenade
      if (y > SIDEWALK_MAX_Y && y < LOWER_WALK_MIN_Y) {
        if (isPointOnCrosswalk(x)) {
          return { x, y };
        }
        // Snap onto upper sidewalk or lower promenade depending on which is closer
        y = y < 342 ? SIDEWALK_MAX_Y - 10 : LOWER_WALK_MIN_Y + 12;
      } else if (y >= LOWER_WALK_MIN_Y) {
        y = Math.max(LOWER_WALK_MIN_Y, Math.min(LOWER_WALK_MAX_Y, y));
      } else {
        y = Math.max(SIDEWALK_MIN_Y, Math.min(SIDEWALK_MAX_Y, y));
      }
      return { x, y };
    }

    // Residential sidewalk outside garden: strictly keep on the sidewalk
    y = Math.max(SIDEWALK_MIN_Y, Math.min(SIDEWALK_MAX_Y, y));
    return { x, y };
  }

  function navigateInTown(tx, ty, pendingPlace = null, pendingCallback = null) {
    if (isDrivingCar() && tx < STREET_START_X) {
      if (pendingPlace || pendingCallback) {
        // Park at the end of the shopping street and hop out to walk into the residential area
        HomeManager.setActiveTransport(null, null);
        renderTransportBar();
        if (statusEl) statusEl.textContent = '🚗 Am Straßenrand geparkt & ausgestiegen – du läufst ins Wohnviertel!';
      } else {
        // Keep car smoothly on the shopping street
        tx = STREET_START_X + 26;
      }
    }

    const dest = snapToTownPath(tx, ty);
    const clampedX = dest.x;
    const clampedY = dest.y;
    const startInGarden = player.x > GARDEN_LEFT_X + 6 && player.x < GARDEN_RIGHT_X - 6 && player.y > SIDEWALK_MAX_Y;
    const endInGarden = clampedX > GARDEN_LEFT_X + 6 && clampedX < GARDEN_RIGHT_X - 6 && clampedY > SIDEWALK_MAX_Y;
    const waypoints = [];
    const onStreetVehicle = canDriveStreetRoad() && player.x >= STREET_START_X && clampedX >= STREET_START_X;

    const gateY = 304;
    // Handle lower promenade <-> upper sidewalk via nearest Zebrastreifen (unless driving a road vehicle on the street!)
    const startOnLower = player.x >= STREET_START_X && player.y >= LOWER_WALK_MIN_Y - 4;
    const endOnLower = clampedX >= STREET_START_X && clampedY >= LOWER_WALK_MIN_Y - 4;
    const startOnCross = player.x >= STREET_START_X && player.y > SIDEWALK_MAX_Y && player.y < LOWER_WALK_MIN_Y;

    if (!onStreetVehicle && startOnLower && !endOnLower) {
      const cwX = getNearestCrosswalkX(player.x);
      waypoints.push({ x: cwX, y: LOWER_WALK_MIN_Y + 10 });
      waypoints.push({ x: cwX, y: 270 });
    } else if (!onStreetVehicle && !startOnLower && endOnLower) {
      if (startInGarden) {
        const gateX = RIGHT_GATE_X;
        waypoints.push({ x: gateX - 24, y: gateY });
        waypoints.push({ x: gateX + 28, y: 270 });
      }
      const cwX = getNearestCrosswalkX(clampedX);
      waypoints.push({ x: cwX, y: 270 });
      waypoints.push({ x: cwX, y: LOWER_WALK_MIN_Y + 10 });
    } else if (!onStreetVehicle && startOnCross) {
      const cwX = getNearestCrosswalkX(player.x);
      waypoints.push({ x: cwX, y: clampedY >= 342 ? LOWER_WALK_MIN_Y + 10 : 270 });
    } else if (!startInGarden && endInGarden) {
      const gateX = player.x <= LEFT_GATE_X + 120 ? LEFT_GATE_X : RIGHT_GATE_X;
      waypoints.push({ x: gateX + (gateX === LEFT_GATE_X ? -24 : 24), y: gateY });
      waypoints.push({ x: gateX + (gateX === LEFT_GATE_X ? 28 : -28), y: gateY });
    } else if (startInGarden && !endInGarden) {
      const gateX = clampedX <= LEFT_GATE_X ? LEFT_GATE_X : RIGHT_GATE_X;
      waypoints.push({ x: gateX + (gateX === LEFT_GATE_X ? 26 : -26), y: gateY });
      waypoints.push({ x: gateX + (gateX === LEFT_GATE_X ? -28 : 28), y: 270 });
    } else if (player.x <= LEFT_GATE_X && clampedX >= RIGHT_GATE_X) {
      waypoints.push({ x: clampedX, y: Math.max(SIDEWALK_MIN_Y, Math.min(SIDEWALK_MAX_Y, clampedY)) });
    } else if (player.x >= RIGHT_GATE_X && clampedX <= LEFT_GATE_X) {
      waypoints.push({ x: clampedX, y: Math.max(SIDEWALK_MIN_Y, Math.min(SIDEWALK_MAX_Y, clampedY)) });
    }

    waypoints.push({ x: clampedX, y: clampedY });
    player.waypoints = waypoints;
    player.pendingPlace = pendingPlace;
    player.pendingCallback = pendingCallback;
  }

  function renderTransportBar() {
    if (!transportBarEl) return;
    const mounts = HomeManager.getOwnedMounts();
    const vehicles = HomeManager.getOwnedVehicles();
    const active = HomeManager.getActiveTransport();

    if (mounts.length === 0 && vehicles.length === 0) {
      transportBarEl.innerHTML = `
        <div class="transport-pill-title">🐴🚗 Reittiere & Gefährte</div>
        <span style="font-size:0.78rem;color:#475569;font-weight:600;">Noch nichts gekauft – schau in der 🐾 Tierhandlung (Reittiere) oder im 🚗 Fahrzeug-Haus vorbei!</span>
      `;
      return;
    }

    transportBarEl.innerHTML = `<div class="transport-pill-title">🐴🚗 Unterwegs in Traumstadt</div>`;

    const addBtn = (label, kind, id, isActive) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `transport-chip-btn${isActive ? ' active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        if (!kind || isActive) {
          HomeManager.setActiveTransport(null, null);
          if (statusEl) statusEl.textContent = '🚶 Du bist jetzt wieder zu Fuß unterwegs.';
        } else {
          HomeManager.setActiveTransport(kind, id);
          const meta = getTransportMeta({ kind, id });
          if (isCarVariant(meta)) {
            putCarOnStreet();
          }
          if (statusEl) {
            statusEl.textContent = isCarVariant(meta)
              ? `${label}: Du sitzt jetzt auf der Stadt-Straße und kannst losfahren! 🛣️`
              : meta?.allowRoad
                ? `${label}: Du kannst jetzt sogar über die Einkaufsstraße düsen! 🛣️`
                : `${label}: Du saust jetzt schneller durch Traumstadt!`;
          }
        }
        renderTransportBar();
      });
      transportBarEl.appendChild(btn);
    };

    addBtn('🚶 Zu Fuß', null, null, !active);
    mounts.forEach((m) => addBtn(`${m.icon} ${m.name}`, 'mount', m.id, active?.kind === 'mount' && active?.id === m.id));
    vehicles.forEach((v) => addBtn(`${v.icon} ${v.name}`, 'vehicle', v.id, active?.kind === 'vehicle' && active?.id === v.id));

    const hasCompanions = HomeManager.getCompanionPets().length > 0 || HomeManager.getSittingCompanions().length > 0;
    if (active && hasCompanions) {
      const petMode = HomeManager.getPetTransportMode();
      const petWrap = document.createElement('div');
      petWrap.className = 'transport-pet-mode-row';
      petWrap.innerHTML = `<span class="transport-pill-title">🐾 Deine Tiere:</span>`;

      const addModeBtn = (mode, label) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `transport-chip-btn${petMode === mode ? ' active' : ''}`;
        b.textContent = label;
        b.addEventListener('click', () => {
          HomeManager.setPetTransportMode(mode);
          if (statusEl) {
            statusEl.textContent = mode === 'ride'
              ? '🐾 Deine Tiere sitzen jetzt gemütlich mit dir zusammen!'
              : '🐾 Deine Tiere laufen jetzt wieder neben dir her!';
          }
          renderTransportBar();
        });
        petWrap.appendChild(b);
      };

      addModeBtn('alongside', '🏃 Daneben laufen');
      addModeBtn('ride', '💺 Zusammen sitzen');
      transportBarEl.appendChild(petWrap);
    }
  }

  function renderDistrictBar() {
    if (!districtBarEl) return;
    districtBarEl.innerHTML = '';
    TOWN_PLACES.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ice-flavor-btn';
      btn.innerHTML = `
        <span class="ice-item-icon" style="background:radial-gradient(circle at 30% 30%, #ffffff, ${p.color});">${p.label.split(' ')[0]}</span>
        <span class="ice-item-meta">
          <span class="ice-item-name">${p.label.replace(/^[^\s]+\s/, '')}</span>
          <span class="ice-item-price">${p.badge}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        navigateInTown(p.x, p.y, p);
        if (statusEl) statusEl.textContent = `🚶 Du läufst zu: ${p.label} – ${p.desc}`;
      });
      districtBarEl.appendChild(btn);
    });
  }

  if (enterPlaceBtn) {
    enterPlaceBtn.addEventListener('click', () => {
      const near = getNearestPlace(player.x, player.y);
      if (near) {
        enterPlace(near);
      } else if (statusEl) {
        statusEl.textContent = 'Lauf ein Stück näher an ein Geschäft, Haus, Café oder den Garten heran!';
      }
    });
  }

  if (canvas) {
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const screenX = (e.clientX - rect.left) * scaleX;
      const worldX = screenX + cameraX;
      const worldY = (e.clientY - rect.top) * scaleY;

      const petTap = petFollowers.handleTap(worldX, worldY);
      if (petTap.hit) {
        player.pose = 'pet';
        player.poseTimer = 22;
        const ridingNow = Boolean(HomeManager.getActiveTransport() && HomeManager.getPetTransportMode() === 'ride');
        talkPanel.selectTarget(petTap.petId, `🐾 ${petTap.meta.name} ausgewählt – gib eine Anweisung oder streichle es!`);
        if (statusEl) {
          statusEl.textContent = ridingNow
            ? `❤️ ${petTap.meta.name} sitzt fröhlich mit dir zusammen!`
            : `❤️ ${petTap.meta.name} wedelt fröhlich neben dir auf dem Weg!`;
        }
        return;
      }

      // Click on any Neighbor or New Meetable Person on the street!
      for (const person of townPeople) {
        if (Math.abs(worldX - person.x) <= 44 && worldY >= person.y - 98 && worldY <= person.y + 30) {
          const standX = person.x + (player.x < person.x ? -44 : 44);
          const standY = person.y >= LOWER_WALK_MIN_Y ? person.y : 268;
          const greetText = person.isNewPerson && SocialManager.getAcquaintanceProgress(person.id).stage === 0
            ? 'Hallo! Wollen wir uns kennenlernen?'
            : `Hallo ${person.name}!`;
          player.facing = person.x >= player.x ? 1 : -1;
          player.pose = 'talk';
          player.poseTimer = 22;
          player.speechText = greetText;
          player.speechTimer = 125;
          setNpcSpeech(person.id, '💭 …', 90);
          talkPanel.selectTarget(person.id, `💭 ${person.name} überlegt...`);
          if (Math.hypot(player.x - person.x, player.y - person.y) > 110) {
            navigateInTown(standX, standY, null, () => {
              player.facing = person.x >= player.x ? 1 : -1;
            });
          }
          askPersonAI(person, greetText, { scene: 'town' }).then((res) => {
            if (!res.ok) {
              talkPanel.selectTarget(person.id, `💬 ${person.name} lächelt dich freundlich an.`);
              if (statusEl) statusEl.textContent = `💬 ${person.name} winkt dir zu!`;
              return;
            }
            setNpcSpeech(person.id, res.bubble, 190);
            talkPanel.selectTarget(person.id, `${person.icon} ${person.name}: „${res.reply}“`);
            if (statusEl) statusEl.textContent = `💬 ${person.name}: „${res.reply}“`;
          });
          return;
        }
      }

      if (HomeManager.hasMailbox() && worldX >= 220 && worldX <= 268 && worldY >= 165 && worldY <= 250) {
        window.dispatchEvent(new CustomEvent('runner:open-mailbox', { detail: { tab: 'inbox' } }));
        return;
      }

      const townFest = FestivalManager.getTownFestival();
      if (townFest && Math.abs(worldX - townFest.boothX) <= 82 && worldY >= 360) {
        navigateInTown(townFest.boothX, townFest.boothY, null, () => {
          const res = FestivalManager.claimFestivalGift();
          if (res.ok) {
            player.speechText = 'Hurra! Fest-Geschenk! 🎉';
            player.speechTimer = 140;
            if (statusEl) statusEl.textContent = res.festival.giftText;
            renderFestivalBanner();
          } else if (statusEl) {
            statusEl.textContent = `${townFest.icon} Viel Spaß beim ${townFest.title}!`;
          }
        });
        if (statusEl) statusEl.textContent = `🎉 Du läufst zum ${townFest.boothLabel}!`;
        return;
      }

      // Click an active outdoor Praktikum target pin in Traumstadt!
      const outdoorMissionClick = PraktikumManager.getActiveOutdoorMission();
      if (outdoorMissionClick) {
        const hitStop = (outdoorMissionClick.stops || []).find(
          (st) => !st.done && Math.abs(worldX - st.x) <= 58 && worldY >= st.y - 115 && worldY <= st.y + 38
        );
        if (hitStop) {
          executeOutdoorStop(hitStop, outdoorMissionClick);
          return;
        }
      }

      // Click an Ampel post / pedestrian button!
      for (const tl of trafficLights) {
        const hitTopPole = Math.abs(worldX - (tl.x - 36)) <= 24 && worldY >= 204 && worldY <= 286;
        const hitBottomPole = Math.abs(worldX - (tl.x + 36)) <= 24 && worldY >= 384 && worldY <= 440;
        if (hitTopPole || hitBottomPole) {
          pressTrafficLightButton(tl, false);
          return;
        }
      }

      for (const p of TOWN_PLACES) {
        const isLowerPlace = p.y >= LOWER_WALK_MIN_Y;
        const yHit = isLowerPlace ? (worldY >= 360 && worldY <= 460) : (worldY >= 55 && worldY <= 278);
        if (Math.abs(worldX - p.x) <= 98 && yHit) {
          navigateInTown(p.x, p.y, p);
          if (statusEl) statusEl.textContent = `🚶 Du läufst zu: ${p.label} – ${p.desc}`;
          return;
        }
      }

      navigateInTown(worldX, worldY, null);
    });
  }

  const bindHold = (btn, dir) => {
    if (!btn) return;
    const on = (e) => {
      e.preventDefault();
      holdPad[dir] = true;
      player.waypoints = [];
      player.pendingPlace = null;
    };
    const off = () => {
      holdPad[dir] = false;
    };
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
    if (stateManager.getState() !== 'TOWN') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (document.querySelector('.modal:not(.hidden)')) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.left = true;
      player.waypoints = [];
      player.pendingPlace = null;
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.right = true;
      player.waypoints = [];
      player.pendingPlace = null;
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.up = true;
      player.waypoints = [];
      player.pendingPlace = null;
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      keys.down = true;
      player.waypoints = [];
      player.pendingPlace = null;
    } else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault();
      const near = getNearestPlace(player.x, player.y);
      if (near) enterPlace(near);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  if (toHomeBtn) toHomeBtn.addEventListener('click', () => stateManager.setState('HOME', { room: 'living_room' }));
  if (toLeisureBtn) toLeisureBtn.addEventListener('click', () => stateManager.setState('LEISURE', { zone: 'climbing', from: 'TOWN' }));
  if (toEditorBtn) toEditorBtn.addEventListener('click', () => stateManager.setState('EDITOR'));

  function isTownWalkable(x, y) {
    if (x < 42 || x > WORLD_WIDTH - 42) return false;
    if (isDrivingCar()) {
      // Cars strictly drive on the shopping street road!
      return x >= STREET_START_X + 20 && y >= ROAD_MIN_Y && y <= ROAD_MAX_Y;
    }
    // Upper sidewalk everywhere along residential & shopping street
    if (y >= SIDEWALK_MIN_Y && y <= SIDEWALK_MAX_Y) {
      return true;
    }
    // Inside fenced garden stone path (between fences 280..560)
    if (x > GARDEN_LEFT_X + 2 && x < GARDEN_RIGHT_X - 2 && y >= GARDEN_PATH_MIN_Y && y <= GARDEN_PATH_MAX_Y) {
      // Avoid flowerbed & apple tree trunk
      if (x >= 318 && x <= 402 && y >= 328 && y <= 366) return false;
      if (HomeManager.hasItem('garden', 'apple_tree') && x >= 454 && x <= 494 && y >= 302 && y <= 364) return false;
      return true;
    }
    // Outside garden on left residential side: allow stepping smoothly into gate entrance y: 286..330 near gates
    if ((Math.abs(x - LEFT_GATE_X) < 34 || Math.abs(x - RIGHT_GATE_X) < 34) && y >= SIDEWALK_MIN_Y && y <= 332) {
      return true;
    }
    // Shopping street lower promenade, crosswalks, or asphalt road for road vehicles
    if (x >= STREET_START_X) {
      if (canDriveStreetRoad() && y >= SIDEWALK_MIN_Y && y <= LOWER_WALK_MAX_Y) return true;
      if (y >= LOWER_WALK_MIN_Y && y <= LOWER_WALK_MAX_Y) return true;
      if (y > SIDEWALK_MAX_Y && y < LOWER_WALK_MIN_Y && isPointOnCrosswalk(x)) return true;
    }
    return false;
  }

  function hitsTownPerson(x, y) {
    if (isDrivingCar()) return false;
    return townPeople.some((n) => Math.hypot(x - n.x, y - n.y) < 34);
  }

  function moveWithGardenFence(dx, dy) {
    const rawNextX = Math.max(42, Math.min(WORLD_WIDTH - 42, player.x + dx));
    const rawNextY = Math.max(SIDEWALK_MIN_Y, Math.min(LOWER_WALK_MAX_Y, player.y + dy));

    const atGatePassage = (y) => y >= 286 && y <= 336;
    const isFenceBlocked = (oldX, newX, y) => {
      if (y <= SIDEWALK_MAX_Y) return false;
      if ((oldX <= LEFT_GATE_X && newX > LEFT_GATE_X) || (oldX >= LEFT_GATE_X && newX < LEFT_GATE_X)) {
        if (!atGatePassage(y)) return true;
      }
      if ((oldX <= RIGHT_GATE_X && newX > RIGHT_GATE_X) || (oldX >= RIGHT_GATE_X && newX < RIGHT_GATE_X)) {
        if (!atGatePassage(y)) return true;
      }
      return false;
    };

    if (!isFenceBlocked(player.x, rawNextX, player.y) && isTownWalkable(rawNextX, player.y) && !hitsTownPerson(rawNextX, player.y)) {
      player.x = rawNextX;
    }
    if (isTownWalkable(player.x, rawNextY) && !hitsTownPerson(player.x, rawNextY)) {
      player.y = rawNextY;
    }
  }

  function updateSimulation() {
    let moveX = 0;
    let moveY = 0;
    if (keys.left || holdPad.left) moveX -= 1;
    if (keys.right || holdPad.right) moveX += 1;
    if (keys.up || holdPad.up) moveY -= 1;
    if (keys.down || holdPad.down) moveY += 1;

    const trMeta = getTransportMeta(HomeManager.getActiveTransport());
    const speed = trMeta ? trMeta.speedTown : 5.6;
    if (redWarningCooldown > 0) redWarningCooldown--;

    // Advance intermittent street traffic lights (Ampeln)
    trafficLights.forEach((tl) => {
      tl.timer += 1;
      if (tl.phase === 'car_green' && tl.timer >= 510) {
        tl.phase = 'car_yellow';
        tl.timer = 0;
      } else if (tl.phase === 'car_yellow' && tl.timer >= 90) {
        tl.phase = 'ped_green';
        tl.timer = 0;
        tl.pedPressed = false;
      } else if (tl.phase === 'ped_green' && tl.timer >= 260) {
        tl.phase = 'car_red_yellow';
        tl.timer = 0;
      } else if (tl.phase === 'car_red_yellow' && tl.timer >= 70) {
        tl.phase = 'car_green';
        tl.timer = 0;
      }
    });

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY) || 1;
      const prevX = player.x;
      const prevY = player.y;
      moveWithGardenFence((moveX / len) * speed, (moveY / len) * speed);
      if (moveX !== 0) player.facing = Math.sign(moveX);
      player.pose = 'walk';
      player.poseTimer = 0;

      if (redWarningCooldown <= 0 && player.x >= STREET_START_X) {
        if (canDriveStreetRoad() && player.y > SIDEWALK_MAX_Y && player.y < LOWER_WALK_MIN_Y) {
          const hitRed = trafficLights.find(
            (tl) => tl.phase === 'ped_green' && ((prevX < tl.x - 10 && player.x >= tl.x - 10) || (prevX > tl.x + 10 && player.x <= tl.x + 10))
          );
          if (hitRed) {
            redWarningCooldown = 140;
            player.speechText = '🚦 Ups, rote Ampel!';
            player.speechTimer = 100;
            if (statusEl) statusEl.textContent = '🚦 Vorsicht: Da war gerade eine rote Auto-Ampel!';
          }
        } else if (!canDriveStreetRoad()) {
          const enteredStreet = (prevY <= SIDEWALK_MAX_Y && player.y > SIDEWALK_MAX_Y) || (prevY >= LOWER_WALK_MIN_Y && player.y < LOWER_WALK_MIN_Y);
          const tl = enteredStreet ? getTrafficLightNear(player.x, 30) : null;
          if (tl && tl.phase !== 'ped_green') {
            redWarningCooldown = 140;
            pressTrafficLightButton(tl, true);
            player.speechText = '🚦 Kurz auf Grün achten!';
            player.speechTimer = 100;
            if (statusEl) statusEl.textContent = '🚦 Diese Ampel ist für Fußgänger gerade rot — drück oder warte kurz auf Grün!';
          }
        }
      }
    } else if (player.waypoints.length > 0) {
      const wp = player.waypoints[0];
      const dx = wp.x - player.x;
      const dy = wp.y - player.y;
      const dist = Math.hypot(dx, dy);

      // Politely pause at curb if auto-walking across a signaled crosswalk while pedestrian signal is red!
      const crossingIntoRoad = !canDriveStreetRoad()
        && player.x >= STREET_START_X
        && ((player.y <= SIDEWALK_MAX_Y + 4 && wp.y > SIDEWALK_MAX_Y + 8) || (player.y >= LOWER_WALK_MIN_Y - 4 && wp.y < LOWER_WALK_MIN_Y - 8));
      const waitTl = crossingIntoRoad ? getTrafficLightNear(player.x, 30) : null;

      if (waitTl && waitTl.phase !== 'ped_green') {
        pressTrafficLightButton(waitTl, true);
        player.pose = 'idle';
        if (player.speechTimer <= 0) {
          player.speechText = '🚦 Kurz auf Grün warten!';
          player.speechTimer = 85;
        }
        if (statusEl) statusEl.textContent = '🚦 Ampel ist rot — du wartest brav kurz am Zebrastreifen auf Grün!';
      } else if (dist <= speed + 1) {
        player.x = wp.x;
        player.y = wp.y;
        player.waypoints.shift();
        if (player.waypoints.length === 0) {
          if (player.pendingPlace) {
            const dest = player.pendingPlace;
            player.pendingPlace = null;
            enterPlace(dest);
          } else if (player.pendingCallback) {
            const cb = player.pendingCallback;
            player.pendingCallback = null;
            cb();
          }
        }
      } else {
        if (Math.abs(dx) > 1) player.facing = dx > 0 ? 1 : -1;
        player.x += (dx / dist) * speed;
        player.y += (dy / dist) * speed;
        player.pose = 'walk';
      }
    } else if (player.poseTimer > 0) {
      player.poseTimer--;
      if (player.poseTimer <= 0) player.pose = 'idle';
    } else {
      player.pose = 'idle';
    }

    if (player.speechTimer > 0) player.speechTimer--;
    npcSpeeches.forEach((sp, id) => {
      sp.timer--;
      if (sp.timer <= 0) npcSpeeches.delete(id);
    });

    // Move background cars along the shopping street road, stopping at yellow/red traffic lights!
    streetCars.forEach((car) => {
      let stopped = false;

      // Stop behind a red/yellow Ampel stop line
      for (const tl of trafficLights) {
        if (tl.phase === 'car_green') continue;
        if (car.dir > 0) {
          const stopX = tl.x - 92;
          if (car.x <= stopX + 6 && car.x >= stopX - 36) {
            stopped = true;
            break;
          }
        } else {
          const stopX = tl.x + 92;
          if (car.x >= stopX - 6 && car.x <= stopX + 36) {
            stopped = true;
            break;
          }
        }
      }

      // Avoid bumping into another car stopped ahead in the same lane
      if (!stopped) {
        for (const other of streetCars) {
          if (other === car || other.dir !== car.dir) continue;
          const gap = car.dir > 0 ? other.x - car.x : car.x - other.x;
          if (gap > 0 && gap < 138) {
            stopped = true;
            break;
          }
        }
      }

      if (!stopped) {
        car.x += car.speed * car.dir;
        if (car.dir > 0 && car.x > WORLD_WIDTH - 40) car.x = STREET_START_X + 40;
        if (car.dir < 0 && car.x < STREET_START_X + 40) car.x = WORLD_WIDTH - 40;
      }
    });

    const nearLeftGate = Math.abs(player.x - LEFT_GATE_X) < 58 && player.y >= 265;
    const nearRightGate = Math.abs(player.x - RIGHT_GATE_X) < 58 && player.y >= 265;
    leftGateOpen += ((nearLeftGate ? 1 : 0) - leftGateOpen) * 0.16;
    rightGateOpen += ((nearRightGate ? 1 : 0) - rightGateOpen) * 0.16;

    if (canvas) {
      const targetCam = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, player.x - canvas.width * 0.45));
      cameraX += (targetCam - cameraX) * 0.12;
    }

    const near = getNearestPlace(player.x, player.y);
    if (enterPlaceBtn) {
      if (near) {
        enterPlaceBtn.disabled = false;
        enterPlaceBtn.textContent = `✨ ${near.label} (${near.badge})`;
      } else {
        enterPlaceBtn.disabled = true;
        enterPlaceBtn.textContent = '🚶 Lauf zu einem Geschäft oder Ort';
      }
    }
  }

  function drawTownHouseBuilding(x, y, w, h, roofColor, wallColor, label, openArch = true) {
    ctx.save();
    ctx.fillStyle = wallColor;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y + 48, w, h - 48, [10]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 14, y + 54);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w / 2 + 14, y + 54);
    ctx.closePath();
    ctx.fill();

    [x - w * 0.28, x + w * 0.15].forEach((wx) => {
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(wx, y + 76, 30, 30, [6]);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    if (openArch) {
      const archG = ctx.createLinearGradient(0, y + 84, 0, y + h);
      archG.addColorStop(0, '#fdf2f8');
      archG.addColorStop(1, '#fbcfe8');
      ctx.fillStyle = archG;
      ctx.beginPath();
      ctx.roundRect(x - 20, y + 86, 40, h - 86, [18, 18, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 84, y + h - 10, 168, 24, [12]);
    ctx.fill();
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#271333';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + h + 2);
    ctx.restore();
  }

  function drawShoppingStreetStore(opts) {
    const { x, w = 224, h = 162, y = 66, wall, trim, awningA, awningB, signText, signColor, windowItems } = opts;
    ctx.save();

    // Main two-tone modern boutique/store building
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y, w, h, [14, 14, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Decorative roof cornice
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.roundRect(x - w / 2 - 6, y - 8, w + 12, 16, [8]);
    ctx.fill();

    // Top Store Sign Board
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 92, y + 12, 184, 28, [12]);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = '800 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = signColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signText, x, y + 26);

    // Striped Shop Awning
    const stripeW = (w - 16) / 6;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
      ctx.beginPath();
      ctx.roundRect(x - w / 2 + 8 + i * stripeW, y + 48, stripeW, 20, [0, 0, 8, 8]);
      ctx.fill();
    }

    // Left Glass Display Window ("Schaufenster") with merchandise icons!
    const winX = x - w / 2 + 16;
    const winY = y + 76;
    const winW = w * 0.48;
    const winH = 66;
    const winGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    winGrad.addColorStop(0, '#e0f2fe');
    winGrad.addColorStop(1, '#fffbeb');
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, [10]);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Merchandise inside Schaufenster
    if (Array.isArray(windowItems)) {
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      windowItems.forEach((icon, idx) => {
        ctx.fillText(icon, winX + 22 + idx * 30, winY + 34);
      });
    }

    // Open Shop Glass Entrance on Right Side
    const doorW = 54;
    const doorH = 78;
    const doorX = x + w / 2 - doorW - 18;
    const doorY = y + h - doorH;
    const doorGrad = ctx.createLinearGradient(0, doorY, 0, y + h);
    doorGrad.addColorStop(0, '#bae6fd');
    doorGrad.addColorStop(1, '#fdf2f8');
    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.roundRect(doorX, doorY, doorW, doorH, [12, 12, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Open Sign on door
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.roundRect(doorX + 6, doorY + 12, doorW - 12, 18, [8]);
    ctx.fill();
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('OFFEN', doorX + doorW / 2, doorY + 21);

    ctx.restore();
  }

  function drawShoppingStreetEnvironment(h) {
    // 1. Stone Sidewalk Promenade along all stores on the shopping street
    const sidewalkG = ctx.createLinearGradient(0, 214, 0, 288);
    sidewalkG.addColorStop(0, '#f8fafc');
    sidewalkG.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = sidewalkG;
    ctx.fillRect(STREET_START_X, 214, WORLD_WIDTH - STREET_START_X, 74);

    // Sidewalk curb line
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(STREET_START_X, 284, WORLD_WIDTH - STREET_START_X, 6);

    // 2. Real Asphalt City Street ("Stadt-Straße")!
    const roadG = ctx.createLinearGradient(0, 290, 0, 392);
    roadG.addColorStop(0, '#475569');
    roadG.addColorStop(0.5, '#334155');
    roadG.addColorStop(1, '#1e293b');
    ctx.fillStyle = roadG;
    ctx.fillRect(STREET_START_X, 290, WORLD_WIDTH - STREET_START_X, 102);

    // Dashed White Road Center Markings
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let rx = STREET_START_X + 20; rx < WORLD_WIDTH - 30; rx += 64) {
      ctx.beginPath();
      ctx.roundRect(rx, 338, 36, 6, [3]);
      ctx.fill();
    }

    // Crisp Crosswalks ("Zebrastreifen") in front of shops!
    CROSSWALK_XS.forEach((cx) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      for (let sy = 296; sy <= 376; sy += 16) {
        ctx.fillRect(cx - 28, sy, 56, 8);
      }
    });

    // Lower Sidewalk Promenade & Flower Planters across the street
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(STREET_START_X, 392, WORLD_WIDTH - STREET_START_X, h - 392);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(STREET_START_X, 392, WORLD_WIDTH - STREET_START_X, 5);

    // Warm Streetlamps & Green Flower Planters neatly beside store edges (clear of walking sidewalk!)
    for (let lx = STREET_START_X + 35; lx < WORLD_WIDTH - 40; lx += 155) {
      // Planter box along building curb (y: 222..238)
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(lx - 18, 224, 36, 14, [5]);
      ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(lx, 220, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(lx - 5, 217, 4, 0, Math.PI * 2);
      ctx.arc(lx + 5, 219, 4, 0, Math.PI * 2);
      ctx.fill();

      // Streetlamp pole & warm lantern
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lx + 42, 128, 5, 114);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx + 44.5, 126, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Street Sign Banner at start of Shopping Street
    ctx.save();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(STREET_START_X + 12, 146, 146, 30, [10]);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = '800 11.5px "Outfit", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛍️ Einkaufsstraße ➔', STREET_START_X + 85, 161);
    ctx.restore();
  }

  function drawTrafficLights() {
    trafficLights.forEach((tl) => {
      const carRedOn = tl.phase === 'ped_green' || tl.phase === 'car_red_yellow';
      const carYellowOn = tl.phase === 'car_yellow' || tl.phase === 'car_red_yellow';
      const carGreenOn = tl.phase === 'car_green';
      const pedGreenOn = tl.phase === 'ped_green';

      ctx.save();
      // White road stop lines for both directions
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(tl.x - 36, 344, 4, 44); // eastbound lower lane stop line
      ctx.fillRect(tl.x + 32, 294, 4, 42); // westbound upper lane stop line

      // Main upper sidewalk traffic light pole (left of crosswalk)
      const px = tl.x - 36;
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 2.5, 224, 5, 60);

      // Vehicle 3-light housing
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px - 8, 200, 16, 36, [5]);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Red, Yellow, Green bulbs
      ctx.fillStyle = carRedOn ? '#ef4444' : '#450a0a';
      ctx.beginPath();
      ctx.arc(px, 207, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = carYellowOn ? '#fbbf24' : '#451a03';
      ctx.beginPath();
      ctx.arc(px, 218, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = carGreenOn ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(px, 229, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Pedestrian 2-light housing & request button box on the pole
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(px + 6, 238, 12, 20, [4]);
      ctx.fill();
      ctx.fillStyle = pedGreenOn ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.arc(px + 12, 248, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Yellow pedestrian button box
      ctx.fillStyle = tl.pedPressed ? '#fde047' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(px - 5, 256, 10, 11, [3]);
      ctx.fill();
      if (tl.pedPressed) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(px - 26, 182, 52, 14, [7]);
        ctx.fill();
        ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#b45309';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⏳ Gedrückt', px, 189);
      }

      // Lower promenade pedestrian post (right of crosswalk)
      const bx = tl.x + 36;
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx - 2, 392, 4, 34);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(bx - 6, 380, 12, 20, [4]);
      ctx.fill();
      ctx.fillStyle = pedGreenOn ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.arc(bx, 390, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tl.pedPressed ? '#fde047' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(bx - 4, 405, 8, 9, [2]);
      ctx.fill();
      ctx.restore();
    });
  }

  function getStreetCarLaneY(car) {
    return car.dir > 0 ? ROAD_LANE_RIGHT_Y : ROAD_LANE_LEFT_Y;
  }

  function drawStreetCars(filterFn = null) {
    streetCars.forEach((car) => {
      if (filterFn && !filterFn(car)) return;
      const groundY = getStreetCarLaneY(car);
      const bounce = Math.sin(animFrame * 0.25 + car.x) * 0.8;
      ctx.save();
      ctx.translate(car.x, groundY + bounce);
      if (car.dir < 0) ctx.scale(-1, 1);

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 58, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabin & windows
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(-40, -78, 72, 38, [16, 20, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(-33, -72, 26, 28, [10, 4, 0, 0]);
      ctx.roundRect(-2, -72, 26, 28, [4, 12, 0, 0]);
      ctx.fill();

      // Lower car body
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(-58, -44, 116, 34, [12, 16, 8, 8]);
      ctx.fill();

      // Accent stripe
      ctx.fillStyle = car.roof;
      ctx.fillRect(-52, -25, 104, 4);

      // Car door panels + chrome handle + side mirror
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-34, -40, 28, 26, [4]);
      ctx.roundRect(-2, -40, 30, 26, [4]);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-29, -34, 9, 3.5, [2]);
      ctx.roundRect(3, -34, 9, 3.5, [2]);
      ctx.fill();

      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(24, -48, 8, 5, [2]);
      ctx.fill();

      // Headlight & taillight
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(53, -32, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(-54, -32, 4.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Large wheels with rims
      [-34, 34].forEach((wx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, -9, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(wx, -9, 7, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    });
  }

  function drawScene() {
    if (!ctx || !canvas) return;
    animFrame++;
    updateSimulation();

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Sunny Sky Backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, 225);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(0.65, '#bae6fd');
    sky.addColorStop(1, '#fef9c3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 225);

    ctx.save();
    ctx.translate(-cameraX, 0);

    // Distant rolling hills
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.moveTo(0, 225);
    for (let hx = 0; hx <= WORLD_WIDTH; hx += 220) {
      ctx.quadraticCurveTo(hx + 110, 165, hx + 220, 225);
    }
    ctx.lineTo(WORLD_WIDTH, 225);
    ctx.closePath();
    ctx.fill();

    // Residential Lawn (Left District x: 0..STREET_START_X)
    const grass = ctx.createLinearGradient(0, 215, 0, h);
    grass.addColorStop(0, '#4ade80');
    grass.addColorStop(1, '#10b981');
    ctx.fillStyle = grass;
    ctx.fillRect(0, 215, STREET_START_X, h - 215);

    // Residential Promenade Sidewalk leading into the Shopping Street + Door Stepping Paths
    const walkGrad = ctx.createLinearGradient(0, 232, 0, 290);
    walkGrad.addColorStop(0, '#fef3c7');
    walkGrad.addColorStop(1, '#fde68a');
    ctx.fillStyle = walkGrad;
    ctx.fillRect(0, 238, STREET_START_X, 50);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
    ctx.fillRect(0, 238, STREET_START_X, 4);
    ctx.fillRect(0, 284, STREET_START_X, 4);
    [155, 700, 885, 1070].forEach((hx) => {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(hx - 22, 222, 44, 20);
    });

    // --- ZONE 1: DEIN TRAUMHAUS ---
    const hasUpper = HomeManager.hasItem('expansions', 'bedroom');
    const hasConserv = HomeManager.hasItem('expansions', 'conservatory');
    if (hasUpper) {
      ctx.fillStyle = '#fdf2f8';
      ctx.fillRect(92, 52, 126, 56);
    }
    if (hasConserv) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(216, 128, 52, 92, [14, 14, 0, 0]);
      ctx.fill();
      ctx.stroke();
    }
    drawTownHouseBuilding(155, 76, 178, 146, '#ec4899', '#fff1f2', '🏡 Dein Haus (Offen!)', true);

    if (HomeManager.hasMailbox()) {
      const isGold = HomeManager.hasItem('garden', 'gold_mailbox');
      const unread = MailboxManager.getUnreadCount();
      ctx.save();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(242, 206, 6, 28);
      ctx.fillStyle = isGold ? '#fbbf24' : '#ec4899';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(232, 188, 26, 18, [8, 8, 3, 3]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = unread > 0 ? '#ef4444' : '#cbd5e1';
      ctx.fillRect(256, unread > 0 ? 178 : 192, 3, 14);
      if (unread > 0) {
        const bob = Math.sin(animFrame * 0.12) * 3;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(226, 160 + bob, 38, 18, [9]);
        ctx.fill();
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#be185d';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`📩 ${unread}`, 245, 169 + bob);
      }
      ctx.restore();
    }

    // --- ZONE 2: EINGEZÄUNTER GARTEN MIT GARTENTOR & STEINWEG ---
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(GARDEN_LEFT_X, 272, GARDEN_RIGHT_X - GARDEN_LEFT_X, 148, [12]);
    ctx.fill();

    // Stone walkway path inside garden connecting Left & Right Gartentor
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(GARDEN_LEFT_X + 4, 288, GARDEN_RIGHT_X - GARDEN_LEFT_X - 8, 36, [8]);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(GARDEN_LEFT_X + 18, 320, 32, 58, [8]);
    ctx.roundRect(GARDEN_RIGHT_X - 50, 320, 32, 58, [8]);
    ctx.roundRect(GARDEN_LEFT_X + 18, 358, GARDEN_RIGHT_X - GARDEN_LEFT_X - 36, 22, [8]);
    ctx.fill();

    [330, 360, 390].forEach((fx, i) => {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(fx - 2, 344, 4, 16);
      ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#fde047';
      ctx.beginPath();
      ctx.arc(fx, 340, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    if (HomeManager.hasItem('garden', 'apple_tree')) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(468, 305, 14, 52);
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(475, 294, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(352, 384, 136, 24, [12]);
    ctx.fill();
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#047857';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌳 Dein Garten', 420, 396);

    ctx.fillStyle = '#ffffff';
    for (let fx = GARDEN_LEFT_X; fx <= GARDEN_RIGHT_X; fx += 22) {
      ctx.beginPath();
      ctx.roundRect(fx - 4, 260, 9, 26, [4, 4, 0, 0]);
      ctx.fill();
    }
    ctx.fillRect(GARDEN_LEFT_X, 270, GARDEN_RIGHT_X - GARDEN_LEFT_X, 5);

    const drawSideFenceAndGate = (fenceX, openProgress, gateLabel) => {
      ctx.fillStyle = '#ffffff';
      for (let fy = 338; fy <= 408; fy += 18) {
        ctx.beginPath();
        ctx.roundRect(fenceX - 4, fy, 10, 14, [3]);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(fenceX, 286);
      ctx.rotate(-openProgress * 1.15);
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10, 48, [4]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = openProgress > 0.35 ? '#10b981' : '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fenceX - 42, 232, 84, 22, [11]);
      ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = openProgress > 0.35 ? '#ffffff' : '#047857';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gateLabel, fenceX, 243);
    };
    drawSideFenceAndGate(LEFT_GATE_X, leftGateOpen, '🚪 Gartentor');
    drawSideFenceAndGate(RIGHT_GATE_X, rightGateOpen, '🚪 Gartentor');

    // --- ZONE 3: NACHBARSCHAFT ---
    drawTownHouseBuilding(700, 74, 152, 148, '#f43f8e', '#ffe4e6', '🏠 Herr Weber', true);
    drawTownHouseBuilding(885, 74, 152, 148, '#f59e0b', '#fef3c7', '🏡 Oma Frieda', true);
    drawTownHouseBuilding(1070, 74, 152, 148, '#0284c7', '#e0f2fe', '🏘️ Frau Kaya', true);

    RESIDENTIAL_NEIGHBORS.forEach((n, i) => {
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(0.84, 0.84);
      renderCharacter(ctx, 0, 0, n.charConfig, {
        frame: animFrame + i * 19,
        pose: npcSpeeches.has(n.id) ? 'talk' : 'idle',
        facing: player.x >= n.x ? 1 : -1
      });
      ctx.restore();

      // Subtle name pill at feet
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.roundRect(n.x - 42, n.y + 8, 84, 17, [8]);
      ctx.fill();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${n.icon} ${n.name}`, n.x, n.y + 16.5);
      ctx.restore();
    });

    // --- ZONE 4: REAL CITY SHOPPING STREET ("Einkaufsstraße") WITH STORES! ---
    drawShoppingStreetEnvironment(h);

    // 1. Supermarkt (Fridge Food!)
    drawShoppingStreetStore({
      x: 1350,
      wall: '#ecfdf5',
      trim: '#059669',
      awningA: '#10b981',
      awningB: '#ffffff',
      signText: '🛒 SUPERMARKT',
      signColor: '#047857',
      windowItems: ['🍎', '🧀', '🥛']
    });

    // 2. Friseurladen (Haircuts, Headwear & Hair Coloring!)
    drawShoppingStreetStore({
      x: 1665,
      wall: '#faf5ff',
      trim: '#9333ea',
      awningA: '#a855f7',
      awningB: '#ffffff',
      signText: '💇 FRISEURLADEN',
      signColor: '#7e22ce',
      windowItems: ['💇', '✂️', '🎨']
    });
    // Animated spinning red-white-blue barber pole beside the Friseurladen door!
    ctx.save();
    const poleX = 1665 + 104;
    const poleY = 148;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(poleX - 7, poleY, 14, 56, [7]);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(poleX - 6, poleY + 6, 12, 44, [4]);
    ctx.clip();
    const stripeShift = (animFrame * 0.8) % 24;
    for (let sy = poleY - 24; sy < poleY + 64; sy += 12) {
      ctx.fillStyle = ((sy / 12) % 2 === 0) ? '#ef4444' : '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(poleX - 8, sy + stripeShift);
      ctx.lineTo(poleX + 8, sy + stripeShift - 8);
      ctx.lineTo(poleX + 8, sy + stripeShift - 2);
      ctx.lineTo(poleX - 8, sy + stripeShift + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(poleX - 7, poleY, 14, 56, [7]);
    ctx.stroke();
    ctx.restore();

    // 3. Mode- & Style-Boutique (Outfits, Shoes, Faces!)
    drawShoppingStreetStore({
      x: 1980,
      wall: '#fdf2f8',
      trim: '#db2777',
      awningA: '#ec4899',
      awningB: '#ffffff',
      signText: '👗 MODE-BOUTIQUE',
      signColor: '#be185d',
      windowItems: ['👗', '👟', '😎']
    });

    // 4. Möbel- & Bau-Kaufhaus (Rooms, Furniture, Garden!)
    drawShoppingStreetStore({
      x: 2295,
      wall: '#fffbeb',
      trim: '#d97706',
      awningA: '#f59e0b',
      awningB: '#ffffff',
      signText: '🛋️ MÖBEL & BAU',
      signColor: '#b45309',
      windowItems: ['🛋️', '📺', '🪴']
    });

    // 5. Tierhandlung (Pets & Pet Items!)
    drawShoppingStreetStore({
      x: 2610,
      wall: '#f0f9ff',
      trim: '#0284c7',
      awningA: '#0ea5e9',
      awningB: '#ffffff',
      signText: '🐾 TIERHANDLUNG',
      signColor: '#0369a1',
      windowItems: ['🐶', '🐱', '🦴']
    });

    // 6. Fahrzeug- & Gefährte-Haus (Skateboards, Roller, Fahrräder, Motorräder & Autos!)
    drawShoppingStreetStore({
      x: 2925,
      wall: '#f0f9ff',
      trim: '#0369a1',
      awningA: '#0284c7',
      awningB: '#ffffff',
      signText: '🚗 FAHRZEUG-HAUS',
      signColor: '#0c4a6e',
      windowItems: ['🚗', '🏍️', '🚲']
    });

    // 7. Traum-Bank (Geld abheben & Konto!)
    drawShoppingStreetStore({
      x: 3240,
      wall: '#f0f9ff',
      trim: '#0369a1',
      awningA: '#0284c7',
      awningB: '#fbbf24',
      signText: '🏦 TRAUM-BANK',
      signColor: '#0c4a6e',
      windowItems: ['🏦', '🏧', '🪙']
    });

    // 8. Traum-Café & Eisdiele
    drawShoppingStreetStore({
      x: 3555,
      wall: '#fff1f2',
      trim: '#e11d48',
      awningA: '#f43f5e',
      awningB: '#ffffff',
      signText: '🍦 CAFÉ & EISDIELE',
      signColor: '#be123c',
      windowItems: ['🍦', '🧇', '🥤']
    });

    // 9. Tierarztpraxis (Dr. Pfote für Tiere!)
    drawShoppingStreetStore({
      x: 3870,
      wall: '#ecfdf5',
      trim: '#059669',
      awningA: '#10b981',
      awningB: '#ffffff',
      signText: '🩺 TIERARZT',
      signColor: '#047857',
      windowItems: ['🐾', '🩺', '❤️']
    });

    // 10. Arztpraxis (Dr. Sonnenschein für Menschen!)
    drawShoppingStreetStore({
      x: 4185,
      wall: '#f0f9ff',
      trim: '#0284c7',
      awningA: '#38bdf8',
      awningB: '#ffffff',
      signText: '🏥 ARZTPRAXIS',
      signColor: '#0369a1',
      windowItems: ['🩺', '🩹', '🌡️']
    });

    // 11. Polizeiwache (x: 4500)
    drawShoppingStreetStore({
      x: 4500,
      wall: '#eff6ff',
      trim: '#1d4ed8',
      awningA: '#2563eb',
      awningB: '#ffffff',
      signText: '🚓 POLIZEIWACHE',
      signColor: '#1e3a8a',
      windowItems: ['🚓', '👮‍♀️', '🔒']
    });
    // Flashing blue police light on roof
    ctx.save();
    ctx.fillStyle = Math.floor(animFrame / 14) % 2 === 0 ? '#60a5fa' : '#1d4ed8';
    ctx.beginPath();
    ctx.arc(4500, 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 12. Feuerwehrwache (x: 4815)
    drawShoppingStreetStore({
      x: 4815,
      wall: '#fef2f2',
      trim: '#dc2626',
      awningA: '#ef4444',
      awningB: '#ffffff',
      signText: '🚒 FEUERWEHR',
      signColor: '#991b1b',
      windowItems: ['🚒', '👨‍🚒', '🧯']
    });
    // Flashing red/orange siren light on fire station roof
    ctx.save();
    ctx.fillStyle = Math.floor(animFrame / 12) % 2 === 0 ? '#fb923c' : '#dc2626';
    ctx.beginPath();
    ctx.arc(4815, 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 13. Schule Traumstadt (x: 5130)
    drawShoppingStreetStore({
      x: 5130,
      wall: '#fffbeb',
      trim: '#059669',
      awningA: '#10b981',
      awningB: '#ffffff',
      signText: '🏫 SCHULE TRAUMSTADT',
      signColor: '#065f46',
      windowItems: ['📝', '👩‍🏫', '📚']
    });
    // School bell gable badge
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(5130, 48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔔', 5130, 48);
    ctx.restore();

    // 14. Tierheim Traumstadt (x: 5445)
    drawShoppingStreetStore({
      x: 5445,
      wall: '#f0f9ff',
      trim: '#0284c7',
      awningA: '#0ea5e9',
      awningB: '#fef3c7',
      signText: '🐶 TIERHEIM',
      signColor: '#0c4a6e',
      windowItems: ['🐶', '🐱', '🐰']
    });

    // 15. Kita „Sonnenschein“ (x: 5760)
    drawShoppingStreetStore({
      x: 5760,
      wall: '#fff7ed',
      trim: '#f97316',
      awningA: '#fb923c',
      awningB: '#ffffff',
      signText: '🧸 KITA SONNENSCHEIN',
      signColor: '#c2410c',
      windowItems: ['🧸', '🧱', '🍎']
    });

    // 16. Stadt-Parkplatz (x: 6075)
    {
      const px = 6075;
      const lotW = 248;
      const lotLeft = px - lotW / 2;
      ctx.save();
      // Asphalt parking lot bay
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(lotLeft, 86, lotW, 152, [14, 14, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // White parking bay lines (4 bays)
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      for (let bi = 1; bi <= 3; bi++) {
        const lx = lotLeft + bi * (lotW / 4);
        ctx.beginPath();
        ctx.moveTo(lx, 128);
        ctx.lineTo(lx, 234);
        ctx.stroke();
      }
      // Blue P Sign
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(px - 72, 54, 144, 28, [10]);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '800 12px "Outfit", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🅿️ STADT-PARKPLATZ', px, 68);

      // Parked town car in Bay 1 + player's owned (unequipped) vehicles/mounts in Bays 2..4!
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(lotLeft + 10, 160, 42, 62, [9]);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(lotLeft + 15, 170, 32, 16, [4]);
      ctx.fill();

      const activeTrNow = HomeManager.getActiveTransport();
      const parkedList = [
        ...HomeManager.getOwnedVehicles().map((v) => ({ kind: 'vehicle', id: v.id })),
        ...HomeManager.getOwnedMounts().map((m) => ({ kind: 'mount', id: m.id }))
      ].filter((t) => !(activeTrNow && activeTrNow.kind === t.kind && activeTrNow.id === t.id));

      parkedList.slice(0, 3).forEach((tr, idx) => {
        const bayCenter = lotLeft + (idx + 1.5) * (lotW / 4);
        if (tr.kind === 'vehicle') {
          const parkedScale = isCarVariant(getTransportMeta(tr)) ? 0.42 : 0.56;
          drawVehicleVector(ctx, tr.id, bayCenter, 198, 0, false, 1, parkedScale);
        } else {
          drawMountVector(ctx, tr.id, bayCenter, 198, animFrame, false, 1, 0.56);
        }
      });

      ctx.restore();
    }

    // 17. Renn-Stadion Arch (x: 6390)
    ctx.save();
    ctx.strokeStyle = '#f43f8e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(6390, 222, 86, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(6390, 222, 76, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(6300, 208, 180, 26, [13]);
    ctx.fill();
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#be185d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏃 Renn-Stadion (Start!)', 6390, 221);
    ctx.restore();

    // 18. Baum-zu-Baum-Kletterpark & Freizeitvereine (x: 6720)
    drawShoppingStreetStore({
      x: 6720,
      wall: '#ecfdf5',
      trim: '#15803d',
      awningA: '#f59e0b',
      awningB: '#ffffff',
      signText: '🌲 BAUM-KLETTERPARK',
      signColor: '#166534',
      windowItems: ['🌲', '🧗', '🎪']
    });

    // 19. Schwimmbad & Sprungbrett (x: 7080)
    drawShoppingStreetStore({
      x: 7080,
      wall: '#f0f9ff',
      trim: '#0284c7',
      awningA: '#0ea5e9',
      awningB: '#ffffff',
      signText: '🏊 SCHWIMMBAD & SPRUNG',
      signColor: '#0369a1',
      windowItems: ['🏊', '🤿', '💦']
    });

    // 20. Hüpfburgen & Kinderspielplatz (x: 7440)
    drawShoppingStreetStore({
      x: 7440,
      wall: '#fdf2f8',
      trim: '#db2777',
      awningA: '#ec4899',
      awningB: '#fde047',
      signText: '🏰 HÜPFBURG & SPIELPLATZ',
      signColor: '#be185d',
      windowItems: ['🏰', '🛝', '🎠']
    });

    // Shop-specific Festival Decoration (Balloons + Fest Banner above the celebrating shop!)
    const activeFest = FestivalManager.getActiveFestival();
    if (activeFest && activeFest.kind === 'shop') {
      const shopPlace = TOWN_PLACES.find((pl) => pl.shopId === activeFest.shopId);
      if (shopPlace) {
        ctx.save();
        const bob = Math.sin(animFrame * 0.08) * 4;
        const bCols = ['#ec4899', '#fbbf24', '#38bdf8', '#10b981'];
        [-96, -78, 78, 96].forEach((ox, bi) => {
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(shopPlace.x + ox, 70);
          ctx.lineTo(shopPlace.x + ox, 40 + bob);
          ctx.stroke();
          ctx.fillStyle = bCols[bi % bCols.length];
          ctx.beginPath();
          ctx.arc(shopPlace.x + ox, 34 + bob, 9, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = activeFest.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(shopPlace.x - 68, 22 + bob * 0.4, 136, 22, [11]);
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#9d174d';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎉 FEST! -${Math.round((activeFest.discount || 0.2) * 100)}%`, shopPlace.x, 33 + bob * 0.4);
        ctx.restore();
      }
    }

    // Town-Wide Street Festival Decorations & Interactive Booth on Lower Promenade!
    if (activeFest && activeFest.kind === 'town') {
      ctx.save();
      // Overhead colorful bunting flags along the Einkaufsstraße
      const flagColors = ['#ec4899', '#fbbf24', '#38bdf8', '#10b981', '#a855f7'];
      for (let bx = STREET_START_X + 30; bx < WORLD_WIDTH - 120; bx += 220) {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx, 42);
        ctx.quadraticCurveTo(bx + 110, 74, bx + 220, 42);
        ctx.stroke();
        for (let f = 1; f <= 6; f++) {
          const t = f / 7;
          const fx = bx + t * 220;
          const fy = 42 + 4 * t * (1 - t) * 32;
          ctx.fillStyle = flagColors[(f + Math.floor(bx / 100)) % flagColors.length];
          ctx.beginPath();
          ctx.moveTo(fx - 7, fy);
          ctx.lineTo(fx + 7, fy);
          ctx.lineTo(fx, fy + 14);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Interactive Festival Booth on Lower Promenade
      const fx = activeFest.boothX;
      const fy = activeFest.boothY + 12;
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(fx - 56, fy - 42, 112, 42, [10]);
      ctx.fill();
      ctx.strokeStyle = activeFest.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (let si = 0; si < 5; si++) {
        ctx.fillStyle = si % 2 === 0 ? activeFest.accent : '#ffffff';
        ctx.beginPath();
        ctx.roundRect(fx - 58 + si * 23.2, fy - 58, 23.2, 18, [4, 4, 8, 8]);
        ctx.fill();
      }
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(activeFest.claimedGift ? `${activeFest.icon} Fest-Stand` : `🎁 ${activeFest.boothLabel}`, fx, fy - 20);
      ctx.restore();
    }

    // Player's Own Flea Market Spot on Lower Promenade (x: 2452, y: 408)
    {
      const fmState = FleamarketManager.getState();
      const fx = 2452;
      const fy = 422;
      ctx.save();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(fx - 56, fy - 34, 112, 32, [9]);
      ctx.fill();
      ctx.strokeStyle = fmState.standOpen ? '#10b981' : '#d97706';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (let si = 0; si < 4; si++) {
        ctx.fillStyle = si % 2 === 0 ? '#f43f5e' : '#fef3c7';
        ctx.beginPath();
        ctx.roundRect(fx - 58 + si * 29, fy - 50, 29, 17, [4, 4, 8, 8]);
        ctx.fill();
      }
      // Show up to 3 item icons on the mini table
      if (fmState.slots.length > 0) {
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        fmState.slots.slice(0, 3).forEach((s, idx) => {
          ctx.fillText(s.icon, fx - 24 + idx * 24, fy - 24);
        });
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fx - 54, fy - 72, 108, 19, [9]);
      ctx.fill();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = fmState.standOpen ? '#047857' : '#b45309';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmState.standOpen ? '🧺 Flohmarkt (Offen!)' : '🧺 Dein Flohmarktstand', fx, fy - 62.5);
      ctx.restore();
    }

    // Animated city cars behind player Y + intermittent traffic lights!
    drawStreetCars((car) => getStreetCarLaneY(car) <= player.y);
    drawTrafficLights();

    // Red street fire hydrants along the shopping street sidewalk
    [2765, 4725].forEach((hx) => {
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(hx - 7, 224, 14, 24, [5, 5, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(hx - 10, 230, 20, 5);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(hx, 224, 5, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    });

    // Pulsing target beacons for active outdoor Praktikum mission stops
    const activeOutdoorDraw = PraktikumManager.getActiveOutdoorMission();
    if (activeOutdoorDraw && Array.isArray(activeOutdoorDraw.stops)) {
      activeOutdoorDraw.stops.forEach((st) => {
        if (st.done) return;
        const bob = Math.sin(animFrame * 0.14) * 5;
        ctx.save();
        ctx.strokeStyle = activeOutdoorDraw.accent || '#0284c7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(st.x, st.y + 8, 22 + Math.sin(animFrame * 0.14) * 3, 8, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = activeOutdoorDraw.accent || '#0284c7';
        ctx.beginPath();
        ctx.roundRect(st.x - 56, st.y - 76 + bob, 112, 24, [12]);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎯 ${st.icon} Praktikum`, st.x, st.y - 64 + bob);
        ctx.restore();
      });
    }

    // New People to Meet along the Shopping Street & Promenade!
    const currentRoommateId = SocialManager.getRoommate()?.id;
    const roommateLifeNow = currentRoommateId ? SocialManager.getRoommateLife() : null;
    NEW_ACQUAINTANCES.forEach((p, idx) => {
      const prog = SocialManager.getAcquaintanceProgress(p.id);
      const isRoommate = p.id === currentRoommateId;
      const isRmWorking = isRoommate && roommateLifeNow?.activity === 'working';
      ctx.save();
      ctx.translate(p.townX, p.townY);
      ctx.scale(0.84, 0.84);
      renderCharacter(ctx, 0, 0, p.charConfig, {
        frame: animFrame + idx * 23,
        pose: npcSpeeches.has(p.id) ? 'talk' : 'idle',
        facing: player.x >= p.townX ? 1 : -1
      });
      ctx.restore();

      const badge = isRmWorking
        ? `💼 ${p.name} arbeitet!`
        : isRoommate
          ? `🏡 ${p.name} (Wohnt bei dir)`
          : prog.stage === 0
            ? `🆕 ${p.name} kennenlernen!`
            : prog.stage >= 3
              ? `💛 ${p.name}`
              : `${p.icon} ${p.name}`;
      ctx.save();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      const bw = ctx.measureText(badge).width + 14;
      ctx.fillStyle = isRoommate ? '#dcfce7' : (prog.stage === 0 ? '#fffbeb' : '#ffffff');
      ctx.strokeStyle = isRoommate ? '#10b981' : (prog.stage === 0 ? '#f59e0b' : '#ec4899');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(p.townX - bw / 2, p.townY + 8, bw, 18, [9]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isRoommate ? '#166534' : (prog.stage === 0 ? '#92400e' : '#831843');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, p.townX, p.townY + 17);
      ctx.restore();
    });

    const activeTransport = HomeManager.getActiveTransport();
    const activeTrMeta = getTransportMeta(activeTransport);
    const isMovingNow = player.pose === 'walk';
    const petsRideWithPlayer = Boolean(activeTrMeta && HomeManager.getPetTransportMode() === 'ride');
    let ridingPetsList = [];

    if (petsRideWithPlayer) {
      ridingPetsList = petFollowers.getRidingEntries();
      const rideOffsets = getCompanionRideOffsets(activeTrMeta, ridingPetsList.length, player.facing, animFrame, isMovingNow);
      petFollowers.syncRideHitboxes(player.x, player.y, rideOffsets, player.facing);
    } else {
      // Companion Pets following player along the walkable paths (or alongside road vehicles)!
      const onRoadWithVehicle = canDriveStreetRoad() && player.x >= STREET_START_X;
      const petMinY = onRoadWithVehicle
        ? SIDEWALK_MIN_Y
        : (player.y >= LOWER_WALK_MIN_Y ? LOWER_WALK_MIN_Y : SIDEWALK_MIN_Y);
      const petMaxY = onRoadWithVehicle
        ? LOWER_WALK_MAX_Y
        : player.y >= LOWER_WALK_MIN_Y
          ? LOWER_WALK_MAX_Y
          : (player.x > GARDEN_LEFT_X && player.x < GARDEN_RIGHT_X && player.y > SIDEWALK_MAX_Y)
            ? GARDEN_PATH_MAX_Y
            : (isPointOnCrosswalk(player.x) && player.y > SIDEWALK_MAX_Y ? LOWER_WALK_MAX_Y : SIDEWALK_MAX_Y);
      petFollowers.update(player.x, player.y + 4, player.facing, {
        minX: 44,
        maxX: WORLD_WIDTH - 44,
        minY: petMinY,
        maxY: petMaxY
      });
      petFollowers.draw(ctx, animFrame, {
        scale: 0.92,
        showLeashes: true,
        anchorX: player.x,
        anchorY: player.y + 4,
        facing: player.facing
      });
    }

    // Player Character (on foot, riding a mount, or driving/riding a vehicle!)
    drawPlayerWithTransport(
      ctx,
      player.x,
      player.y,
      animFrame,
      isMovingNow,
      player.facing,
      PlayerConfig,
      player.pose,
      false,
      activeTransport,
      0.84,
      ridingPetsList
    );

    // Draw foreground lane street cars in front of player when player is on sidewalk or upper lane
    drawStreetCars((car) => getStreetCarLaneY(car) > player.y);

    // Comic speech bubbles for NPCs & Player!
    townPeople.forEach((p) => {
      const sp = npcSpeeches.get(p.id);
      if (sp && sp.timer > 0) {
        drawCanvasSpeechBubble(ctx, p.x, p.y - 102, sp.text, {
          accent: p.isNewPerson ? '#f59e0b' : '#0ea5e9',
          minX: 10,
          maxX: WORLD_WIDTH - 10
        });
      }
    });
    if (player.speechTimer > 0 && player.speechText) {
      drawCanvasSpeechBubble(ctx, player.x, player.y - 104, player.speechText, {
        accent: '#ec4899',
        minX: 10,
        maxX: WORLD_WIDTH - 10
      });
    }

    ctx.restore();

    // Banner at top of canvas
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 190, 10, 380, 22, [11]);
    ctx.fill();
    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.fillStyle = '#271333';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const zoneLabel = player.x >= 6550
      ? '🎪 FREIZEIT-BEZIRK · Baum-Kletterpark, Schwimmbecken, Hüpfburgen & Vereine!'
      : player.x >= STREET_START_X
        ? '🛍️ EINKAUFSSTRASSE · Geh in die Geschäfte!'
        : '🏡 WOHNVIERTEL · Weiter rechts ist die Geschäftsstraße!';
    ctx.fillText(zoneLabel, w / 2, 21);
    ctx.restore();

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

  window.addEventListener('runner:coins-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      updateCoinsUI();
    }
  });

  window.addEventListener('runner:roommate-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      talkPanel.refresh();
    }
  });

  window.addEventListener('runner:transport-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      if (isDrivingCar()) putCarOnStreet();
      renderTransportBar();
    }
  });

  window.addEventListener('runner:pet-transport-mode-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      renderTransportBar();
    }
  });

  window.addEventListener('runner:pets-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      renderTransportBar();
    }
  });

  window.addEventListener('runner:praktikum-updated', () => {
    if (stateManager.getState() === 'TOWN') {
      renderPraktikumBanner();
    }
  });

  stateManager.onStateChange((newState, payload) => {
    if (newState === 'TOWN') {
      lastCompletedOutdoorPlaceId = null;
      if (payload && payload.openShop) {
        stateManager.setState('STORE', { shopId: payload.openShop, aisle: payload.shopTab || null, from: payload.from || 'TOWN' });
        return;
      } else if (payload && payload.from === 'STORE' && payload.lastShopId) {
        const target = TOWN_PLACES.find((p) => p.shopId === payload.lastShopId);
        if (target) {
          player.x = target.x;
          player.y = 274;
        }
      } else if (payload && payload.from === 'HOME') {
        player.x = 155;
        player.y = 266;
      } else if (payload && payload.from === 'PETSITTING') {
        player.x = 880;
        player.y = 274;
      } else if (payload && payload.from === 'BANK') {
        player.x = 3240;
        player.y = 266;
      } else if (payload && payload.from === 'ICECREAM') {
        player.x = 3555;
        player.y = 266;
      } else if (payload && payload.from === 'CLINIC_VET') {
        player.x = 3870;
        player.y = 266;
      } else if (payload && payload.from === 'CLINIC_HUMAN') {
        player.x = 4185;
        player.y = 266;
      } else if (payload && payload.from === 'STATION_POLICE') {
        player.x = 4500;
        player.y = 266;
      } else if (payload && payload.from === 'STATION_FIRE') {
        player.x = 4815;
        player.y = 266;
      } else if (payload && payload.from === 'COMMUNITY_SCHOOL') {
        player.x = 5130;
        player.y = 266;
      } else if (payload && payload.from === 'COMMUNITY_SHELTER') {
        player.x = 5445;
        player.y = 266;
      } else if (payload && payload.from === 'COMMUNITY_KITA') {
        player.x = 5760;
        player.y = 266;
      } else if (payload && payload.from === 'FLEAMARKET') {
        player.x = 2452;
        player.y = 408;
      } else if (payload && payload.from === 'LEISURE') {
        const z = payload.leisureZone;
        player.x = z === 'pool' ? 7080 : z === 'playground' ? 7440 : 6720;
        player.y = 266;
      } else if (payload && payload.from === 'EDITOR') {
        player.x = 1980;
        player.y = 266;
      } else {
        // Default landing right on the Shopping Street so the user immediately sees the street & stores!
        player.x = 1490;
        player.y = 268;
      }
      if (isDrivingCar()) {
        putCarOnStreet();
      }
      FestivalManager.tick();
      const debtMailRes = MailboxManager.checkAndDeliverDebtNotices();
      player.waypoints = [];
      player.pendingPlace = null;
      player.pendingCallback = null;
      player.speechTimer = 0;
      petFollowers.reset(player.x, player.y + 4);
      MailboxManager.ensureDailyMail();
      updateCoinsUI();
      renderFestivalBanner();
      renderPraktikumBanner();
      renderDistrictBar();
      renderTransportBar();
      talkPanel.refresh();
      const activeOutdoorOnEnter = PraktikumManager.getActiveOutdoorMission();
      if (activeOutdoorOnEnter && statusEl) {
        statusEl.textContent = `💼 Praktikum draußen: ${activeOutdoorOnEnter.workingText}`;
      } else if (debtMailRes?.delivered && statusEl) {
        statusEl.textContent = debtMailRes.stage >= 2
          ? '🚓 Eilbrief im Briefkasten: Vorladung der Polizeiwache wegen offener Schulden!'
          : '📬 Neuer Mahnbrief im Briefkasten! Schau rein & mach einen Kompromiss!';
      } else if (BankManager.getDebtInfo().debtStage >= 2 && BankManager.getDebt() > 0 && statusEl) {
        statusEl.textContent = '🚓 Offene Schulden: Bitte geh zur Polizeiwache (x: 4500) oder öffne den 📬 Briefkasten!';
      }
      startLoop();
    } else {
      stopLoop();
    }
  });
}
