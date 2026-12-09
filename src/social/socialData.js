import {
  HomeManager,
  normalizeHealthCondition,
  areDoctorOrdersDone,
  advanceOrderProgress
} from '../home/homeData.js';
import { FamilyManager } from '../home/familyData.js';
import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';
import { MailboxManager } from '../mailbox/mailboxData.js';

const SOCIAL_KEY = 'runner_social_state';

export const NEW_ACQUAINTANCES = [
  {
    id: 'mila',
    name: 'Mila',
    icon: '📸',
    role: 'Tierfotografin',
    jobTitle: 'Tierfotografin',
    jobPlace: 'Promenade & Tierhandlung',
    jobCoins: 3,
    hobby: 'Fotos von Hunden, Katzen & Sonnenuntergängen machen',
    favoriteFood: 'Pistazien-Eis 🍨',
    townX: 2475,
    townY: 416,
    spotLabel: 'Promenade bei der Tierhandlung',
    introLine: 'Hallo! Ich bin Mila und fotografiere heute die süßen Tiere in der Traumstadt! Wollen wir uns kennenlernen?',
    facts: [
      'Ich reise mit meiner Sofortbildkamera durch die ganze Traumstadt.',
      'Mein größter Traum ist ein Foto-Album mit allen Nachbar-Hunden!',
      'Ich liebe Pistazien-Eis und gehe abends gern durchs Wohnviertel spazieren.'
    ],
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_4', hairId: 'hair_flower', hairColor: '#b45309' },
      clothes: {
        top: { style: 'jacket', color: '#0ea5e9', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#1e293b' },
        shoes: { style: 'sneakers', color: '#fde047' }
      }
    }
  },
  {
    id: 'tom',
    name: 'Tom',
    icon: '🛹',
    role: 'Gärtner & Skater',
    jobTitle: 'Gärtner & Skater-Coach',
    jobPlace: 'Park & Supermarkt',
    jobCoins: 3,
    hobby: 'Obstbäume pflegen & auf dem Board durch den Park rollen',
    favoriteFood: 'Frische Äpfel & Herzwaffeln 🧇',
    townX: 1515,
    townY: 416,
    spotLabel: 'Promenade am Supermarkt',
    introLine: 'Hey! Ich bin Tom – neu hier im Viertel! Kennst du schon den besten Platz zum Skaten und Gärtnern?',
    facts: [
      'Ich bin letzte Woche in die Straße hinter dem Supermarkt gezogen.',
      'Ich züchte rote Äpfel und repariere alte Skateboards.',
      'Wenn du mal Lust auf ein Wettrennen hast, schreib mir einfach im Briefkasten!'
    ],
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_2', hairId: 'hair_2', hairColor: '#0f172a' },
      clothes: {
        top: { style: 'hoodie', color: '#10b981', stickers: [{ type: 'lightning', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'cargo', color: '#334155' },
        shoes: { style: 'sneakers', color: '#ffffff' }
      }
    }
  },
  {
    id: 'lina',
    name: 'Lina',
    icon: '🎨',
    role: 'Malerin & Buchfreundin',
    jobTitle: 'Malerin im Traum-Café',
    jobPlace: 'Traum-Café & Atelier',
    jobCoins: 4,
    hobby: 'Aquarell-Bilder malen & gemütlich im Café lesen',
    favoriteFood: 'Erdbeer-Shake & Kakao ☕',
    townX: 3410,
    townY: 266,
    spotLabel: 'Vor dem Traum-Café',
    introLine: 'Hallo du! Ich bin Lina und suche schöne Motive für mein neues Skizzenbuch. Wie heißt du denn?',
    facts: [
      'Am liebsten male ich bunte Häuser und glückliche Tiere.',
      'Im Traum-Café trinke ich immer einen warmen Kakao zum Malen.',
      'Ich würde mich riesig freuen, wenn wir richtige Freunde werden!'
    ],
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_8', hairId: 'hair_3', hairColor: '#7c2d12' },
      clothes: {
        top: { style: 'sparkle_top', color: '#f43f5e', stickers: [{ type: 'heart', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'star_jeans', color: '#312e81' },
        shoes: { style: 'glitter_boots', color: '#fbcfe8' }
      }
    }
  },
  {
    id: 'jonas',
    name: 'Jonas',
    icon: '🎸',
    role: 'Musiker & Hobbykoch',
    jobTitle: 'Musiker & Café-Koch',
    jobPlace: 'Traum-Café',
    jobCoins: 4,
    hobby: 'Gitarre spielen & leckere Pfannkuchen backen',
    favoriteFood: 'Schoko-Waffeln & Kakao 🍫',
    townX: 2135,
    townY: 416,
    spotLabel: 'Promenade zwischen Boutique & Möbelhaus',
    introLine: 'Hey! Ich bin Jonas und übe gerade neue Lieder für die Traumstadt! Schön, dich kennenzulernen!',
    facts: [
      'Abends spiele ich am liebsten Akustik-Gitarre im Wohnzimmer.',
      'Ich backe super gern Pfannkuchen und liebe es, gemütlich am Küchentisch zu sitzen.',
      'Wenn wir uns gut verstehen, würde ich total gern eine WG mit dir gründen!'
    ],
    charConfig: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#92400e' },
      clothes: {
        top: { style: 'jacket', color: '#8b5cf6', stickers: [{ type: 'star', x: 0, y: 0.45, scale: 1 }] },
        pants: { style: 'jeans', color: '#1e293b' },
        shoes: { style: 'sneakers', color: '#fbbf24' }
      }
    }
  }
];

export const NEIGHBOR_DIRECTORY = {
  weber: {
    id: 'weber',
    name: 'Herr Weber',
    icon: '🐕',
    role: 'Nachbar & Hundefreund',
    topics: [
      'Bello ist heute wieder voller Energie! Haben deine Tiere auch schon Kunststücke gelernt?',
      'Guten Tag, Nachbar! Vergiss nicht, die Hunde freuen sich immer über ein liebes Wort.',
      'Bei uns in der Straße ist heute herrliches Wetter zum Gassi gehen!'
    ]
  },
  frieda: {
    id: 'frieda',
    name: 'Oma Frieda',
    icon: '🏡',
    role: 'Nachbarin & Bäckerin',
    topics: [
      'Ach wie schön, dich zu sehen! In meiner Küche duftet es heute nach frischem Apfelkuchen.',
      'Schau gerne öfter in deinen Briefkasten – ich schicke dir bald wieder eine Einladung!',
      'Deine Tierchen sehen heute ja besonders gepflegt und fröhlich aus!'
    ]
  },
  kaya: {
    id: 'kaya',
    name: 'Frau Kaya',
    icon: '🐱',
    role: 'Tierliebhaberin & Gärtnerin',
    topics: [
      'Meine Mieze schnurrt schon, wenn sie dich sieht!',
      'Hast du schon deine Beete gegossen? Im Garten blüht heute alles wunderschön.',
      'Ich finde es toll, wie lieb du zu allen Tieren in der Stadt bist!'
    ]
  }
};

export const PET_COMMANDS = [
  { id: 'sit', icon: '🪑', label: 'Sitz!', cmdLabel: 'Sitz machen' },
  { id: 'stay', icon: '🐾', label: 'Bleib!', cmdLabel: 'Hier bleiben' },
  { id: 'follow', icon: '🏃', label: 'Komm her!', cmdLabel: 'Folge mir' },
  { id: 'spin', icon: '🔄', label: 'Dreh dich!', cmdLabel: 'Kunststück' },
  { id: 'fetch', icon: '🦴', label: 'Such!', cmdLabel: 'Voraus laufen' },
  { id: 'rest', icon: '😴', label: 'Schlaf!', cmdLabel: 'Ausruhen' }
];

// In-session active command states per petId (survives screen switches nicely)
const runtimePetCommands = new Map();

export const PetCommandStore = {
  getCommand(petId) {
    return runtimePetCommands.get(petId) || { command: 'follow', stayX: null, stayY: null };
  },
  setCommand(petId, command, stayX = null, stayY = null) {
    const prev = runtimePetCommands.get(petId) || {};
    runtimePetCommands.set(petId, {
      command,
      stayX: command === 'stay' ? (stayX ?? prev.stayX ?? null) : null,
      stayY: command === 'stay' ? (stayY ?? prev.stayY ?? null) : null
    });
  },
  clearStayPositions() {
    runtimePetCommands.forEach((val, key) => {
      if (val.command === 'stay') {
        runtimePetCommands.set(key, { command: 'sit', stayX: null, stayY: null });
      }
    });
  }
};

export function parsePetCommand(inputText, petMeta) {
  const raw = (inputText || '').trim();
  const q = raw.toLowerCase();
  const name = petMeta ? petMeta.name : 'Dein Tier';
  const species = petMeta ? petMeta.species : 'dog';

  const sound = species === 'cat'
    ? 'Miau!'
    : species === 'bunny'
      ? 'Hoppel!'
      : species === 'parrot'
        ? 'Piep!'
        : species === 'fox'
          ? 'Jip!'
          : 'Wuff!';

  if (/\b(sitz|sitzen|hinsetzen|setz)\b/.test(q)) {
    return { command: 'sit', speech: `${sound} *sitzt brav* 🪑`, reply: `🐾 ${name} setzt sich gehorsam auf den Boden!` };
  }
  if (/\b(bleib|warte|stopp|halt|steh)\b/.test(q)) {
    return { command: 'stay', speech: `${sound} *bleibt hier* 🐾`, reply: `🐾 ${name} bleibt genau an dieser Stelle warten, bis du „Komm her“ sagst!` };
  }
  if (/\b(komm|hier|folge|mitkommen|bei fuß|fuß|weiter)\b/.test(q)) {
    return { command: 'follow', speech: `${sound} Bin schon da! 🏃`, reply: `🏃 ${name} läuft sofort wieder fröhlich neben dir mit!` };
  }
  if (/\b(dreh|rolle|kunststück|trick|tanz|spring|hopp|salto)\b/.test(q)) {
    return { command: 'spin', speech: `Huiii! ${sound} ✨`, reply: `🔄 ${name} macht eine flotte Wirbel-Drehung vor Begeisterung!` };
  }
  if (/\b(such|hol|apport|lauf|schnüffel|spiel|ball)\b/.test(q)) {
    return { command: 'fetch', speech: `Schnüffel! ${sound} 🦴`, reply: `🦴 ${name} flitzt neugierig voraus, schnüffelt und kommt stolz zurück!` };
  }
  if (/\b(schlaf|platz|ruh|ausruh|hinlegen|müde)\b/.test(q)) {
    return { command: 'rest', speech: `Chrrr... 💤`, reply: `😴 ${name} rollt sich gemütlich zusammen und ruht sich kurz aus.` };
  }
  if (/\b(brav|fein|lieb|gut|süß|super|toller|tolle|knuddel|streichel)\b/.test(q)) {
    return { command: 'praise', speech: `❤️ ${sound} ❤️`, reply: `❤️ ${name} wedelt überglücklich und schmiegt sich an dich!` };
  }
  if (/\b(essen|futter|hunger|leckerli|knochen|trinken|wasser)\b/.test(q)) {
    return { command: 'spin', speech: `Mmmh? Leckerli! 🦴`, reply: `🦴 ${name} spitzt sofort die Ohren – vielleicht gibt's gleich ein Leckerli!` };
  }

  return {
    command: 'praise',
    speech: `${sound} 💕`,
    reply: `💬 ${name} legt fröhlich den Kopf schief: „${sound}“ (Tipp: Sag „Sitz“, „Bleib“, „Komm“, „Dreh dich“, „Such“ oder „Schlaf“!)`
  };
}

function getDefaultRoommateLife() {
  return {
    hunger: 78,
    thirst: 76,
    energy: 86,
    sick: null, // null | { kind, label, since }
    activity: 'idle', // 'idle' | 'eating' | 'drinking' | 'sleeping' | 'working'
    activityStartedAt: 0,
    activityEndsAt: 0,
    sleepRoom: null, // 'roommate_room' | 'living_room' | 'bedroom'
    sleepUntil: 0,
    workShiftCount: 0,
    ticksSinceSickCheck: 0,
    lastSickAt: 0,
    lastTick: Date.now()
  };
}

function getDefaultSocialState() {
  return {
    acquaintances: {}, // { [id]: { stage: 0..3, points: 0, talks: 0, invitedWelcome: false } }
    personAffinity: {}, // { [id]: number }
    roommateId: null, // id of NEW_ACQUAINTANCES currently living with the player
    movedInRewarded: {}, // { [id]: true }
    roommateLife: getDefaultRoommateLife()
  };
}

export const SocialManager = {
  getState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SOCIAL_KEY));
      if (saved && typeof saved === 'object') {
        return {
          acquaintances: saved.acquaintances || {},
          personAffinity: saved.personAffinity || {},
          roommateId: saved.roommateId || null,
          movedInRewarded: saved.movedInRewarded || {},
          roommateLife: {
            ...getDefaultRoommateLife(),
            ...(saved.roommateLife || {})
          }
        };
      }
    } catch {
      // ignore storage errors
    }
    return getDefaultSocialState();
  },

  saveState(state) {
    try {
      localStorage.setItem(SOCIAL_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  },

  getRoommate() {
    const state = this.getState();
    if (!state.roommateId) return null;
    const person = NEW_ACQUAINTANCES.find((p) => p.id === state.roommateId);
    if (!person) return null;
    return {
      ...person,
      progress: state.acquaintances[person.id] || { stage: 3, points: 4, talks: 2, invitedWelcome: true }
    };
  },

  canMoveIn(personId) {
    const person = NEW_ACQUAINTANCES.find((p) => p.id === personId);
    if (!person) return { ok: false, reason: 'not_found', neededTalks: 0 };
    const state = this.getState();
    if (state.roommateId === personId) {
      return { ok: false, reason: 'already_roommate', neededTalks: 0 };
    }
    return { ok: true, reason: 'ready', neededTalks: 0 };
  },

  moveInWith(personId) {
    const person = NEW_ACQUAINTANCES.find((p) => p.id === personId);
    if (!person) return { ok: false, reason: 'not_found' };

    const state = this.getState();
    const prevRoommateId = state.roommateId;
    if (prevRoommateId === personId) {
      return { ok: false, reason: 'already_roommate', person };
    }

    const cur = state.acquaintances[personId] || { stage: 0, points: 0, talks: 0, invitedWelcome: false };
    cur.stage = 3;
    cur.points = Math.max(cur.points || 0, 4);
    cur.invitedWelcome = true;
    state.acquaintances[personId] = cur;
    state.roommateId = personId;
    state.roommateLife = getDefaultRoommateLife();

    // Clear pre-move-in chat history so the roommate never repeats "Hallo, ich bin Lina!"
    npcChatHistories.delete(personId);

    let bonusCoins = 0;
    if (!state.movedInRewarded[personId]) {
      state.movedInRewarded[personId] = true;
      bonusCoins = 4;
      BankManager.depositEarned(bonusCoins, `🏡 Einzugs-Bonus (${person.name})`);
      ShopManager.recordProgress(0, 1);
    }

    MailboxManager.deliverCustomMail({
      id: `mail_movein_${person.id}`,
      category: 'friend',
      categoryLabel: '🏡 Einzug ins Traumhaus',
      senderId: person.id,
      senderName: person.name,
      senderIcon: person.icon,
      title: `Ich bin bei dir eingezogen! 🏡 – ${person.name}`,
      body: `Hurra! Hier ist ${person.name}! Ich habe meine Koffer gepackt und wohne jetzt mit dir zusammen in deinem Haus & Garten. Wir können zusammen am Tisch sitzen, plaudern, essen, trinken, schlafen und sogar ein eigenes WG-Zimmer einrichten!`,
      isInvitation: false,
      rewardCoins: 3
    });
    window.dispatchEvent(new CustomEvent('runner:mailbox-updated'));

    this.saveState(state);
    window.dispatchEvent(new CustomEvent('runner:social-updated'));
    window.dispatchEvent(new CustomEvent('runner:roommate-updated', { detail: { roommateId: personId, prevRoommateId } }));

    return { ok: true, person, bonusCoins, prevRoommateId };
  },

  moveOutRoommate() {
    const state = this.getState();
    if (!state.roommateId) return { ok: false };
    const prev = NEW_ACQUAINTANCES.find((p) => p.id === state.roommateId) || null;
    state.roommateId = null;
    state.roommateLife = getDefaultRoommateLife();
    this.saveState(state);
    window.dispatchEvent(new CustomEvent('runner:social-updated'));
    window.dispatchEvent(new CustomEvent('runner:roommate-updated', { detail: { roommateId: null, prevRoommateId: prev?.id || null } }));
    return { ok: true, prev };
  },

  getRoommateLife() {
    const state = this.getState();
    if (!state.roommateId) return null;
    const person = NEW_ACQUAINTANCES.find((p) => p.id === state.roommateId);
    if (!person) return null;

    const life = state.roommateLife || getDefaultRoommateLife();
    if (life.sick) {
      life.sick = normalizeHealthCondition(life.sick);
    }
    const now = Date.now();
    let changed = false;

    if (life.activity === 'working' && life.activityEndsAt > 0 && now >= life.activityEndsAt) {
      const earned = person.jobCoins || 3;
      life.activity = 'idle';
      life.activityStartedAt = 0;
      life.activityEndsAt = 0;
      life.energy = Math.max(12, Math.round((life.energy ?? 80) - 18));
      life.hunger = Math.max(12, Math.round((life.hunger ?? 75) - 14));
      life.thirst = Math.max(12, Math.round((life.thirst ?? 75) - 18));
      life.workShiftCount = (life.workShiftCount || 0) + 1;
      changed = true;
      state.roommateLife = life;
      this.saveState(state);
      BankManager.depositEarned(earned, `💼 WG-Gehalt (${person.name})`);
      window.dispatchEvent(new CustomEvent('runner:roommate-event', {
        detail: { type: 'work_done', person, coins: earned }
      }));
    } else if ((life.activity === 'eating' || life.activity === 'drinking') && life.activityEndsAt > 0 && now >= life.activityEndsAt) {
      life.activity = 'idle';
      life.activityStartedAt = 0;
      life.activityEndsAt = 0;
      changed = true;
      state.roommateLife = life;
      this.saveState(state);
    }

    if (changed) {
      window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    }
    return life;
  },

  _maybeTriggerRoommateSickness(life, source = 'tick') {
    const now = Date.now();
    if (life.sick) return null;
    if (now - (life.lastSickAt || 0) < 180000) return null;
    life.ticksSinceSickCheck = (life.ticksSinceSickCheck || 0) + 1;
    if (source === 'tick' && life.ticksSinceSickCheck < 5) return null;

    const low = (life.energy ?? 85) < 28 || (life.hunger ?? 75) < 25 || (life.thirst ?? 75) < 25;
    let chance = 0.015;
    if (low) chance *= 2.2;
    if (Math.random() >= chance) return null;

    const kinds = [
      { kind: 'cold', label: 'Leichte Erkältung' },
      { kind: 'flu', label: 'Fiebrige Grippe' }
    ];
    const pick = kinds[Math.floor(Math.random() * kinds.length)];
    life.sick = normalizeHealthCondition({ ...pick, since: now });
    life.lastSickAt = now;
    life.ticksSinceSickCheck = 0;
    return life.sick;
  },

  tickRoommateLife(options = {}) {
    const { isPlayerSleeping = false } = options;
    const state = this.getState();
    if (!state.roommateId) return null;
    const person = NEW_ACQUAINTANCES.find((p) => p.id === state.roommateId);
    if (!person) return null;

    // Resolve any finished timed activity first
    const resolved = this.getRoommateLife();
    const freshState = this.getState();
    const life = resolved || freshState.roommateLife || getDefaultRoommateLife();
    if (life.sick) {
      life.sick = normalizeHealthCondition(life.sick);
    }
    const now = Date.now();
    const hasOwnRoom = HomeManager.hasRoommateRoom();
    const sleepBonus = hasOwnRoom ? 4 : 3;

    let eventPayload = null;

    if (life.activity === 'working') {
      life.lastTick = now;
      freshState.roommateLife = life;
      this.saveState(freshState);
      return { life, event: null };
    }

    if (life.activity === 'sleeping') {
      if (!life.sleepRoom) {
        life.sleepRoom = hasOwnRoom ? 'roommate_room' : 'living_room';
      }
      life.energy = Math.min(100, (life.energy ?? 80) + sleepBonus);
      // Schlafen heilt NICHT automatisch – aber nach Arztbesuch zählt Bettruhe!
      if (life.sick && life.sick.doctorVisited) {
        advanceOrderProgress(life.sick, 'rest', 1);
      }
      if (life.energy >= 100 && (!life.sleepUntil || now >= life.sleepUntil) && Math.random() < 0.25) {
        life.activity = 'idle';
        life.sleepRoom = null;
        life.sleepUntil = 0;
        eventPayload = eventPayload || { type: 'woke_up', person };
      }
    } else {
      life.hunger = Math.max(8, (life.hunger ?? 78) - 2);
      life.thirst = Math.max(8, (life.thirst ?? 76) - 2);
      life.energy = Math.max(8, (life.energy ?? 86) - (isPlayerSleeping ? 1 : 2));

      const newSick = this._maybeTriggerRoommateSickness(life, 'tick');
      if (newSick) {
        eventPayload = { type: 'got_sick', person, sick: newSick };
      } else if (life.activity === 'idle') {
        if (life.energy <= 24) {
          life.activity = 'sleeping';
          life.sleepRoom = hasOwnRoom ? 'roommate_room' : 'living_room';
          life.activityStartedAt = now;
          life.sleepUntil = now + 120000 + Math.floor(Math.random() * 120000);
          eventPayload = { type: 'went_sleep', person, sleepRoom: life.sleepRoom };
        } else if (life.hunger <= 32) {
          const homeState = HomeManager.getState();
          if ((homeState.inventory.fridgeSnacks || 0) > 0) {
            homeState.inventory.fridgeSnacks -= 1;
            HomeManager.saveState(homeState);
            life.hunger = Math.min(100, life.hunger + 36);
          } else {
            life.hunger = Math.min(100, life.hunger + 26);
          }
          life.activity = 'eating';
          life.activityStartedAt = now;
          life.activityEndsAt = now + 6500;
          eventPayload = { type: 'auto_eat', person };
        } else if (life.thirst <= 32) {
          const homeState = HomeManager.getState();
          if ((homeState.inventory.drinks || 0) > 0) {
            homeState.inventory.drinks -= 1;
            HomeManager.saveState(homeState);
            life.thirst = Math.min(100, life.thirst + 38);
          } else {
            life.thirst = Math.min(100, life.thirst + 24);
          }
          life.activity = 'drinking';
          life.activityStartedAt = now;
          life.activityEndsAt = now + 6000;
          eventPayload = { type: 'auto_drink', person };
        } else if (!life.sick && life.energy >= 58 && Math.random() < 0.08) {
          life.activity = 'working';
          life.activityStartedAt = now;
          life.activityEndsAt = now + 20000;
          eventPayload = { type: 'went_work', person };
        }
      }
    }

    life.lastTick = now;
    freshState.roommateLife = life;
    this.saveState(freshState);
    if (eventPayload) {
      window.dispatchEvent(new CustomEvent('runner:roommate-event', { detail: eventPayload }));
    }
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { life, event: eventPayload };
  },

  feedRoommate() {
    const state = this.getState();
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    const homeState = HomeManager.getState();
    let source = 'snack';
    if ((homeState.inventory.fridgeSnacks || 0) > 0) {
      homeState.inventory.fridgeSnacks -= 1;
      HomeManager.saveState(homeState);
      life.hunger = Math.min(100, (life.hunger ?? 70) + 40);
      source = 'fridge_snack';
    } else if ((homeState.inventory.food || 0) > 0) {
      homeState.inventory.food -= 1;
      HomeManager.saveState(homeState);
      life.hunger = Math.min(100, (life.hunger ?? 70) + 45);
      source = 'meal';
    } else {
      life.hunger = Math.min(100, (life.hunger ?? 70) + 26);
    }
    life.activity = 'eating';
    life.sleepRoom = null;
    life.sleepUntil = 0;
    life.activityStartedAt = Date.now();
    life.activityEndsAt = Date.now() + 6500;

    if (life.sick && life.sick.doctorVisited && life.sick.category === 'fracture') {
      advanceOrderProgress(life.sick, 'nourish', 1);
    }

    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { ok: true, person, source, life };
  },

  giveRoommateDrink() {
    const state = this.getState();
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    const homeState = HomeManager.getState();
    let usedStock = false;
    if ((homeState.inventory.drinks || 0) > 0) {
      homeState.inventory.drinks -= 1;
      HomeManager.saveState(homeState);
      life.thirst = Math.min(100, (life.thirst ?? 70) + 42);
      life.energy = Math.min(100, (life.energy ?? 80) + 4);
      usedStock = true;
    } else {
      life.thirst = Math.min(100, (life.thirst ?? 70) + 25);
    }
    life.activity = 'drinking';
    life.sleepRoom = null;
    life.sleepUntil = 0;
    life.activityStartedAt = Date.now();
    life.activityEndsAt = Date.now() + 6000;
    if (life.sick && life.sick.doctorVisited) {
      advanceOrderProgress(life.sick, life.sick.category === 'fracture' ? 'nourish' : 'drink', 1);
    }

    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { ok: true, person, usedStock, life };
  },

  giveRoommateMedicine() {
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    if (!life.sick) return { ok: false, reason: 'healthy', person };
    const sick = normalizeHealthCondition(life.sick);
    if (!sick.doctorVisited) return { ok: false, reason: 'needs_doctor', person, sick };
    const medOrder = sick.orders.find((o) => o.id === 'med');
    if (medOrder?.done) return { ok: false, reason: 'already_taken', person, sick };
    const homeState = HomeManager.getState();
    const meds = homeState.inventory.medicine || 0;
    if (meds <= 0) return { ok: false, reason: 'no_medicine', person, sick };
    homeState.inventory.medicine = meds - 1;
    HomeManager.saveState(homeState);
    advanceOrderProgress(sick, 'med', 1);
    life.sick = sick;
    life.energy = Math.min(100, (life.energy ?? 75) + 10);
    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return {
      ok: true,
      person,
      sick,
      remainingMed: homeState.inventory.medicine,
      readyForCheckup: areDoctorOrdersDone(sick)
    };
  },

  sendRoommateToWork() {
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    if (life.activity === 'working') {
      return { ok: false, reason: 'already_working', person, life };
    }
    if (life.sick) {
      return { ok: false, reason: 'sick', person, life };
    }
    if ((life.energy ?? 80) < 22) {
      return { ok: false, reason: 'tired', person, life };
    }
    life.activity = 'working';
    life.sleepRoom = null;
    life.sleepUntil = 0;
    life.activityStartedAt = Date.now();
    life.activityEndsAt = Date.now() + 18000;
    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { ok: true, person, life };
  },

  toggleRoommateSleep(options = {}) {
    const preferredRoom = typeof options === 'string' ? options : (options?.preferredRoom || null);
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    if (life.activity === 'working') {
      return { ok: false, reason: 'working', person, life };
    }
    const sleeping = life.activity === 'sleeping';
    const now = Date.now();
    if (sleeping) {
      life.activity = 'idle';
      life.sleepRoom = null;
      life.sleepUntil = 0;
    } else {
      life.activity = 'sleeping';
      if (HomeManager.hasRoommateRoom()) {
        life.sleepRoom = 'roommate_room';
      } else if (preferredRoom === 'bedroom' && HomeManager.hasItem('expansions', 'bedroom')) {
        life.sleepRoom = 'bedroom';
      } else {
        life.sleepRoom = 'living_room';
      }
      life.sleepUntil = now + 120000 + Math.floor(Math.random() * 120000);
    }
    life.activityStartedAt = now;
    life.activityEndsAt = 0;
    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { ok: true, sleeping: !sleeping, sleepRoom: life.sleepRoom, person, life };
  },

  healRoommateAtClinic({ useMedicine = true, feeCoins = 5 } = {}) {
    const person = this.getRoommate();
    if (!person) return { ok: false, reason: 'no_roommate' };
    const life = this.getRoommateLife() || getDefaultRoommateLife();
    const sick = normalizeHealthCondition(life.sick);
    const homeState = HomeManager.getState();

    // Gesund -> Vorsorge-Check
    if (!sick) {
      let paidCoins = 0;
      const coins = ShopManager.getCoins();
      if (feeCoins > 0 && coins > 0) {
        paidCoins = Math.min(coins, feeCoins);
        ShopManager.setCoins(coins - paidCoins);
      }
      life.energy = Math.min(100, (life.energy ?? 75) + 12);
      life.thirst = Math.min(100, (life.thirst ?? 70) + 10);
      const latest = this.getState();
      latest.roommateLife = life;
      this.saveState(latest);
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
      return { ok: true, mode: 'checkup', person, wasSick: false, usedMed: false, paidCoins, life };
    }

    // Erstbesuch -> Diagnose & Rezept
    if (!sick.doctorVisited) {
      const meds = homeState.inventory.medicine || 0;
      let paidCoins = 0;
      let usedMed = false;
      if (sick.category !== 'fracture' && useMedicine && meds > 0) {
        homeState.inventory.medicine = meds - 1;
        HomeManager.saveState(homeState);
        usedMed = true;
      } else if (feeCoins > 0) {
        const coins = ShopManager.getCoins();
        if (coins >= feeCoins) {
          ShopManager.setCoins(coins - feeCoins);
          paidCoins = feeCoins;
        } else if (coins > 0) {
          paidCoins = coins;
          ShopManager.setCoins(0);
        }
      }
      sick.doctorVisited = true;
      if (usedMed) advanceOrderProgress(sick, 'med', 1);
      sick.doctorAdvice = `Dr. Claras Anweisung für ${person.name}: Zuhause Medizin nehmen, schlafen & viel trinken – danach zur Nachkontrolle!`;
      life.sick = sick;
      const latest = this.getState();
      latest.roommateLife = life;
      this.saveState(latest);
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
      return { ok: true, mode: 'prescribed', person, wasSick: true, sick, usedMed, paidCoins, life };
    }

    // Noch nicht alle Anweisungen erfüllt
    if (!areDoctorOrdersDone(sick)) {
      return {
        ok: false,
        reason: 'orders_incomplete',
        person,
        sick,
        missingOrders: sick.orders.filter((o) => !o.done),
        life
      };
    }

    // Alle Anweisungen erfüllt -> Heilung!
    life.sick = null;
    life.energy = Math.min(100, (life.energy ?? 75) + 26);
    life.thirst = Math.min(100, (life.thirst ?? 70) + 14);
    if (life.activity === 'sleeping') {
      life.activity = 'idle';
      life.sleepRoom = null;
      life.sleepUntil = 0;
    }

    const latest = this.getState();
    latest.roommateLife = life;
    this.saveState(latest);
    window.dispatchEvent(new CustomEvent('runner:coins-updated'));
    window.dispatchEvent(new CustomEvent('runner:roommate-life-updated', { detail: { life } }));
    return { ok: true, mode: 'healed', person, wasSick: true, usedMed: false, paidCoins: 0, remaining: homeState.inventory.medicine, life };
  },

  healRoommate() {
    return this.healRoommateAtClinic({ useMedicine: true, feeCoins: 5 });
  },

  getAcquaintanceProgress(personId) {
    const state = this.getState();
    const rec = state.acquaintances[personId];
    return rec || { stage: 0, points: 0, talks: 0, invitedWelcome: false };
  },

  getStageLabel(stage) {
    if (stage >= 3) return '💛 Neue Freundschaft!';
    if (stage === 2) return '🌟 Gute Bekanntschaft';
    if (stage === 1) return '👋 Kennengelernt';
    return '🆕 Neu (Kennenlernen!)';
  },

  getPersonAffinity(personId) {
    const state = this.getState();
    return state.personAffinity[personId] || 0;
  },

  advanceAcquaintance(personId, stepBonus = 1) {
    const person = NEW_ACQUAINTANCES.find((p) => p.id === personId);
    if (!person) return null;

    const state = this.getState();
    const cur = state.acquaintances[personId] || { stage: 0, points: 0, talks: 0, invitedWelcome: false };
    const prevStage = cur.stage;

    cur.talks += 1;
    cur.points += stepBonus;
    if (cur.stage === 0) {
      cur.stage = 1;
    } else if (cur.points >= 4) {
      cur.stage = 3;
    } else if (cur.points >= 2) {
      cur.stage = Math.max(cur.stage, 2);
    }

    let coinsEarned = 0;
    let unlockedMail = false;

    if (prevStage === 0 && cur.stage >= 1) {
      coinsEarned += 2;
      unlockedMail = true;
    }
    if (prevStage < 3 && cur.stage === 3) {
      coinsEarned += 4;
    }

    if (coinsEarned > 0) {
      BankManager.depositEarned(coinsEarned, `🌟 Freundschaft mit ${person.name}`);
      ShopManager.recordProgress(0, 1);
    }

    // Deliver a friendly greeting letter into the Briefkasten once befriended (stage >= 2) if not sent yet
    if (cur.stage >= 2 && !cur.invitedWelcome) {
      cur.invitedWelcome = true;
      MailboxManager.deliverCustomMail({
        id: `mail_newfriend_${person.id}`,
        category: 'friend',
        categoryLabel: '🌟 Neue Bekanntschaft',
        senderId: person.id,
        senderName: person.name,
        senderIcon: person.icon,
        title: `Schön, dich kennengelernt zu haben! – ${person.name}`,
        body: `Hallo! Hier ist ${person.name} (${person.role}). Es war so schön, mit dir zu plaudern! Schreib mir gern jederzeit oder lad mich zu einem Ausflug ein!`,
        isInvitation: false,
        rewardCoins: 2
      });
      window.dispatchEvent(new CustomEvent('runner:mailbox-updated'));
    }

    state.acquaintances[personId] = cur;
    this.saveState(state);
    window.dispatchEvent(new CustomEvent('runner:social-updated'));

    return {
      person,
      prevStage,
      stage: cur.stage,
      stageLabel: this.getStageLabel(cur.stage),
      coinsEarned,
      unlockedMail
    };
  },

  getBefriendedContacts() {
    const state = this.getState();
    return NEW_ACQUAINTANCES
      .filter((p) => (state.acquaintances[p.id]?.stage || 0) >= 1)
      .map((p) => ({
        id: p.id,
        name: p.name,
        icon: p.icon,
        role: p.role,
        isNewFriend: true,
        stage: state.acquaintances[p.id]?.stage || 1
      }));
  },

  recordTalk(personId) {
    const state = this.getState();
    state.personAffinity[personId] = (state.personAffinity[personId] || 0) + 1;
    this.saveState(state);
    if (NEW_ACQUAINTANCES.some((p) => p.id === personId)) {
      return this.advanceAcquaintance(personId, 1);
    }
    return null;
  }
};

const npcChatHistories = new Map();
const localReplyCounters = new Map();
let apiFallbackUntil = 0;

function pickRotating(id, list) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const count = localReplyCounters.get(id) || 0;
  localReplyCounters.set(id, count + 1);
  return list[count % list.length];
}

const STORE_LABELS = {
  supermarket: 'Stadt-Supermarkt',
  salon: 'Friseurladen „Glanz & Schnitt“',
  boutique: 'Mode- & Style-Boutique',
  furniture: 'Möbel- & Bau-Kaufhaus',
  petshop: 'Tierhandlung & Reithof',
  vehicles: 'Fahrzeug- & Gefährte-Haus'
};

const STORE_DESCRIPTIONS = {
  supermarket: 'frisches Obst, Snacks, Koch-Zutaten, Getränke, Tierfutter sowie Tee und Medizin',
  salon: 'schicke Frisuren und bunte Haarfarben direkt zum Anprobieren',
  boutique: 'coole Outfits, Oberteile, Hosen, Schuhe und Tickets für neue Renn-Welten',
  furniture: 'Möbel, Zimmer-Ausbauten (wie Schlafzimmer, Tierzimmer, WG-Zimmer, Stall) und Gartendeko',
  petshop: 'niedliche Haustiere, treue Reittiere (Pferde, Pony, Einhorn) und Tier-Zubehör',
  vehicles: 'Skateboards, Scooter, Fahrräder, Motorräder und Traum-Autos'
};

function buildLocalPersonReply(target, playerText, sceneContext, meta) {
  const {
    id,
    name,
    newPerson,
    isRoommateNow,
    hasOwnRoom,
    roommateLife,
    petNames,
    homeState,
    economy
  } = meta;
  const raw = String(playerText || '').trim();
  const q = raw.toLowerCase();
  const scene = sceneContext?.scene || 'town';
  const shopId = sceneContext?.shopId || null;
  const shopName = (shopId && STORE_LABELS[shopId]) || 'diesem Laden';
  const neighbor = NEIGHBOR_DIRECTORY[id] || null;
  const petMention = petNames.length > 0 ? petNames[0] : null;
  const childrenList = Array.isArray(meta.children) ? meta.children : [];

  if (target?.kind === 'child') {
    const c = target.childData || {};
    if (/(kita|kindergarten|spielen|bauklötz|rutsch|freunde)/i.test(q)) {
      return {
        reply: c.location === 'kita'
          ? `In der Kita Sonnenschein macht es so viel Spaß mit Leni, Benny und den Bauklötzen! 🧸🧱`
          : `Ich möchte bald wieder spielen oder in die Kita Sonnenschein gehen! 🧸✨`,
        agreesToMoveIn: false
      };
    }
    if (/(essen|hunger|trinken|obst|apfel|snack)/i.test(q)) {
      return {
        reply: `Mhm, ich mag frische Äpfel und leckeres Essen! Danke, dass du so gut für mich sorgst! 🍎💛`,
        agreesToMoveIn: false
      };
    }
    if (/(schlaf|müde|bett|kuschel|lieb)/i.test(q)) {
      return {
        reply: `Ich hab dich ganz doll lieb! Kuscheln ist am allerschönsten! 🥰💖`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: pickRotating(id, [
        `Schau mal, ich bin so fröhlich hier bei dir! Wollen wir zusammen spielen? 🧸💛`,
        `Hui! Mir gefällt es bei dir im Traumhaus und in der Kita richtig gut! 😊🌟`,
        `Du bist die beste Familie der ganzen Traumstadt! 💖`
      ]),
      agreesToMoveIn: false
    };
  }

  const explicitMoveIn = /(zusammen\s*zieh|zusammen\s*wohn|einzieh|bei mir (wohn|leb)|mit mir (wohn|leb)|ziehst du (zu|mit)|mitbewohner|in mein haus|wg gründen|wg mit mir)/i.test(q);

  if (explicitMoveIn && newPerson && !isRoommateNow) {
    return {
      reply: `Oh ja, total gern! Ich packe sofort meine Sachen und ziehe bei dir ins Traumhaus ein! 🏡✨`,
      agreesToMoveIn: true
    };
  }

  const debt = economy?.debt ?? 0;
  const debtStoreName = economy?.debtStoreName || 'Stadt-Laden';
  const debtStage = economy?.debtStage ?? 0;
  const bankBalance = economy?.bankBalance ?? 0;
  const walletCoins = economy?.walletCoins ?? 0;
  const creditLimit = economy?.creditLimit ?? 300;
  const availableCredit = economy?.availableCredit ?? creditLimit;
  const totalFunds = bankBalance + walletCoins;
  const jailStatus = economy?.jailStatus || { inJail: false, remainingSec: 0 };
  const unreadMail = economy?.unreadMail ?? 0;
  const level = economy?.level ?? 1;
  const totalMeters = economy?.totalMeters ?? 0;

  // 1. Schulden / Kredit / Mahnung / Raten / Offener Betrag
  if (/(schuld|kredit|mahnung|abzahl|rückstand|offen.*betrag|aufschreib|rate\b|konto.*minus|bezahl.*später|noch.*offen)/i.test(q)) {
    if (debt > 0) {
      if (jailStatus.inJail) {
        return {
          reply: `Ja, du hast aktuell noch ${debt} 🪙 Schulden${debtStoreName ? ` (${debtStoreName})` : ''}, aber du sitzt gerade noch ${jailStatus.remainingSec} Sekunden deine Zeit ab – danach sind sie komplett getilgt! 🔒`,
          agreesToMoveIn: false
        };
      }
      if (totalFunds >= debt) {
        return {
          reply: `Ja, du hast noch ${debt} 🪙 Schulden (${debtStoreName}). Mit deinen ${walletCoins} 🪙 Bargeld und ${bankBalance} 🪙 auf der Bank kannst du sie in der 🏦 Traum-Bank${debtStage >= 2 ? ' oder bei der 🚓 Polizei' : ''} sofort komplett begleichen!`,
          agreesToMoveIn: false
        };
      }
      if (debtStage >= 2) {
        return {
          reply: `Ja, du hast noch ${debt} 🪙 offene Schulden (${debtStoreName}) – und Kommissarin Paula wartet schon bei der 🚓 Polizei! Mit einem Praktikum oder Minispielen kannst du schnell Münzen sammeln oder Schulden abarbeiten.`,
          agreesToMoveIn: false
        };
      }
      return {
        reply: `Ja, aktuell hast du noch ${debt} 🪙 Schulden (${debtStoreName}). Du hast ${walletCoins} 🪙 Bargeld und ${bankBalance} 🪙 auf der Bank – in der 🏦 Traum-Bank oder durch ein Praktikum kannst du sie nach und nach abbauen!`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Nein, du hast aktuell überhaupt keine Schulden (0 🪙)! Du hast ${walletCoins} 🪙 Bargeld und ${bankBalance} 🪙 auf deinem Bankkonto${scene === 'store' || scene === 'bank' ? ` (Kreditrahmen: bis zu ${availableCredit} 🪙)` : ''}. ✅`,
      agreesToMoveIn: false
    };
  }

  // 2. Gefängnis / Polizei / Strafe
  if (/(gefängnis|knast|zelle|haft|strafe|polizei|paula|verhaft|urteil)/i.test(q)) {
    if (jailStatus.inJail) {
      return {
        reply: `Im Moment bist du noch ${jailStatus.remainingSec} Sekunden in der Polizei-Zelle! Tipp: Lies das Buch in der Zelle, dann vergeht die Zeit schneller. 📖`,
        agreesToMoveIn: false
      };
    }
    if (debt > 0) {
      return {
        reply: debtStage >= 2
          ? `Da noch ${debt} 🪙 Schulden offen sind, liegt dein Fall schon bei Kommissarin Paula in der 🚓 Polizeiwache! Schau dort vorbei, um das zu klären.`
          : `Noch ist alles ruhig – aber du hast ${debt} 🪙 Schulden. Zahl sie rechtzeitig in der 🏦 Traum-Bank ab, dann bleibt alles friedlich! 🚓`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Bei der Polizei liegt nichts gegen dich vor – du hast 0 🪙 Schulden und keine Strafen! In der Polizeiwache kannst du sogar ein Praktikum machen. 🚓✨`,
      agreesToMoveIn: false
    };
  }

  // 3. Geld / Kontostand / Bargeld / Münzen / Bank / Verdienen
  if (/(wie\s*viel.*geld|mein.*geld|kontostand|konto\b|bargeld|portemonnaie|münz|bank\b|kreditlimit|kreditrahmen|pleite|geld\s*verdien|verdien.*geld|reicht.*geld|💵|💰|🪙)/i.test(q)) {
    if (/(verdien|bekomm.*geld|samm.*geld|pleite|mehr geld|woher.*geld|wie\s+(?:kann|soll|mach|bekomm).*(?:geld|münz))/i.test(q)) {
      return {
        reply: `Du hast gerade ${walletCoins} 🪙 Bargeld und ${bankBalance} 🪙 auf der Bank. Neues Geld verdienst du beim Hindernisrennen, im Traum-Café, beim Hundesitting, auf dem Flohmarkt oder beim Praktikum in den Läden! 🪙`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Aktuell hast du ${walletCoins} 🪙 Bargeld und ${bankBalance} 🪙 auf der 🏦 Traum-Bank (zusammen ${totalFunds} 🪙)${debt > 0 ? ` – dazu kommen noch ${debt} 🪙 offene Schulden` : ' und 0 🪙 Schulden'}. 🪙`,
      agreesToMoveIn: false
    };
  }

  // 4. Gesundheit / Arzt / Tierarzt / Medizin / Krankheit
  if (/(krank|erkält|bauch|fieber|schnupfen|gesund|arzt|ärztin|tierarzt|klinik|praxis|medizin|heilen|tee\b|pill|schmerz)/i.test(q)) {
    const sickPetsObj = homeState?.health?.sickPets || {};
    const sickPetIds = Object.keys(sickPetsObj).filter((k) => sickPetsObj[k]);
    const medCount = homeState?.inventory?.medicine || 0;
    const petMedCount = homeState?.inventory?.petMedicine || 0;

    if (roommateLife?.sick && isRoommateNow) {
      return {
        reply: `Hatschi… ich habe gerade „${roommateLife.sick.label}“. Etwas Medizin (${medCount}x vorrätig) oder ein Besuch in der Arzt-Praxis wäre super lieb! 🤒💊`,
        agreesToMoveIn: false
      };
    }
    if (homeState?.health?.playerSick) {
      return {
        reply: `Oh je, du bist gerade erkältet (${homeState.health.playerSick.label})! ${medCount > 0 ? `Du hast noch ${medCount}x Medizin/Tee im Schrank` : 'Hol dir im Supermarkt Tee oder besuche die Arzt-Praxis in Traumstadt'}, damit du schnell wieder fit wirst! 🍵🩺`,
        agreesToMoveIn: false
      };
    }
    if (sickPetIds.length > 0) {
      return {
        reply: `Eines deiner Haustiere kränkelt gerade! ${petMedCount > 0 ? `Du hast noch ${petMedCount}x Tier-Medizin dabei` : 'Besuche die 🩺 Tierarzt-Praxis oder hol Tier-Medizin im Supermarkt'}, damit es ihm schnell besser geht! 🐾`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Du und alle deine Tiere seid gerade kerngesund! Für den Notfall hast du ${medCount}x Medizin und ${petMedCount}x Tier-Medizin im Vorrat. 🩺✨`,
      agreesToMoveIn: false
    };
  }

  // 5. Praktikum / Aushelfen / Arbeit / Job
  if (/(praktikum|aushelfen|mitarbeit|mithelfen|arbeit|job\b|schicht|lohn|gehalt)/i.test(q)) {
    if (isRoommateNow) {
      if (roommateLife?.activity === 'working') {
        return {
          reply: `Ich arbeite gerade bei meiner Schicht (${newPerson?.jobPlace || 'in der Stadt'}) und bringe gleich verdiente Münzen für uns mit! 💼🪙`,
          agreesToMoveIn: false
        };
      }
      return {
        reply: `Als ${newPerson?.jobTitle || 'Unterstützung in der Stadt'} verdiene ich gern Münzen für unsere WG! Du kannst mich über die WG-Karte zur Arbeit schicken. 💼✨`,
        agreesToMoveIn: false
      };
    }
    if (scene === 'store' || scene === 'police_station' || scene === 'fire_station' || scene === 'vet_clinic' || scene === 'doctor_clinic' || scene === 'school' || scene === 'animal_shelter' || scene === 'kita') {
      return {
        reply: `Du kannst hier jederzeit ein Praktikum (2, 3 oder 5 Tage) starten! Damit verdienst du täglich Münzen${debt > 0 ? ` und baust automatisch deine ${debt} 🪙 Schulden ab` : ''}. Tippe einfach auf „Praktikum starten“! 💼`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Arbeiten und Münzen verdienen kannst du im 🍦 Traum-Café, beim 🐾 Hundesitting, auf dem Flohmarkt oder durch ein Praktikum in den Stadt-Geschäften, der Klinik, Schule oder Wache! 💼🪙`,
      agreesToMoveIn: false
    };
  }

  // 6. Einkaufen / Wo gibt es ... / Was verkaufst du / Preise / Kasse / Korb
  if (/(was (gibt|verkauf|habt|kann man|bekomm|kostet)|angebot|sortiment|kostet|kosten|preis|wo\s+(kauf|find|gibt|bekomm|kann|krieg|mach|gibts|gibt's)|ich\s+(such|brauch|möcht|will)\b|einkauf|korb|kasse|bezahl|kaufen)/i.test(q)) {
    if (/(haare|frisur|färb|locken|zopf)/i.test(q)) {
      return {
        reply: `Neue Frisuren und Haarfarben findest du im 💇 Friseurladen „Glanz & Schnitt“ auf der Stadt-Straße – dort kannst du alles direkt am Spiegel ausprobieren!`,
        agreesToMoveIn: false
      };
    }
    if (/(kleid|outfit|hose|shirt|pulli|schuh|jacke|ticket|welt|mode|anzieh)/i.test(q)) {
      return {
        reply: `Neue Outfits, Schuhe und Lauf-Welt-Tickets gibt es in der 👗 Mode- & Style-Boutique auf der Stadt-Straße!`,
        agreesToMoveIn: false
      };
    }
    if (/(möbel|bett|sofa|tisch|küche|zimmer|garten|stall|bau)/i.test(q)) {
      return {
        reply: `Möbel, Gartendeko und ganze neue Zimmer (z. B. Tierzimmer, Schlafzimmer, WG-Zimmer oder Stall) bekommst du im 🛋️ Möbel- & Bau-Kaufhaus!`,
        agreesToMoveIn: false
      };
    }
    if (/(auto|wagen|cabrio|sportwagen|suv|camper|fahrrad|roller|scooter|skateboard|motorrad|quad|gefährt)/i.test(q)) {
      return {
        reply: `Skateboards, Scooter, Fahrräder, Motorräder und große Autos gibt es im 🚗 Fahrzeug- & Gefährte-Haus auf der Stadt-Straße!`,
        agreesToMoveIn: false
      };
    }
    if (/(pferd|pony|einhorn|reittier|haustier)/i.test(q)) {
      return {
        reply: `Haustiere und Reittiere wie Pony, Pferd oder Einhorn findest du in der 🐾 Tierhandlung & Reithof – dort kannst du dir deinen Liebling aussuchen!`,
        agreesToMoveIn: false
      };
    }
    if (/(essen|snack|obst|trink|getränk|tee|medizin|futter)/i.test(q) && scene === 'store' && shopId !== 'supermarket') {
      return {
        reply: `Frische Snacks, Koch-Zutaten, Getränke, Tierfutter und Medizin gibt es im 🛒 Stadt-Supermarkt gleich nebenan auf der Einkaufsstraße!`,
        agreesToMoveIn: false
      };
    }
    if (scene === 'store' && shopId && STORE_DESCRIPTIONS[shopId]) {
      return {
        reply: `Hier im ${shopName} bekommst du ${STORE_DESCRIPTIONS[shopId]}. Geh einfach zu den Regalen, leg deine Wunschsachen in den Korb und bezahle dann hier an der Kasse! 🛍️`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Auf der Einkaufsstraße von Traumstadt findest du den Supermarkt, Friseur, Mode-Boutique, Möbel-Kaufhaus, Tierhandlung und das Fahrzeug-Haus – einfach reinspazieren und in den Korb legen! 🛍️`,
      agreesToMoveIn: false
    };
  }

  // 7. Haustiere / Reittiere / Autos / Mitfahren
  if (/(tier|hund|katze|hase|papagei|fuchs|pferd|einhorn|pony|reiten|auto|fahrzeug|gefährt|fahren|sitzen|daneben|bello|mieze|gassi)/i.test(q)) {
    const activeTr = economy?.activeTransport;
    const petMode = economy?.petTransportMode || 'alongside';
    if (activeTr && petNames.length > 0) {
      return {
        reply: `Du hast ${petNames.length === 1 ? `${petMention}` : `${petNames.length} Tiere (${petNames.join(', ')})`} dabei! In der Transport-Leiste kannst du wählen, ob sie ${petMode === 'ride' ? 'wie jetzt mit dir zusammen sitzen 💺' : 'neben dir herlaufen 🏃'} sollen.`,
        agreesToMoveIn: false
      };
    }
    if (petMention) {
      return {
        reply: `Du hast gerade ${petNames.length === 1 ? `„${petMention}“` : `${petNames.length} Tiere`} dabei! Wenn du ein Reittier oder Auto nutzt, kannst du selbst entscheiden, ob sie daneben laufen oder mit dir zusammen sitzen. 🐾`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `In der 🐾 Tierhandlung warten süße Haustiere und Reittiere auf dich, und im 🚗 Fahrzeug-Haus gibt es große Autos zum Fahren auf der Straße!`,
      agreesToMoveIn: false
    };
  }

  // 8. Briefkasten / Post / Einladung / Event
  if (/(brief|post|einladung|fest\b|party|event|briefkasten|nachricht)/i.test(q)) {
    return {
      reply: unreadMail > 0
        ? `In deinem 📬 Briefkasten ${unreadMail === 1 ? 'liegt noch 1 ungelesener Brief' : `liegen noch ${unreadMail} ungelesene Briefe`}! Schau mal rein – da warten oft spannende Ausflüge und Münzen.`
        : `Dein 📬 Briefkasten ist gerade komplett gelesen! Du kannst jederzeit neue Freunde zu einer Schatzsuche, Party oder ins Café einladen.`,
      agreesToMoveIn: false
    };
  }

  // 9. Level / Rekord / Rennen / Highscore
  if (/(level|rekord|highscore|rennen|laufen|punkte|abenteuer|meter)/i.test(q)) {
    return {
      reply: `Du bist aktuell auf 🏆 Level ${level} und schon ${totalMeters} Meter in den Hindernisrennen gelaufen! Je höher dein Level, desto mehr coole Extras werden in den Läden freigeschaltet. 🏃✨`,
      agreesToMoveIn: false
    };
  }

  // 10. Freizeitpark / Baum-zu-Baum-Kletteranlage / Schwimmbad / Hüpfburgen / Freizeitvereine
  if (/(freizeit|kletter|hochseil|baum|seilrutsche|schwimm|becken|sprungbrett|sprungturm|freibad|hüpfburg|spielplatz|schaukel|rutsche|karussell|organisation|verein|ferein|jugendclub)/i.test(q)) {
    return {
      reply: `Ganz rechts in Traumstadt wartet der Freizeit-Bezirk: eine riesige 🌲 Baum-zu-Baum-Kletteranlage im Wald mit Hängebrücken & Seilrutsche, ein 🏊 Schwimmbecken mit 1m- & 3m-Sprungbrett, 🏰 Hüpfburgen & Spielplätze sowie 4 tolle 🎪 Freizeitvereine!`,
      agreesToMoveIn: false
    };
  }

  // 10b. Kinder / Adoption / Familie / Kita
  if (/(kind\b|kinder|baby|adopt|familie|kita\b|kiter|kinderkrippe|kindergarten|frau becker)/i.test(q)) {
    if (childrenList.length > 0) {
      const names = childrenList.map((c) => `${c.name} (${c.location === 'kita' ? 'in der Kita' : 'zuhause'})`).join(', ');
      return {
        reply: `Du hast bereits ${childrenList.length === 1 ? '1 wunderbares Kind' : `${childrenList.length} wunderbare Kinder`}: ${names}! In deinem Haus kannst du sie versorgen oder neue Kinder bekommen/adoptieren – und in der 🧸 Kita „Sonnenschein“ spielt Frau Becker mit ihnen.`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `In deinem 🏡 Haus kannst du über „👶 Kind / Adoption“ ein eigenes Kind bekommen oder ein Kind adoptieren! Danach kannst du deine Kinder zu Hause umsorgen und sie jederzeit in die 🧸 Kita „Sonnenschein“ auf der Stadt-Straße bringen.`,
      agreesToMoveIn: false
    };
  }

  // 11. WG / Haus / Einziehen / Zimmer
  if (/(zusammen\s*zieh|einzieh|wg\b|haus\b|zuhause|zu hause|zimmer|garten|stall)/i.test(q)) {
    if (isRoommateNow) {
      return {
        reply: hasOwnRoom
          ? `Unsere WG ist richtig schön – und mein eigenes WG-Zimmer liebe ich ganz besonders! 🏡💛`
          : `Ich wohne total gern mit dir zusammen in unserem Traumhaus! Vielleicht holen wir bald noch ein eigenes WG-Zimmer im Möbel-Kaufhaus. 🏡😊`,
        agreesToMoveIn: false
      };
    }
    if (newPerson) {
      return {
        reply: `Dein Traumhaus klingt richtig gemütlich! Wenn wir zusammenziehen sollen, frag mich einfach direkt „Wollen wir zusammenziehen?“! 🏡✨`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `In deinem 🏡 Haus & Garten kannst du Zimmer ausbauen, kochen, schlafen, Tiere pflegen und sogar mit einem Freund eine WG gründen!`,
      agreesToMoveIn: false
    };
  }

  // 11. Essen / Trinken / Schlafen / Müde
  if (/(hunger|essen|koch|kühlschrank|snack|waffel|kuchen|pizza|lecker|lieblingsessen|eis\b|durst|trink|wasser|saft|kakao|kaffee|schlaf|müde|bett|ausruh)/i.test(q)) {
    if (isRoommateNow) {
      if (/(durst|trink|wasser|saft|kakao|kaffee)/i.test(q)) {
        return {
          reply: (roommateLife?.thirst ?? 75) < 45
            ? `Ich habe tatsächlich ziemlichen Durst – ein Glas Saft oder Kakao wäre super! 🥤`
            : `Danke dir, bei mir ist gerade alles bestens (Durst: ${Math.round(roommateLife?.thirst ?? 75)}%). Wenn du Durst hast, schau gern an den Kühlschrank! 🥤`,
          agreesToMoveIn: false
        };
      }
      if (/(schlaf|müde|bett|ausruh)/i.test(q)) {
        return {
          reply: (roommateLife?.energy ?? 85) < 40
            ? `Ich bin ehrlich gesagt ziemlich müde (Energie ${Math.round(roommateLife?.energy ?? 50)}%) – ein Nickerchen wäre bald toll! 😴`
            : `Ich bin noch voller Energie (${Math.round(roommateLife?.energy ?? 85)}%)! Wenn du müde bist, kannst du dich jederzeit auf Sofa oder Bett ausruhen. 😊`,
          agreesToMoveIn: false
        };
      }
      return {
        reply: (roommateLife?.hunger ?? 75) < 45
          ? `Mein Bauch grummelt wirklich schon ein bisschen! Wollen wir zusammen etwas in der Küche kochen? 🍲😋`
          : `Gerade bin ich satt (${Math.round(roommateLife?.hunger ?? 75)}%), aber ${newPerson?.favoriteFood ? `für ${newPerson.favoriteFood} ` : ''}bin ich später immer zu haben! 😋`,
        agreesToMoveIn: false
      };
    }
    if (newPerson?.favoriteFood && /(essen|lieblingsessen|eis|waffel|kakao|magst)/i.test(q)) {
      return {
        reply: `Am allerliebsten mag ich ${newPerson.favoriteFood}! Und du – was isst oder trinkst du am liebsten? 😋`,
        agreesToMoveIn: false
      };
    }
    const pHunger = Math.round(homeState?.needs?.hunger ?? 80);
    const pThirst = Math.round(homeState?.needs?.thirst ?? 80);
    const pEnergy = Math.round(homeState?.needs?.energy ?? 85);
    return {
      reply: `Deine Werte gerade: Sättigung ${pHunger}%, Durst ${pThirst}%, Energie ${pEnergy}%. Im 🛒 Supermarkt oder in deiner Küche kannst du jederzeit etwas essen und trinken! 🍎🥤`,
      agreesToMoveIn: false
    };
  }

  // 12. Wer bist du / Wie heißt du / Hobby
  if (/(wer bist du|wie heißt du|wie heisst du|was machst du|was bist du|dein name|hobby|freizeit|erzähl.*über dich)/i.test(q)) {
    if (isRoommateNow) {
      return {
        reply: `Na ich bin's, ${name} – dein/e Mitbewohner/in und ${newPerson?.jobTitle || newPerson?.role || 'Freund/in'}! Mein liebstes Hobby ist: ${newPerson?.hobby || 'Musik und Traumstadt entdecken'}. 😊`,
        agreesToMoveIn: false
      };
    }
    if (newPerson) {
      return {
        reply: `Ich bin ${newPerson.name}, ${newPerson.role}! In meiner Freizeit liebe ich es, ${newPerson.hobby}. ${newPerson.icon}`,
        agreesToMoveIn: false
      };
    }
    if (scene === 'store') {
      return {
        reply: `Ich bin ${name}${target?.kind === 'cashier' ? ` und arbeite hier an der Kasse im ${shopName}` : ` (${target?.role || 'Stammgast hier im Laden'})`}! Wie kann ich dir heute helfen? 😊`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Ich bin ${name}${target?.role ? ` (${target.role})` : ''}! Schön, dass wir miteinander sprechen – frag mich gern alles über Traumstadt oder dein Konto. 😊`,
      agreesToMoveIn: false
    };
  }

  // 13. Wie geht es dir / Alles gut / Wie läuft's
  if (/(wie geht|wie gehts|alles gut|alles klar|wie läuft|gehts dir)/i.test(q)) {
    if (isRoommateNow && roommateLife?.sick) {
      return {
        reply: `Danke der Nachfrage – leider habe ich gerade „${roommateLife.sick.label}“, aber mit ein bisschen Ruhe wird es bestimmt bald besser! 🤒`,
        agreesToMoveIn: false
      };
    }
    if (scene === 'store') {
      return {
        reply: `Mir geht es super, danke der Nachfrage! Hier im ${shopName} ist heute angenehmer Betrieb. Wie geht es dir – suchst du etwas Bestimmtes? 😊`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Mir geht es richtig gut, danke dass du fragst! Wie geht es dir heute in der Traumstadt? 😊✨`,
      agreesToMoveIn: false
    };
  }

  // 14. Komplimente, Lob, Stimmungen & Höflichkeiten
  if (/(kompliment|hübsch|schön\b|wunderschön|süß|niedlich|nett\b|freundlich|sympathisch|mag dich|hab dich lieb|gefällst|du bist (?:so )?(?:toll|super|lieb|cool|klasse|prima|großartig|beste)|(?:tolles?|cooles?|schönes?|großartiges?|mega)\s+(?:outfit|kleid|frisur|haare|laden|geschäft|arbeit|musik|bild)|danke|vielen dank|lieb von dir|super|toll|klasse|großartig|mega|perfekt)/i.test(q)) {
    if (/(danke|vielen dank)/i.test(q) && !/(hübsch|schön|süß|toll|cool|lieb|super|kompliment|mag dich)/i.test(q)) {
      return {
        reply: `Sehr gern geschehen! Sag mir jederzeit Bescheid, wenn du noch etwas brauchst! 💛✨`,
        agreesToMoveIn: false
      };
    }
    if (isRoommateNow) {
      return {
        reply: pickRotating(`${id}_compliment`, [
          `Aww, danke für das liebe Kompliment! Mit dir zusammen zu wohnen ist einfach das Beste! 💛🏡`,
          `Wie süß von dir! Das macht mir richtig gute Laune für den ganzen Tag! 😊✨`
        ]),
        agreesToMoveIn: false
      };
    }
    if (scene === 'store') {
      return {
        reply: pickRotating(`${id}_compliment`, [
          `Aww, wie lieb von dir! Vielen Dank für das Kompliment – das freut mich hier im ${shopName} riesig! 🥰✨`,
          `Oh, dankeschön! So nette Worte machen meinen Tag hier an der Kasse gleich doppelt so schön! 😊💛`
        ]),
        agreesToMoveIn: false
      };
    }
    return {
      reply: pickRotating(`${id}_compliment`, [
        `Aww, vielen lieben Dank für das Kompliment! Das zaubert mir gerade ein riesiges Lächeln ins Gesicht! 😊💛`,
        `Wie lieb von dir, das zu sagen! Mit dir zu plaudern tut richtig gut! ✨`
      ]),
      agreesToMoveIn: false
    };
  }

  // 15. Uhrzeit / Wetter / Verabschiedung / Hilfe
  if (/(wie\s*spät|uhrzeit|welche\s*zeit|wieviel\s*uhr|wie\s*viel\s*uhr)/i.test(q)) {
    let timeStr = '';
    try {
      timeStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    } catch {
      timeStr = 'gerade genau die beste Zeit';
    }
    return {
      reply: `Es ist aktuell ${timeStr} Uhr – die perfekte Zeit für ein Abenteuer oder einen Stadtbummel in Traumstadt! 🕒✨`,
      agreesToMoveIn: false
    };
  }
  if (/(wetter|sonne|regen|warm|kalt|schnee)/i.test(q)) {
    return {
      reply: `In der Traumstadt strahlt heute herrlicher Sonnenschein – bestes Wetter zum Spazieren, Reiten oder Autofahren! ☀️😊`,
      agreesToMoveIn: false
    };
  }
  if (/(tschüss|tschüß|ciao|auf wiedersehen|bis bald|bis später)/i.test(q)) {
    return {
      reply: `Bis ganz bald! Pass gut auf dich und deine Tiere auf und hab viel Spaß in der Traumstadt! 👋💛`,
      agreesToMoveIn: false
    };
  }
  if (/(hilfe|was soll ich|was kann ich|tipp|wie funktioniert)/i.test(q)) {
    return {
      reply: debt > 0
        ? `Mein Tipp gerade: Du hast noch ${debt} 🪙 Schulden – schau in der 🏦 Traum-Bank vorbei oder verdiene mit einem Praktikum / im Café schnell neue Münzen!`
        : `Tipp: Verdiene Münzen im Rennen, Café oder beim Hundesitting, richte dein Traumhaus ein, hol dir Reittiere oder Fahrzeuge und triff neue Freunde auf der Promenade! 🌟`,
      agreesToMoveIn: false
    };
  }

  // 16. Gefühle & Stimmungen (Aussagen über sich selbst)
  if (/(langweilig|traurig|schlecht|doof|blöd|ärger|stress)/i.test(q)) {
    return {
      reply: `Oh, lass den Kopf nicht hängen! Wie wäre es mit einem Ausflug zu Freunden, einer Runde im Traum-Café oder einer Spritztour durch die Traumstadt? 💛🌈`,
      agreesToMoveIn: false
    };
  }
  if (/(gute laune|glücklich|fröhlich|freue mich|schöner tag|macht spaß|voll schön)/i.test(q)) {
    return {
      reply: `Das freut mich riesig zu hören! Deine gute Laune steckt richtig an – genieß den tollen Tag in Traumstadt! 🌟😊`,
      agreesToMoveIn: false
    };
  }

  // 17. Reines Hallo / Begrüßung ohne weitere Spezialfrage
  const strippedGreeting = q.replace(/[!?.,…\s\u{1F300}-\u{1FAFF}]+/gu, ' ').trim();
  if (/^(hallo|hi|hey|huhu|guten tag|guten morgen|guten abend|moin|servus|na|na du)(\s+(du|ihr|leute|mia|tom|lina|mila|jonas|paula|max|frieda|weber|kaya))?$/i.test(strippedGreeting)) {
    if (isRoommateNow) {
      return {
        reply: `Hey! Schön, dich zu sehen! Worüber wollen wir heute plaudern oder was sollen wir unternehmen? 🏡😊`,
        agreesToMoveIn: false
      };
    }
    if (scene === 'store') {
      return {
        reply: `Hallo und herzlich willkommen im ${shopName}! Schau dich gern um oder sag mir Bescheid, wenn du etwas suchst oder wissen möchtest! 😊`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Hallo! Schön, dass du da bist! Worüber möchtest du heute sprechen? 😊`,
      agreesToMoveIn: false
    };
  }

  // 18. Echte offene Frage (nur bei Fragezeichen oder echtem Frage-Anfang, NIEMALS bei normalen Aussagen!)
  const looksLikeQuestion = raw.includes('?') || /^(?:(?:hallo|hey|hi|sag mal|du)[,\s]+)?(?:wie|was|wo|wohin|woher|wann|warum|wieso|weshalb|wer|wen|wem|welch|kannst du|kann ich|darf ich|soll ich|muss ich|hast du|hab ich|habe ich|bist du|ist es|ist das|gibt es)\b/i.test(q);
  if (looksLikeQuestion) {
    const snippet = raw.replace(/\s+/g, ' ').slice(0, 44);
    if (scene === 'store') {
      return {
        reply: `Zu „${snippet}“: Hier im ${shopName} helfe ich dir gern bei Preisen, Artikeln, einem Praktikum, deinem Kontostand (${bankBalance} 🪙 Bank / ${walletCoins} 🪙 Bargeld) oder deinen Schulden (${debt} 🪙). 😊`,
        agreesToMoveIn: false
      };
    }
    return {
      reply: `Zu „${snippet}“: Ich erzähle dir gern alles über Traumstadt, dein Geld (${walletCoins + bankBalance} 🪙), Schulden (${debt} 🪙), Läden, Praktika oder Tiere – frag mich einfach direkt danach! 💬`,
      agreesToMoveIn: false
    };
  }

  // 19. Normale Aussage / Plauderei (kein Frage-Label, wenn der Spieler einfach etwas erzählt!)
  if (!isRoommateNow && !newPerson && !neighbor) {
    if (scene === 'store') {
      return {
        reply: pickRotating(`${id}_chat`, [
          `Wie schön, dass du mir das erzählst! Fühl dich hier im ${shopName} ganz wie zu Hause. 😊🛍️`,
          `Da hast du recht! Wenn du hier im ${shopName} noch etwas entdecken möchtest, bin ich direkt hier an der Kasse. ✨`
        ]),
        agreesToMoveIn: false
      };
    }
    return {
      reply: pickRotating(`${id}_chat`, [
        `Das klingt schön! Danke, dass du das mit mir teilst – hab heute eine richtig tolle Zeit in Traumstadt! 😊✨`,
        `Oh, das ist gut zu wissen! Ich plaudere immer wieder gern mit dir. 💛`
      ]),
      agreesToMoveIn: false
    };
  }

  if (isRoommateNow) {
    return {
      reply: pickRotating(id, [
        `Schön, dass wir kurz plaudern! ${newPerson?.hobby ? `Ich habe gerade über mein Hobby (${newPerson.hobby}) nachgedacht.` : 'Hier zu Hause ist es richtig gemütlich!'} 😊`,
        petMention
          ? `Hast du gesehen, wie fröhlich ${petMention} heute ist? Unser WG-Alltag macht mir richtig Spaß! 🐾🏡`
          : `Was wollen wir heute noch Schönes in der Traumstadt unternehmen? Ich bin für alles bereit! ✨`,
        newPerson?.favoriteFood
          ? `Wenn wir später Hunger bekommen, hätten wir vielleicht Lust auf ${newPerson.favoriteFood}! 😋`
          : `Danke, dass du fragst! Mir gefällt es hier zusammen richtig gut. 💛`
      ]),
      agreesToMoveIn: false
    };
  }

  if (newPerson) {
    return {
      reply: pickRotating(id, [
        newPerson.facts[0] || `Hallo! Schön, dich hier (${newPerson.spotLabel || 'in der Traumstadt'}) zu treffen! ${newPerson.icon}`,
        newPerson.facts[1] || `Mein Lieblingsessen ist übrigens ${newPerson.favoriteFood || 'etwas Leckeres aus dem Café'}! 😋`,
        newPerson.facts[2] || `Ich arbeite als ${newPerson.jobTitle || newPerson.role} und freue mich immer über netten Besuch! ✨`
      ]),
      agreesToMoveIn: false
    };
  }

  if (neighbor) {
    return {
      reply: pickRotating(id, neighbor.topics),
      agreesToMoveIn: false
    };
  }

  const sceneReplies = {
    bank: [
      `In der Traum-Bank hast du aktuell ${bankBalance} 🪙 auf dem Konto${debt > 0 ? ` und ${debt} 🪙 Schulden` : ' und keine Schulden'}. Wie kann ich helfen? 🏦`,
      `Deine Münzen sind bei uns sicher aufbewahrt – frag mich gern nach Kontostand, Kredit oder Rückzahlung! 😊`
    ],
    vet_clinic: [
      `Alle Tierchen sollen sich rundum wohlfühlen! Mit ein bisschen Fürsorge sind deine Lieblinge immer topfit. 🩺🐾`,
      `Schön, dass du dich so liebevoll um die Tiere kümmerst – genau so bleiben sie gesund und munter! 💛`
    ],
    doctor_clinic: [
      `Immer schön viel trinken, ausruhen und gut auf dich achten – dann bleibst du kerngesund! 🩺😊`,
      `Wenn mal der Hals kratzt oder der Bauch zwickt, helfen wir dir hier in der Praxis sofort wieder auf die Beine! 💊`
    ],
    school: [
      `In der Traum-Schule lernen wir jeden Tag spannende neue Dinge – Neugier ist die beste Superkraft! 📚✨`,
      `Schön, dass du vorbeischaust! Zusammen macht Lernen und Entdecken gleich doppelt Spaß. 🎓`
    ],
    animal_shelter: [
      `Unsere Schützlinge im Tierheim freuen sich riesig über jede Streicheleinheit und nette Worte! 🐾💛`,
      `Danke, dass du ein Herz für Tiere hast – jedes einzelne Tier hier liebt Besuch! 🐕🐈`
    ],
    kita: [
      `Hier in der 🧸 Kita „Sonnenschein“ spielen, basteln und lachen alle Kinder fröhlich zusammen! 🌟`,
      `Bring deine eigenen oder adoptierten Kinder gern jederzeit her – wir achten liebevoll auf alle Kleinen! 🧸🍎`
    ],
    police_station: [
      debt > 0
        ? `In deiner Akte stehen noch ${debt} 🪙 Schulden – sag mir gern, wenn wir das hier direkt klären sollen! 🚓`
        : `In der Traumstadt achten wir alle gut aufeinander – bei dir ist alles sauber und schuldenfrei! 🚓✨`
    ],
    fire_station: [
      `Die Feuerwehr-Ausrüstung glänzt und wir sind jederzeit einsatzbereit! Zum Glück ist heute alles ruhig. 🚒✨`,
      `Teamwork ist bei uns das Wichtigste – toll, dass du bei uns vorbeischaust! 💪`
    ],
    fleamarket: [
      `Auf dem Flohmarkt entdeckt man immer die schönsten Schätze und besondere Einzelstücke! 🛍️✨`,
      `Stöbere ruhig in Ruhe herum – vielleicht findest du ja ein echtes Lieblingsstück! 😊`
    ],
    petsitting: [
      `Die Nachbarshunde wedeln schon vor Freude, wenn du vorbeikommst – du machst das super! 🐕💛`,
      `Vielen Dank, dass du dich so zuverlässig um die Vierbeiner in der Nachbarschaft kümmerst! 🐾`
    ],
    icecream: [
      `Mhm, so eine Auszeit im Café mit Eis und Waffeln ist einfach das Schönste am Tag! 🍦☕`,
      `Du servierst hier mit so viel Herz – da schmeckt jede Kugel gleich doppelt so gut! 😋`
    ],
    store: [
      `Willkommen im ${shopName}! Frag mich gern nach Preisen, Produkten, deinen Schulden oder einem Praktikum! 🛍️`,
      `Wenn du etwas Bestimmtes suchst oder Fragen zu deinem Konto hast, sag mir einfach Bescheid! 😊`
    ],
    event: [
      `Was für ein wunderschönes Fest heute! Zusammen mit allen Freunden macht das einfach riesig Spaß! 🎉✨`,
      `Die Stimmung hier ist großartig – lass uns diesen tollen Ausflug richtig genießen! 🥳💛`
    ],
    leisure: [
      `Hier im Freizeit-Bezirk warten die große 🌲 Baum-zu-Baum-Kletteranlage mit Seilrutsche, das 🏊 Schwimmbecken, die 🏰 Hüpfburg und 4 🎪 Freizeitvereine!`,
      `Kletter von Baum zu Baum bis zur Gipfel-Glocke, spring vom 3m-Brett oder tritt einem der 4 Freizeitvereine bei! 🌲🎪`
    ],
    town: [
      `In der Traumstadt ist heute wieder herrliches Wetter für einen kleinen Spaziergang! ☀️🏙️`,
      `Schön, dich hier auf der Straße zu treffen! Wohin geht dein nächster Weg in der Stadt? 😊`
    ]
  };

  const candidates = sceneReplies[scene] || sceneReplies.town;
  return {
    reply: pickRotating(id, candidates),
    agreesToMoveIn: false
  };
}

function finalizePersonReply(rawReply, agreements, meta, text, prevHistory) {
  const { id, name, newPerson, isRoommateNow } = meta;
  let reply = String(rawReply || '').trim();
  if (isRoommateNow) {
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const introRe = new RegExp(`^(?:(?:hallo|hey|hi|huhu|oh)[\\s,!.]*)*(?:ich\\s+bin|mein\\s+name\\s+ist)\\s+${escapedName}\\b[^.!?]*[.!?]?\\s*`, 'i');
    const cleaned = reply.replace(introRe, '').trim();
    if (cleaned) reply = cleaned;
  }
  const updatedHistory = [
    ...prevHistory,
    { role: 'user', text },
    { role: 'model', text: reply }
  ].slice(-10);
  npcChatHistories.set(id, updatedHistory);

  const progress = SocialManager.recordTalk(id);

  const explicitMoveIn = /(zusammen\s*zieh|zusammen\s*wohn|einzieh|bei mir (wohn|leb)|mit mir (wohn|leb)|ziehst du (zu|mit)|mitbewohner|in mein haus|wg gründen|wg mit mir)/i.test(text);
  let movedInResult = null;
  if (newPerson && !isRoommateNow && (agreements || explicitMoveIn)) {
    movedInResult = SocialManager.moveInWith(id);
    if (movedInResult?.ok && movedInResult.bonusCoins > 0) {
      reply += ` (+${movedInResult.bonusCoins} 🪙 auf dein 🏦 Bankkonto!)`;
    }
  } else if (progress && progress.prevStage < 3 && progress.stage === 3) {
    reply += ' 🎉 Wir sind jetzt echte neue Freunde! (+10 🪙 auf die 🏦 Bank)';
  } else if (progress && progress.prevStage === 0 && progress.coinsEarned > 0) {
    reply += ` (+${progress.coinsEarned} 🪙 auf die 🏦 Bank!)`;
  }

  return {
    ok: true,
    reply,
    bubble: reply.length > 52 ? `${reply.slice(0, 49)}…` : reply,
    progress,
    movedIn: Boolean(movedInResult?.ok),
    moveInData: movedInResult
  };
}

export async function askPersonAI(target, playerText = '', sceneContext = {}) {
  const text = (playerText || '').trim() || `Hallo ${target?.name || ''}!`;
  const id = target?.id || 'person';
  const name = target?.name || 'Nachbar';

  const newPerson = NEW_ACQUAINTANCES.find((p) => p.id === id) || null;
  const currentRoommate = SocialManager.getRoommate();
  const isRoommateNow = Boolean(currentRoommate && currentRoommate.id === id);
  const homeState = HomeManager.getState();
  const petNames = (homeState.owned?.pets || []).slice(0, 6);
  const roommateLife = isRoommateNow ? SocialManager.getRoommateLife() : null;
  const stats = ShopManager.getStats();
  const debtInfo = BankManager.getDebtInfo();
  const jailStatus = BankManager.getJailStatus();
  const economy = {
    walletCoins: ShopManager.getCoins(),
    bankBalance: BankManager.getBalance(),
    debt: debtInfo.debt || 0,
    debtStoreName: debtInfo.debtStoreName || '',
    debtStage: debtInfo.debtStage || 0,
    creditLimit: BankManager.getCreditLimit(),
    availableCredit: BankManager.getAvailableCredit(),
    jailStatus,
    unreadMail: MailboxManager.getUnreadCount ? MailboxManager.getUnreadCount() : 0,
    level: stats.level || 1,
    totalMeters: Math.floor(stats.totalMeters || 0),
    activeTransport: HomeManager.getActiveTransport(),
    petTransportMode: HomeManager.getPetTransportMode()
  };

  const children = FamilyManager.getChildren().map((c) => ({
    id: c.id,
    name: c.name,
    origin: c.origin,
    ageGroup: c.ageGroup,
    location: c.location
  }));

  const meta = {
    id,
    name,
    newPerson,
    isRoommateNow,
    hasOwnRoom: HomeManager.hasRoommateRoom(),
    roommateLife,
    petNames,
    children,
    homeState,
    economy
  };

  const rawHistory = npcChatHistories.get(id) || [];
  const filteredHistory = isRoommateNow
    ? rawHistory.filter((entry) => !/\b(ich bin|mein name ist|kennenlernen|wie heißt du)\b/i.test(entry.text || ''))
    : rawHistory;
  const prevHistory = [];
  for (const entry of filteredHistory) {
    if (!entry || (entry.role !== 'user' && entry.role !== 'model') || !String(entry.text || '').trim()) continue;
    if (prevHistory.length === 0 && entry.role === 'model') continue;
    const prev = prevHistory[prevHistory.length - 1];
    if (prev && prev.role === entry.role) {
      prev.text = `${prev.text}\n${String(entry.text).trim()}`;
    } else {
      prevHistory.push({ role: entry.role, text: String(entry.text).trim() });
    }
  }
  while (prevHistory.length > 0 && prevHistory[prevHistory.length - 1].role === 'user') {
    prevHistory.pop();
  }

  if (Date.now() < apiFallbackUntil) {
    const local = buildLocalPersonReply(target, text, sceneContext, meta);
    return finalizePersonReply(local.reply, local.agreesToMoveIn, meta, text, prevHistory);
  }

  const requestBody = JSON.stringify({
    target: {
      id,
      name,
      icon: target?.icon || newPerson?.icon || '💬',
      role: target?.role || newPerson?.role || 'Bewohner/in der Traumstadt',
      kind: target?.kind || (newPerson ? 'acquaintance' : 'neighbor'),
      hobby: newPerson?.hobby || '',
      favoriteFood: newPerson?.favoriteFood || '',
      spotLabel: newPerson?.spotLabel || '',
      facts: isRoommateNow ? (newPerson?.facts || []).slice(0, 2) : (newPerson?.facts || []),
      jobTitle: newPerson?.jobTitle || '',
      isNewPerson: Boolean(newPerson) && !isRoommateNow
    },
    message: text,
    history: prevHistory.slice(-8),
    context: {
      scene: sceneContext.scene || 'town',
      shopId: sceneContext.shopId || null,
      shopName: sceneContext.shopId ? (STORE_LABELS[sceneContext.shopId] || null) : null,
      isRoommate: isRoommateNow,
      hasOwnRoom: meta.hasOwnRoom,
      roommateLife,
      playerNeeds: {
        hunger: homeState.needs?.hunger,
        thirst: homeState.needs?.thirst,
        energy: homeState.needs?.energy
      },
      playerSick: homeState.health?.playerSick || null,
      pets: petNames,
      children,
      economy
    }
  });

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;
  try {
    const resp = await fetch('/api/npc-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestBody,
      signal: controller ? controller.signal : undefined
    });
    const contentType = resp.headers?.get?.('content-type') || '';
    const data = contentType.includes('application/json')
      ? await resp.json().catch(() => ({}))
      : {};

    if (!resp || !resp.ok || !data?.reply) {
      if (resp?.status === 404 || data?.code === 'MISSING_API_KEY' || data?.code === 'INVALID_API_KEY' || !contentType.includes('application/json')) {
        apiFallbackUntil = Date.now() + 120_000;
      } else if (data?.code === 'GEMINI_QUOTA_EXCEEDED' || resp?.status === 429) {
        apiFallbackUntil = Date.now() + 60_000;
      }
      const local = buildLocalPersonReply(target, text, sceneContext, meta);
      return finalizePersonReply(local.reply, local.agreesToMoveIn, meta, text, prevHistory);
    }

    return finalizePersonReply(data.reply, Boolean(data.agreesToMoveIn), meta, text, prevHistory);
  } catch {
    const local = buildLocalPersonReply(target, text, sceneContext, meta);
    return finalizePersonReply(local.reply, local.agreesToMoveIn, meta, text, prevHistory);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
