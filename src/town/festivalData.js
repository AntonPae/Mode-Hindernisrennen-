import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';
import { HomeManager } from '../home/homeData.js';

const FESTIVAL_KEY = 'runner_festival_state';

export const TOWN_FESTIVALS = [
  {
    id: 'street_music',
    kind: 'town',
    icon: '🎶',
    title: 'Straßenmusik- & Lichterfest',
    subtitle: 'Bunte Wimpel, fröhliche Musik & ein gratis Fest-Geschenk auf der Promenade!',
    accent: '#db2777',
    boothX: 1825,
    boothY: 408,
    boothLabel: '🎶 Musik- & Feststand',
    giftCoins: 3,
    giftSnack: 1,
    giftText: '🎶 Du hast beim Straßenmusik-Fest mitgetanzt! +3 🪙 Bargeld & +1 🍓 Fest-Snack!'
  },
  {
    id: 'summer_fair',
    kind: 'town',
    icon: '🎪',
    title: 'Traumstadt-Sommerfest',
    subtitle: 'Ballons, Popcorn-Duft & Jahrmarkt-Stimmung entlang der ganzen Einkaufsstraße!',
    accent: '#f59e0b',
    boothX: 2140,
    boothY: 408,
    boothLabel: '🎪 Popcorn- & Ballonstand',
    giftCoins: 4,
    giftSnack: 1,
    giftText: '🎪 Juhu! Beim Sommerfest gab es gratis Popcorn (+1 🍓 Snack) & +4 🪙 Gewinn!'
  },
  {
    id: 'lantern_fest',
    kind: 'town',
    icon: '🏮',
    title: 'Buntes Nachbarschafts- & Laternenfest',
    subtitle: 'Oma Frieda, Herr Weber & alle Läden feiern gemeinsam mit Laternen & Kuchen!',
    accent: '#7c3aed',
    boothX: 1510,
    boothY: 408,
    boothLabel: '🏮 Laternen- & Kuchenstand',
    giftCoins: 3,
    giftSnack: 2,
    giftText: '🏮 Leckerer Kuchen & bunte Laternen! +3 🪙 & +2 🍓 Snacks fürs Haus!'
  }
];

export const SHOP_FESTIVALS = {
  supermarket: {
    id: 'shop_supermarket',
    kind: 'shop',
    shopId: 'supermarket',
    icon: '🥕',
    title: 'Supermarkt-Erntefest (20% Rabatt!)',
    subtitle: 'Heute gibt es 20% Fest-Rabatt auf alle Vorräte & ein gratis Probier-Päckchen!',
    accent: '#059669',
    discount: 0.2,
    giftCoins: 2,
    giftSnack: 2,
    giftText: '🥕 Supermarkt-Festgeschenk: +2 🍓 Snacks & +2 🪙 Fest-Coupon erhalten!'
  },
  salon: {
    id: 'shop_salon',
    kind: 'shop',
    shopId: 'salon',
    icon: '💇',
    title: 'Glanz & Glitzer Styling-Fest (20% Rabatt!)',
    subtitle: 'Heute 20% Fest-Rabatt auf Frisuren & Haar-Schmuck plus Konfetti-Styling!',
    accent: '#9333ea',
    discount: 0.2,
    giftCoins: 3,
    giftSnack: 0,
    giftText: '💇 Styling-Festgeschenk: +3 🪙 Schönheits-Bonus erhalten!'
  },
  boutique: {
    id: 'shop_boutique',
    kind: 'shop',
    shopId: 'boutique',
    icon: '👗',
    title: 'Boutique-Modenschau-Fest (20% Rabatt!)',
    subtitle: 'Heute 20% Fest-Rabatt auf Outfits & Schuhe mit rotem Teppich!',
    accent: '#db2777',
    discount: 0.2,
    giftCoins: 3,
    giftSnack: 0,
    giftText: '👗 Modenschau-Applaus! +3 🪙 Laufsteg-Bonus erhalten!'
  },
  furniture: {
    id: 'shop_furniture',
    kind: 'shop',
    shopId: 'furniture',
    icon: '🛋️',
    title: 'Möbel- & Bau-Jubiläum (20% Rabatt!)',
    subtitle: 'Heute 20% Fest-Rabatt auf Möbel, Zimmer & Garten-Sachen!',
    accent: '#d97706',
    discount: 0.2,
    giftCoins: 3,
    giftSnack: 0,
    giftText: '🛋️ Jubiläums-Geschenk: +3 🪙 Bau-Zuschuss erhalten!'
  },
  petshop: {
    id: 'shop_petshop',
    kind: 'shop',
    shopId: 'petshop',
    icon: '🐾',
    title: 'Großes Tierfreund-Fest (20% Rabatt!)',
    subtitle: 'Heute 20% Fest-Rabatt auf Haustiere, Reittiere & Futter plus Gratis-Leckerli!',
    accent: '#0284c7',
    discount: 0.2,
    giftCoins: 2,
    giftPetFood: 2,
    giftText: '🐾 Tierfest-Geschenk: +2 🦴 Leckerli-Futter & +2 🪙 erhalten!'
  },
  vehicles: {
    id: 'shop_vehicles',
    kind: 'shop',
    shopId: 'vehicles',
    icon: '🏁',
    title: 'Fahrzeug-Haus Motorsport-Fest (15% Rabatt!)',
    subtitle: 'Heute 15% Fest-Rabatt auf Boards, Räder, Motorräder & Autos!',
    accent: '#2563eb',
    discount: 0.15,
    giftCoins: 4,
    giftSnack: 0,
    giftText: '🏁 Motorsport-Tag! +4 🪙 Spar-Prämie fürs Traumfahrzeug!'
  }
};

const FESTIVAL_DURATION_MS = 210000; // ~3.5 Minuten pro Fest
const QUIET_COOLDOWN_MS = 75000; // ~1.25 Minuten normaler Alltag zwischen Festen

function loadState() {
  try {
    const raw = localStorage.getItem(FESTIVAL_KEY);
    if (!raw) {
      return { active: null, nextPossibleAt: 0, visitsCount: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      active: parsed.active || null,
      nextPossibleAt: parsed.nextPossibleAt || 0,
      visitsCount: parsed.visitsCount || 0
    };
  } catch {
    return { active: null, nextPossibleAt: 0, visitsCount: 0 };
  }
}

function saveState(st) {
  try {
    localStorage.setItem(FESTIVAL_KEY, JSON.stringify(st));
  } catch {
    // ignore storage errors
  }
}

function pickRandomFestival() {
  const shopList = Object.values(SHOP_FESTIVALS);
  const all = [...TOWN_FESTIVALS, ...shopList];
  return all[Math.floor(Math.random() * all.length)];
}

export const FestivalManager = {
  getState() {
    const st = loadState();
    const now = Date.now();
    if (st.active && st.active.endsAt && now >= st.active.endsAt) {
      st.active = null;
      st.nextPossibleAt = now + QUIET_COOLDOWN_MS;
      saveState(st);
    }
    return st;
  },

  tick(options = {}) {
    const { allowStart = true } = options;
    const st = this.getState();
    const now = Date.now();
    st.visitsCount = (st.visitsCount || 0) + 1;

    if (st.active) {
      saveState(st);
      return st.active;
    }

    if (allowStart && now >= (st.nextPossibleAt || 0)) {
      // Manchmal ein Fest: ~50% Chance, spätestens beim 2. Besuch wenn Cooldown vorbei ist
      const shouldStart = st.visitsCount === 2 || Math.random() < 0.52;
      if (shouldStart) {
        const picked = pickRandomFestival();
        st.active = {
          id: picked.id,
          kind: picked.kind,
          shopId: picked.shopId || null,
          startedAt: now,
          endsAt: now + FESTIVAL_DURATION_MS,
          claimedGift: false
        };
        saveState(st);
        window.dispatchEvent(new CustomEvent('runner:festival-updated', { detail: st.active }));
        return st.active;
      }
      // Kurze Pause bis zum nächsten möglichen Wurf, damit es sich echt "manchmal" anfühlt
      st.nextPossibleAt = now + 35000;
    }

    saveState(st);
    return null;
  },

  getActiveFestival() {
    const st = this.getState();
    if (!st.active) return null;
    if (st.active.kind === 'town') {
      const meta = TOWN_FESTIVALS.find((f) => f.id === st.active.id);
      return meta ? { ...meta, ...st.active } : null;
    }
    const meta = SHOP_FESTIVALS[st.active.shopId];
    return meta ? { ...meta, ...st.active } : null;
  },

  getTownFestival() {
    const act = this.getActiveFestival();
    return act && act.kind === 'town' ? act : null;
  },

  getShopFestival(shopId) {
    const act = this.getActiveFestival();
    return act && act.kind === 'shop' && act.shopId === shopId ? act : null;
  },

  isShopFestivalActive(shopId) {
    return Boolean(this.getShopFestival(shopId));
  },

  getShopPriceMultiplier(shopId) {
    const fest = this.getShopFestival(shopId);
    if (!fest || !fest.discount) return 1;
    return Math.max(0.5, 1 - fest.discount);
  },

  applyShopDiscount(shopId, price) {
    if (!price || price <= 0) return 0;
    const mult = this.getShopPriceMultiplier(shopId);
    if (mult >= 1) return price;
    return Math.max(1, Math.round(price * mult));
  },

  claimFestivalGift() {
    const st = this.getState();
    const act = this.getActiveFestival();
    if (!st.active || !act) return { ok: false, reason: 'no_festival' };
    if (st.active.claimedGift) return { ok: false, reason: 'already_claimed', festival: act };

    st.active.claimedGift = true;
    saveState(st);

    if (act.giftCoins) {
      ShopManager.addCoins(act.giftCoins);
      BankManager.recordTransaction?.('fest', act.giftCoins, `${act.icon} ${act.title}`);
    }
    if (act.giftSnack) {
      HomeManager.addSupply('fridgeSnacks', act.giftSnack);
    }
    if (act.giftPetFood) {
      HomeManager.addSupply('petFood', act.giftPetFood);
    }
    window.dispatchEvent(new CustomEvent('runner:coins-updated'));
    window.dispatchEvent(new CustomEvent('runner:festival-updated', { detail: st.active }));

    return { ok: true, festival: act };
  }
};
