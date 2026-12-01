import { PlayerConfig } from '../editor/characterData.js';
import { SHOP_CATALOG, ShopManager } from '../editor/shopData.js';
import { HOME_CATALOG, HomeManager } from '../home/homeData.js';
import { EarnMoneyManager } from '../economy/earnMoneyData.js';

const FLEAMARKET_KEY = 'runner_fleamarket_state';
const UNLOCKED_KEY = 'runner_unlocked';

export const ATTIC_CRAFT_CATALOG = [
  { id: 'attic_bouquet', name: 'Garten-Blumenstrauß', icon: '💐', basePrice: 6, desc: 'Frisch gepflückter Strauß aus deinem Garten!' },
  { id: 'attic_jam', name: 'Hausgemachte Erdbeer-Marmelade', icon: '🍓', basePrice: 7, desc: 'Süß & fruchtig – selbst eingekocht!' },
  { id: 'attic_bracelet', name: 'Buntes Freundschaftsband', icon: '📿', basePrice: 5, desc: 'Handgeknüpft mit bunten Perlen.' },
  { id: 'attic_comic', name: 'Altes Traumstadt-Comicbuch', icon: '📚', basePrice: 6, desc: 'Spannende Geschichten vom Dachboden.' },
  { id: 'attic_shell', name: 'Glitzernde Muschel-Kette', icon: '🐚', basePrice: 8, desc: 'Schönes Andenken vom Tropen-Strand.' },
  { id: 'attic_top', name: 'Bunter Holz-Kreisel', icon: '🪀', basePrice: 5, desc: 'Klassisches Spielzeug aus der Holzkiste.' },
  { id: 'attic_cookies', name: 'Selbstgebackene Stern-Kekse', icon: '🍪', basePrice: 6, desc: 'Knusprig & warm aus deinem Ofen!' },
  { id: 'attic_painting', name: 'Kleines Blumen-Gemälde', icon: '🖼️', basePrice: 9, desc: 'Mit viel Liebe selbst gemalt.' }
];

function getTodayStr() {
  return new Date().toDateString();
}

function getDefaultAtticItems() {
  const picks = ATTIC_CRAFT_CATALOG.slice(0, 4).map((item) => ({ ...item, qty: 1 }));
  return picks;
}

function loadState() {
  try {
    const raw = localStorage.getItem(FLEAMARKET_KEY);
    if (!raw) {
      const def = {
        standOpen: false,
        slots: [],
        atticItems: getDefaultAtticItems(),
        lastRefillDate: getTodayStr(),
        totalSoldCount: 0,
        totalEarnedCoins: 0
      };
      saveState(def);
      return def;
    }
    const parsed = JSON.parse(raw);
    const st = {
      standOpen: Boolean(parsed.standOpen),
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      atticItems: Array.isArray(parsed.atticItems) ? parsed.atticItems : getDefaultAtticItems(),
      lastRefillDate: parsed.lastRefillDate || '',
      totalSoldCount: parsed.totalSoldCount || 0,
      totalEarnedCoins: parsed.totalEarnedCoins || 0
    };
    const today = getTodayStr();
    if (st.lastRefillDate !== today) {
      st.lastRefillDate = today;
      // Add 2 fresh homemade/attic treasures if less than 4 in attic box
      const existingIds = new Set(st.atticItems.map((i) => i.id));
      const pool = ATTIC_CRAFT_CATALOG.filter((c) => !existingIds.has(c.id));
      while (st.atticItems.length < 4 && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        const picked = pool.splice(idx, 1)[0];
        st.atticItems.push({ ...picked, qty: 1 });
      }
      saveState(st);
    }
    return st;
  } catch {
    return {
      standOpen: false,
      slots: [],
      atticItems: getDefaultAtticItems(),
      lastRefillDate: getTodayStr(),
      totalSoldCount: 0,
      totalEarnedCoins: 0
    };
  }
}

function saveState(st) {
  try {
    localStorage.setItem(FLEAMARKET_KEY, JSON.stringify(st));
  } catch {
    // ignore storage errors
  }
}

export const FleamarketManager = {
  getState() {
    return loadState();
  },

  setStandOpen(isOpen) {
    const st = loadState();
    st.standOpen = Boolean(isOpen);
    saveState(st);
    window.dispatchEvent(new CustomEvent('runner:fleamarket-updated', { detail: st }));
    return st;
  },

  refillAtticTreasures() {
    const st = loadState();
    const existingIds = new Set([
      ...st.atticItems.map((i) => i.id),
      ...st.slots.filter((s) => s.sourceKind === 'attic').map((s) => s.itemId)
    ]);
    const pool = ATTIC_CRAFT_CATALOG.filter((c) => !existingIds.has(c.id));
    if (pool.length === 0) {
      return { ok: false, reason: 'full' };
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    st.atticItems.push({ ...pick, qty: 1 });
    saveState(st);
    return { ok: true, item: pick };
  },

  getSellableCatalog() {
    const st = loadState();
    const onStandKeys = new Set(st.slots.map((s) => `${s.sourceKind}:${s.category}:${s.itemId}`));

    // 1. Attic / Homemade items
    const attic = st.atticItems
      .filter((i) => i.qty > 0 && !onStandKeys.has(`attic:attic:${i.id}`))
      .map((i) => ({
        key: `attic:attic:${i.id}`,
        sourceKind: 'attic',
        category: 'attic',
        itemId: i.id,
        name: i.name,
        icon: i.icon,
        basePrice: i.basePrice,
        desc: i.desc
      }));

    // 2. Home Consumable Supplies (Snacks, Zutaten, Getränke, Tierfutter)
    const homeState = HomeManager.getState();
    const supplyDefs = [
      { key: 'fridgeSnacks', name: 'Kühlschrank-Snack', icon: '🍓', basePrice: 4, desc: 'Frischer Snack aus deinem Vorrat.' },
      { key: 'food', name: 'Koch-Zutaten-Box', icon: '🥘', basePrice: 6, desc: 'Leckere Koch-Zutaten zum Weiterverkaufen.' },
      { key: 'drinks', name: 'Erfrischungs-Getränk', icon: '🥤', basePrice: 4, desc: 'Kühle Limo / Saft.' },
      { key: 'petFood', name: 'Leckerli-Tüte', icon: '🦴', basePrice: 4, desc: 'Beliebt bei allen Hundebesitzern!' }
    ];
    const supplies = [];
    supplyDefs.forEach((sd) => {
      const count = homeState.inventory?.[sd.key] || 0;
      const alreadyOnStand = st.slots.filter((s) => s.sourceKind === 'supply' && s.itemId === sd.key).length;
      if (count - alreadyOnStand > 0) {
        supplies.push({
          key: `supply:inventory:${sd.key}`,
          sourceKind: 'supply',
          category: 'inventory',
          itemId: sd.key,
          name: `${sd.name} (${count - alreadyOnStand}x da)`,
          cleanName: sd.name,
          icon: sd.icon,
          basePrice: sd.basePrice,
          desc: sd.desc
        });
      }
    });

    // 3. Owned Clothes / Hair / Shoes / Faces (paid items only, never starter defaults)
    const unlocked = ShopManager.getUnlocked();
    const styleCats = ['top', 'pants', 'shoes', 'hair', 'face'];
    const clothes = [];
    styleCats.forEach((cat) => {
      const ownedIds = unlocked[cat] || [];
      ownedIds.forEach((id) => {
        const item = SHOP_CATALOG[cat]?.find((x) => x.id === id);
        if (!item || item.price <= 0) return;
        if (onStandKeys.has(`shop:${cat}:${id}`)) return;
        const resale = Math.max(4, Math.round(item.price * 0.55));
        clothes.push({
          key: `shop:${cat}:${id}`,
          sourceKind: 'shop',
          category: cat,
          itemId: id,
          name: item.name,
          icon: item.icon || '👗',
          basePrice: resale,
          desc: `Gebraucht, top Zustand (Neupreis: ${item.price} 🪙)`
        });
      });
    });

    // 4. Owned Furniture / Decor / Garden / PetItems (paid items, non-essential)
    const homeCats = ['furniture', 'decor', 'garden', 'petItems'];
    const houseItems = [];
    homeCats.forEach((cat) => {
      const ownedIds = homeState.owned?.[cat] || [];
      ownedIds.forEach((id) => {
        if (id === 'flowerbed') return;
        const item = HOME_CATALOG[cat]?.find((x) => x.id === id);
        if (!item || item.price <= 0 || item.isConsumable) return;
        if (onStandKeys.has(`home:${cat}:${id}`)) return;
        const resale = Math.max(4, Math.round(item.price * 0.55));
        houseItems.push({
          key: `home:${cat}:${id}`,
          sourceKind: 'home',
          category: cat,
          itemId: id,
          name: item.name,
          icon: item.icon || '🛋️',
          basePrice: resale,
          desc: `Schönes Stück fürs Zuhause (Neupreis: ${item.price} 🪙)`
        });
      });
    });

    return {
      quick: [...attic, ...supplies],
      clothes,
      house: houseItems
    };
  },

  putItemOnStand(entry, customPrice = null) {
    const st = loadState();
    if (st.slots.length >= 6) {
      return { ok: false, reason: 'table_full' };
    }
    if (!entry) return { ok: false, reason: 'invalid' };
    if (entry.sourceKind !== 'supply' && st.slots.some((s) => s.sourceKind === entry.sourceKind && s.category === entry.category && s.itemId === entry.itemId)) {
      return { ok: false, reason: 'already_listed' };
    }
    const price = Math.max(2, Math.round(customPrice ?? entry.basePrice ?? 5));
    const slot = {
      slotId: `fm_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      sourceKind: entry.sourceKind,
      category: entry.category,
      itemId: entry.itemId,
      name: entry.cleanName || entry.name,
      icon: entry.icon,
      basePrice: entry.basePrice || price,
      askingPrice: price,
      desc: entry.desc || ''
    };
    st.slots.push(slot);
    saveState(st);
    window.dispatchEvent(new CustomEvent('runner:fleamarket-updated', { detail: st }));
    return { ok: true, slot, state: st };
  },

  removeItemFromStand(slotId) {
    const st = loadState();
    st.slots = st.slots.filter((s) => s.slotId !== slotId);
    saveState(st);
    window.dispatchEvent(new CustomEvent('runner:fleamarket-updated', { detail: st }));
    return st;
  },

  adjustSlotPrice(slotId, delta) {
    const st = loadState();
    const slot = st.slots.find((s) => s.slotId === slotId);
    if (!slot) return st;
    const maxP = Math.max(12, Math.round(slot.basePrice * 1.8));
    slot.askingPrice = Math.max(2, Math.min(maxP, slot.askingPrice + delta));
    saveState(st);
    window.dispatchEvent(new CustomEvent('runner:fleamarket-updated', { detail: st }));
    return st;
  },

  completeSale(slotId, finalPrice) {
    const st = loadState();
    const idx = st.slots.findIndex((s) => s.slotId === slotId);
    if (idx === -1) return { ok: false, reason: 'not_found' };
    const slot = st.slots[idx];
    const price = Math.max(1, Math.round(finalPrice || slot.askingPrice));

    // Remove item from real source inventory
    if (slot.sourceKind === 'attic') {
      const a = st.atticItems.find((i) => i.id === slot.itemId);
      if (a) a.qty = Math.max(0, a.qty - 1);
      st.atticItems = st.atticItems.filter((i) => i.qty > 0);
    } else if (slot.sourceKind === 'supply') {
      const hs = HomeManager.getState();
      if ((hs.inventory[slot.itemId] || 0) <= 0) {
        st.slots.splice(idx, 1);
        saveState(st);
        return { ok: false, reason: 'out_of_stock' };
      }
      hs.inventory[slot.itemId] -= 1;
      HomeManager.saveState(hs);
    } else if (slot.sourceKind === 'shop') {
      const unlocked = ShopManager.getUnlocked();
      if (Array.isArray(unlocked[slot.category])) {
        unlocked[slot.category] = unlocked[slot.category].filter((id) => id !== slot.itemId);
        try {
          localStorage.setItem(UNLOCKED_KEY, JSON.stringify(unlocked));
        } catch {
          // ignore
        }
      }
      // If currently wearing the sold item, switch safely back to default!
      if (slot.category === 'top' && PlayerConfig.clothes.top.style === slot.itemId) PlayerConfig.clothes.top.style = 'tshirt';
      if (slot.category === 'pants' && PlayerConfig.clothes.pants.style === slot.itemId) PlayerConfig.clothes.pants.style = 'shorts';
      if (slot.category === 'shoes' && PlayerConfig.clothes.shoes.style === slot.itemId) PlayerConfig.clothes.shoes.style = 'sneakers';
      if (slot.category === 'hair' && PlayerConfig.body.hairId === slot.itemId) PlayerConfig.body.hairId = 'hair_1';
      if (slot.category === 'face' && PlayerConfig.body.faceId === slot.itemId) PlayerConfig.body.faceId = 'face_1';
      ShopManager.savePlayerConfig(PlayerConfig);
    } else if (slot.sourceKind === 'home') {
      const hs = HomeManager.getState();
      if (Array.isArray(hs.owned[slot.category])) {
        hs.owned[slot.category] = hs.owned[slot.category].filter((id) => id !== slot.itemId);
        HomeManager.saveState(hs);
      }
    }

    st.slots.splice(idx, 1);
    st.totalSoldCount = (st.totalSoldCount || 0) + 1;
    st.totalEarnedCoins = (st.totalEarnedCoins || 0) + price;
    saveState(st);

    // Buyer pays cash ("Bargeld") right at your flea market table!
    ShopManager.addCoins(price);
    ShopManager.recordProgress(0, 1);
    EarnMoneyManager.recordEvent({ care: 1 });

    window.dispatchEvent(new CustomEvent('runner:coins-updated'));
    window.dispatchEvent(new CustomEvent('runner:fleamarket-updated', { detail: st }));
    return { ok: true, sold: slot, price, state: st };
  }
};
