import { BankManager } from '../economy/bankData.js';
import { ShopManager } from '../editor/shopData.js';
import { MailboxManager } from '../mailbox/mailboxData.js';

const FAMILY_KEY = 'runner_family_children_v1';

export const ADOPTION_CANDIDATES = [
  {
    id: 'adopt_emil',
    defaultName: 'Emil',
    ageGroup: 'kita',
    ageLabel: 'Kita-Kind (4 Jahre)',
    icon: '🧒',
    hairId: 'hair_2',
    hairColor: '#92400e',
    faceId: 'face_2',
    shirtColor: '#38bdf8',
    pantsColor: '#1e3a8a',
    bio: 'Liebt Bauklötze, Kletterbäume und frische Erdbeeren!'
  },
  {
    id: 'adopt_lotta',
    defaultName: 'Lotta',
    ageGroup: 'toddler',
    ageLabel: 'Kleinkind (2 Jahre)',
    icon: '👧',
    hairId: 'hair_flower',
    hairColor: '#d97706',
    faceId: 'face_4',
    shirtColor: '#ec4899',
    pantsColor: '#7c3aed',
    bio: 'Lacht super viel, malt bunte Herzen und mag Tiere!'
  },
  {
    id: 'adopt_noah',
    defaultName: 'Noah',
    ageGroup: 'baby',
    ageLabel: 'Baby (1 Jahr)',
    icon: '👶',
    hairId: 'hair_1',
    hairColor: '#451a03',
    faceId: 'face_8',
    shirtColor: '#10b981',
    pantsColor: '#0284c7',
    bio: 'Kuschelt am liebsten mit Plüschbären und schläft friedlich!'
  }
];

export const CHILD_APPEARANCES = [
  { id: 'sunny', label: 'Sonnenschein ☀️', hairId: 'hair_flower', hairColor: '#d97706', faceId: 'face_4', shirtColor: '#f43f5e', pantsColor: '#1e3a8a' },
  { id: 'sky', label: 'Himmelsblau 💙', hairId: 'hair_2', hairColor: '#78350f', faceId: 'face_2', shirtColor: '#0ea5e9', pantsColor: '#334155' },
  { id: 'berry', label: 'Beeren-Style 🍓', hairId: 'hair_3', hairColor: '#451a03', faceId: 'face_8', shirtColor: '#a855f7', pantsColor: '#312e81' },
  { id: 'forest', label: 'Naturkind 🌿', hairId: 'hair_1', hairColor: '#b45309', faceId: 'face_1', shirtColor: '#10b981', pantsColor: '#475569' }
];

function getDefaultFamilyState() {
  return {
    children: [],
    kitaCareCount: 0,
    lastTick: Date.now()
  };
}

export function buildChildCharConfig(child) {
  const heightScale = child.ageGroup === 'baby' ? 0.8 : child.ageGroup === 'toddler' ? 0.88 : 0.96;
  return {
    body: {
      height: heightScale,
      width: 0.94,
      faceId: child.faceId || 'face_4',
      hairId: child.hairId || 'hair_1',
      hairColor: child.hairColor || '#78350f'
    },
    clothes: {
      top: {
        style: 'tshirt',
        color: child.shirtColor || '#ec4899',
        stickers: [{ type: child.origin === 'adopted' ? 'heart' : 'star', x: 0, y: 0.45, scale: 0.9 }]
      },
      pants: {
        style: 'shorts',
        color: child.pantsColor || '#1e3a8a'
      },
      shoes: {
        style: 'sneakers',
        color: '#ffffff'
      }
    }
  };
}

export const FamilyManager = {
  getState() {
    try {
      const raw = JSON.parse(localStorage.getItem(FAMILY_KEY));
      if (raw && typeof raw === 'object') {
        return {
          children: Array.isArray(raw.children) ? raw.children : [],
          kitaCareCount: Number(raw.kitaCareCount || 0),
          lastTick: Number(raw.lastTick || Date.now())
        };
      }
    } catch {
      // ignore storage errors
    }
    return getDefaultFamilyState();
  },

  saveState(state) {
    try {
      state.lastTick = Date.now();
      localStorage.setItem(FAMILY_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  },

  getChildren() {
    return this.getState().children;
  },

  getChildrenAtHome() {
    return this.getChildren().filter((c) => c.location !== 'kita');
  },

  getChildrenAtKita() {
    return this.getChildren().filter((c) => c.location === 'kita');
  },

  getChildById(childId) {
    return this.getChildren().find((c) => c.id === childId) || null;
  },

  addChild({
    name,
    origin = 'own', // 'own' | 'adopted'
    ageGroup = 'toddler', // 'baby' | 'toddler' | 'kita'
    appearanceId = 'sunny',
    customStyle = null
  }) {
    const state = this.getState();
    if (state.children.length >= 4) {
      return { ok: false, reason: 'max_children' };
    }
    const cleanName = String(name || '').trim() || (origin === 'adopted' ? 'Lotta' : 'Mio');
    const preset = CHILD_APPEARANCES.find((a) => a.id === appearanceId) || CHILD_APPEARANCES[0];
    const style = customStyle || preset;
    const id = `child_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const icon = ageGroup === 'baby' ? '👶' : origin === 'adopted' ? '🧒' : '👧';

    const child = {
      id,
      name: cleanName.slice(0, 18),
      origin: origin === 'adopted' ? 'adopted' : 'own',
      ageGroup: ['baby', 'toddler', 'kita'].includes(ageGroup) ? ageGroup : 'toddler',
      icon,
      hairId: style.hairId || 'hair_1',
      hairColor: style.hairColor || '#78350f',
      faceId: style.faceId || 'face_4',
      shirtColor: style.shirtColor || '#ec4899',
      pantsColor: style.pantsColor || '#1e3a8a',
      hunger: 88,
      thirst: 86,
      energy: 92,
      happy: 95,
      location: 'home', // 'home' | 'kita'
      activity: 'idle', // 'idle' | 'sleeping' | 'playing' | 'eating' | 'kita_play'
      createdAt: Date.now()
    };

    state.children.push(child);
    this.saveState(state);

    ShopManager.recordProgress(0, 2);
    BankManager.depositEarned(4, `${icon} Willkommensgeld für ${child.name}`);
    MailboxManager.deliverCustomMail({
      id: `mail_child_${id}`,
      category: 'friend',
      categoryLabel: origin === 'adopted' ? '💛 Adoptions-Urkunde' : '👶 Familien-Glück',
      senderId: 'family_office',
      senderName: 'Familienamt & Kita Traumstadt',
      senderIcon: '🧸',
      title: origin === 'adopted'
        ? `Willkommen zu Hause, ${child.name}! 💛`
        : `Herzlichen Glückwunsch zu ${child.name}! 👶`,
      body: origin === 'adopted'
        ? `Alles Liebe zur Adoption von ${child.name}! Dein Kind wohnt jetzt bei dir im Traumhaus und freut sich auf Spielen, Essen, Kuscheln und Besuche in der Kita Sonnenschein.`
        : `Willkommen auf der Welt, ${child.name}! Dein Kind wohnt jetzt mit dir im Traumhaus und kann später sogar in die Kita Sonnenschein gehen.`,
      isInvitation: false,
      rewardCoins: 3
    });

    window.dispatchEvent(new CustomEvent('runner:family-updated', { detail: { child } }));
    window.dispatchEvent(new CustomEvent('runner:mailbox-updated'));
    window.dispatchEvent(new CustomEvent('runner:coins-updated'));

    return { ok: true, child };
  },

  careForChild(childId, action) {
    const state = this.getState();
    const child = state.children.find((c) => c.id === childId);
    if (!child) return { ok: false, reason: 'not_found' };

    if (action === 'feed') {
      child.hunger = Math.min(100, (child.hunger ?? 70) + 36);
      child.happy = Math.min(100, (child.happy ?? 80) + 10);
      child.activity = 'eating';
    } else if (action === 'drink') {
      child.thirst = Math.min(100, (child.thirst ?? 70) + 38);
      child.happy = Math.min(100, (child.happy ?? 80) + 8);
      child.activity = 'idle';
    } else if (action === 'play') {
      child.happy = Math.min(100, (child.happy ?? 80) + 28);
      child.energy = Math.max(15, (child.energy ?? 85) - 6);
      child.activity = 'playing';
    } else if (action === 'sleep') {
      if (child.activity === 'sleeping') {
        child.activity = 'idle';
      } else {
        child.activity = 'sleeping';
        child.energy = Math.min(100, (child.energy ?? 70) + 35);
      }
    } else if (action === 'cuddle') {
      child.happy = Math.min(100, (child.happy ?? 80) + 24);
      child.energy = Math.min(100, (child.energy ?? 80) + 8);
      child.activity = 'idle';
    }

    this.saveState(state);
    ShopManager.recordProgress(0, 1);
    window.dispatchEvent(new CustomEvent('runner:family-updated', { detail: { child, action } }));
    return { ok: true, child, action };
  },

  setChildLocation(childId, location) {
    const state = this.getState();
    const child = state.children.find((c) => c.id === childId);
    if (!child) return { ok: false, reason: 'not_found' };
    child.location = location === 'kita' ? 'kita' : 'home';
    child.activity = child.location === 'kita' ? 'kita_play' : 'idle';
    if (child.location === 'kita') {
      child.happy = Math.min(100, (child.happy ?? 80) + 18);
      state.kitaCareCount = (state.kitaCareCount || 0) + 1;
    }
    this.saveState(state);
    window.dispatchEvent(new CustomEvent('runner:family-updated', { detail: { child, location: child.location } }));
    return { ok: true, child };
  },

  tickChildren() {
    const state = this.getState();
    if (state.children.length === 0) return state;

    state.children.forEach((child) => {
      if (child.location === 'kita') {
        child.happy = Math.min(100, (child.happy ?? 85) + 2);
        child.energy = Math.max(25, (child.energy ?? 85) - 1);
        child.hunger = Math.max(25, (child.hunger ?? 80) - 1);
      } else if (child.activity === 'sleeping') {
        child.energy = Math.min(100, (child.energy ?? 70) + 6);
        if (child.energy >= 98) child.activity = 'idle';
      } else {
        child.hunger = Math.max(12, (child.hunger ?? 80) - 2);
        child.thirst = Math.max(12, (child.thirst ?? 80) - 2);
        child.energy = Math.max(12, (child.energy ?? 88) - 1);
        child.happy = Math.max(18, (child.happy ?? 85) - 1);
        if (child.activity === 'eating' || child.activity === 'playing') {
          child.activity = 'idle';
        }
      }
    });

    this.saveState(state);
    return state;
  }
};
