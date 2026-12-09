import { PlayerConfig } from '../editor/characterData.js';
import { renderCharacter } from '../editor/characterRenderer.js';
import { ShopManager } from '../editor/shopData.js';
import { HomeManager } from '../home/homeData.js';
import { getPetMeta, PetFollowerController } from '../home/petCompanion.js';
import { NEW_ACQUAINTANCES, askPersonAI, parsePetCommand } from '../social/socialData.js';
import { drawCanvasSpeechBubble } from '../social/canvasSpeech.js';
import { mountTalkPanel } from '../social/talkPanel.js';
import { FleamarketManager } from './fleamarketData.js';

const MARKET_VISITORS = [
  {
    id: 'frieda',
    name: 'Oma Frieda',
    icon: '🏡',
    role: 'Nachbarin am Flohmarkt',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_6', hairId: 'hair_flower', hairColor: '#cbd5e1' },
      clothes: { top: { style: 'princess_coat', color: '#a855f7', stickers: [] }, pants: { style: 'jeans', color: '#475569' }, shoes: { style: 'glitter_boots', color: '#be185d' } }
    }
  },
  {
    id: 'weber',
    name: 'Herr Weber',
    icon: '🐕',
    role: 'Nachbar am Flohmarkt',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_1', hairId: 'hair_1', hairColor: '#78350f' },
      clothes: { top: { style: 'jacket', color: '#0284c7', stickers: [] }, pants: { style: 'cargo', color: '#334155' }, shoes: { style: 'sneakers', color: '#f8fafc' } }
    }
  },
  {
    id: 'kaya',
    name: 'Frau Kaya',
    icon: '🐱',
    role: 'Nachbarin am Flohmarkt',
    config: {
      body: { height: 1.0, width: 1.0, faceId: 'face_8', hairId: 'hair_crown', hairColor: '#1e1b4b' },
      clothes: { top: { style: 'sparkle_top', color: '#10b981', stickers: [] }, pants: { style: 'star_jeans', color: '#1e3a8a' }, shoes: { style: 'wings', color: '#fef08a' } }
    }
  },
  ...NEW_ACQUAINTANCES.map((a) => ({
    id: a.id,
    name: a.name,
    icon: a.icon,
    role: `${a.role}`,
    isNewPerson: true,
    config: a.charConfig
  }))
];

export function setupFleamarketScreen(stateManager) {
  const screenEl = document.getElementById('fleamarket-screen');
  const canvas = document.getElementById('fleamarketCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const coinsValEl = document.getElementById('fleamarketCoinsVal');
  const soldValEl = document.getElementById('fleamarketSoldVal');
  const toastEl = document.getElementById('fleamarketToast');
  const statusEl = document.getElementById('fleamarketStatusText');

  const toggleOpenBtn = document.getElementById('fleamarketToggleOpenBtn');
  const refillBtn = document.getElementById('fleamarketRefillBtn');
  const buyerOfferCardEl = document.getElementById('fleamarketBuyerOffer');
  const tableSlotsEl = document.getElementById('fleamarketTableSlots');
  const invTabsEl = document.getElementById('fleamarketInvTabs');
  const invListEl = document.getElementById('fleamarketInvList');

  const backTownBtn = document.getElementById('fleamarketBackTownBtn');
  const toHomeBtn = document.getElementById('fleamarketToHomeBtn');

  let activeInvTab = 'quick'; // 'quick' | 'clothes' | 'house'
  let rafId = null;
  let animFrame = 0;
  let toastTimer = null;
  let nextBuyerTick = 120;

  let activeBuyer = null; // { visitor, x, targetX, state: 'walking'|'browsing'|'leaving', slotId, offerPrice, haggled, speech, speechTimer }
  const fxParticles = [];
  const petFollowers = new PetFollowerController();

  const player = {
    x: 430,
    y: 235,
    facing: 1,
    pose: 'idle',
    poseTimer: 0,
    speechText: '',
    speechTimer: 0
  };

  function showToast(msg, type = 'info') {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = `shop-toast shop-toast-${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3400);
  }

  function spawnFX(color, x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      fxParticles.push({
        color,
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1.3 - Math.random() * 1.9,
        life: 44
      });
    }
  }

  function updateHeaderStats() {
    const st = FleamarketManager.getState();
    if (coinsValEl) coinsValEl.textContent = ShopManager.getCoins();
    if (soldValEl) soldValEl.textContent = String(st.totalSoldCount || 0);
    if (toggleOpenBtn) {
      toggleOpenBtn.textContent = st.standOpen ? '🔴 Stand schließen' : '🟢 Flohmarktstand öffnen!';
      toggleOpenBtn.className = `btn btn-small ${st.standOpen ? 'btn-secondary' : 'btn-primary'}`;
    }
  }

  function getMarketTalkTargets() {
    const base = activeBuyer
      ? [{
          id: activeBuyer.visitor.id,
          name: activeBuyer.visitor.name,
          icon: activeBuyer.visitor.icon,
          role: activeBuyer.visitor.role,
          type: 'person',
          isNewPerson: Boolean(activeBuyer.visitor.isNewPerson)
        }]
      : [];
    const others = MARKET_VISITORS
      .filter((v) => !activeBuyer || v.id !== activeBuyer.visitor.id)
      .slice(0, 3)
      .map((v) => ({
        id: v.id,
        name: v.name,
        icon: v.icon,
        role: v.role,
        type: 'person',
        isNewPerson: Boolean(v.isNewPerson)
      }));
    const companions = HomeManager.getCompanionPets().map((id) => {
      const m = getPetMeta(id);
      return { id, type: 'pet', name: m.name, icon: m.icon };
    });
    return [...base, ...others, ...companions];
  }

  const talkPanel = mountTalkPanel({
    mountEl: document.getElementById('fleamarketTalkMount'),
    getTargets: getMarketTalkTargets,
    onTalkPerson: async (target, phrase) => {
      player.speechText = phrase;
      player.speechTimer = 135;
      if (activeBuyer && activeBuyer.visitor.id === target.id) {
        activeBuyer.speech = '💭 …';
        activeBuyer.speechTimer = 90;
      }
      const res = await askPersonAI(target, phrase, { scene: 'fleamarket' });
      if (!res.ok) {
        talkPanel.refresh(`⚠️ ${target.name} konnte nicht antworten (${res.error})`);
        return;
      }
      if (activeBuyer && activeBuyer.visitor.id === target.id) {
        activeBuyer.speech = res.bubble;
        activeBuyer.speechTimer = 180;
      }
      talkPanel.refresh(`${target.icon} ${target.name}: „${res.reply}“`);
    },
    onCommandPet: (target, payload) => {
      const meta = getPetMeta(target.id);
      const parsed = payload.commandId
        ? { command: payload.commandId, speech: `${payload.text} 🐾`, reply: `${target.name} hilft brav am Stand!` }
        : parsePetCommand(payload.text, meta);
      petFollowers.issueCommand(target.id, parsed.command, parsed.speech, { x: player.x, y: player.y });
      talkPanel.refresh(`🐾 ${parsed.reply}`);
    }
  });

  function spawnBuyer() {
    const st = FleamarketManager.getState();
    if (!st.standOpen || st.slots.length === 0 || activeBuyer) return;
    const slot = st.slots[Math.floor(Math.random() * st.slots.length)];
    const visitor = MARKET_VISITORS[Math.floor(Math.random() * MARKET_VISITORS.length)];
    // Fair offer around asking price (sometimes 1 coin lower if overpriced, or full price if fair!)
    const ratio = slot.askingPrice / Math.max(2, slot.basePrice);
    let offer = slot.askingPrice;
    if (ratio > 1.3 && Math.random() < 0.7) {
      offer = Math.max(2, slot.askingPrice - 2);
    } else if (ratio > 1.05 && Math.random() < 0.45) {
      offer = Math.max(2, slot.askingPrice - 1);
    }

    const fromLeft = Math.random() < 0.5;
    activeBuyer = {
      visitor,
      x: fromLeft ? 40 : 820,
      y: 350,
      targetX: 340 + Math.random() * 180,
      facing: fromLeft ? 1 : -1,
      state: 'walking',
      slotId: slot.slotId,
      itemName: slot.name,
      itemIcon: slot.icon,
      askingPrice: slot.askingPrice,
      offerPrice: offer,
      haggled: false,
      speech: `Ooh, ${slot.icon} ${slot.name}!`,
      speechTimer: 160
    };
    renderBuyerOffer();
    talkPanel.refresh();
  }

  function renderBuyerOffer() {
    if (!buyerOfferCardEl) return;
    const st = FleamarketManager.getState();
    if (!st.standOpen) {
      buyerOfferCardEl.innerHTML = `
        <div class="clinic-status-pill is-ok">
          🧺 Leg unten 1–6 Sachen auf deinen Tisch &amp; tippe oben auf „🟢 Flohmarktstand öffnen!“
        </div>
      `;
      return;
    }
    if (st.slots.length === 0) {
      buyerOfferCardEl.innerHTML = `
        <div class="clinic-status-pill is-sick">
          📦 Dein Tisch ist noch leer! Klick unten auf ein Produkt, um es auszulegen.
        </div>
      `;
      return;
    }
    if (!activeBuyer || activeBuyer.state === 'leaving') {
      buyerOfferCardEl.innerHTML = `
        <div class="clinic-status-pill is-ok">
          👀 Dein Stand ist offen! Gleich bleibt ein Spaziergänger stehen &amp; möchte kaufen…
        </div>
      `;
      return;
    }
    if (activeBuyer.state === 'walking') {
      buyerOfferCardEl.innerHTML = `
        <div class="clinic-status-pill is-ok">
          🚶 ${activeBuyer.visitor.icon} ${activeBuyer.visitor.name} kommt gerade an deinen Stand…
        </div>
      `;
      return;
    }

    const slot = st.slots.find((s) => s.slotId === activeBuyer.slotId);
    if (!slot) {
      activeBuyer.state = 'leaving';
      renderBuyerOffer();
      return;
    }

    buyerOfferCardEl.innerHTML = `
      <div class="store-shelf-item in-basket">
        <div class="store-shelf-item-head">
          <span class="store-shelf-item-icon">${activeBuyer.visitor.icon}</span>
          <div class="store-shelf-item-meta">
            <strong>${activeBuyer.visitor.name} möchte ${slot.icon} ${slot.name} kaufen!</strong>
            <p>Dein Preis: ${slot.askingPrice} 🪙 · Angebot: <strong>${activeBuyer.offerPrice} 🪙 Bargeld</strong></p>
          </div>
        </div>
        <div class="store-shelf-item-actions">
          <button type="button" id="fmSellBtn" class="btn btn-small btn-primary">🤝 Verkaufen (+${activeBuyer.offerPrice} 🪙)</button>
          <button type="button" id="fmHaggleBtn" class="btn btn-small btn-secondary" ${activeBuyer.haggled ? 'disabled' : ''}>💬 +1 🪙 verhandeln</button>
          <button type="button" id="fmDeclineBtn" class="btn btn-small btn-secondary">🙅 Behalten</button>
        </div>
      </div>
    `;

    buyerOfferCardEl.querySelector('#fmSellBtn')?.addEventListener('click', () => {
      const res = FleamarketManager.completeSale(slot.slotId, activeBuyer.offerPrice);
      if (res.ok) {
        spawnFX('#fbbf24', player.x, 260, 14);
        player.pose = 'pay';
        player.poseTimer = 26;
        player.speechText = `Danke ${activeBuyer.visitor.name}! Viel Freude damit!`;
        player.speechTimer = 140;
        activeBuyer.speech = 'Super Schnäppchen! Danke! 💛';
        activeBuyer.speechTimer = 130;
        activeBuyer.state = 'leaving';
        activeBuyer.targetX = 840;
        nextBuyerTick = 110;
        showToast(`🪙 Verkauft! ${res.sold.icon} ${res.sold.name} für +${res.price} 🪙 Bargeld!`, 'success');
        if (statusEl) statusEl.textContent = `🪙 Kling! +${res.price} 🪙 Bargeld in deiner Tasche!`;
        renderAll();
      }
    });

    buyerOfferCardEl.querySelector('#fmHaggleBtn')?.addEventListener('click', () => {
      activeBuyer.haggled = true;
      const success = Math.random() < 0.7;
      if (success) {
        activeBuyer.offerPrice += 1;
        activeBuyer.speech = `Okay, ${activeBuyer.offerPrice} 🪙 geht klar!`;
        activeBuyer.speechTimer = 140;
        showToast(`💬 Verhandlung geglückt! ${activeBuyer.visitor.name} zahlt ${activeBuyer.offerPrice} 🪙!`, 'success');
      } else {
        activeBuyer.speech = `Mehr als ${activeBuyer.offerPrice} 🪙 habe ich leider nicht.`;
        activeBuyer.speechTimer = 140;
        showToast(`💬 ${activeBuyer.visitor.name} bleibt bei ${activeBuyer.offerPrice} 🪙.`, 'info');
      }
      renderBuyerOffer();
    });

    buyerOfferCardEl.querySelector('#fmDeclineBtn')?.addEventListener('click', () => {
      activeBuyer.speech = 'Kein Problem, viel Erfolg noch!';
      activeBuyer.speechTimer = 120;
      activeBuyer.state = 'leaving';
      activeBuyer.targetX = 40;
      nextBuyerTick = 95;
      renderBuyerOffer();
    });
  }

  function renderTableSlots() {
    if (!tableSlotsEl) return;
    const st = FleamarketManager.getState();
    tableSlotsEl.innerHTML = '';

    if (st.slots.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'store-basket-empty';
      empty.textContent = 'Auf dem Tisch liegt noch nichts (Platz für bis zu 6 Artikel).';
      tableSlotsEl.appendChild(empty);
      return;
    }

    st.slots.forEach((slot) => {
      const row = document.createElement('div');
      row.className = 'fm-table-chip';
      row.innerHTML = `
        <span>${slot.icon} <strong>${slot.name}</strong></span>
        <div class="fm-chip-controls">
          <button type="button" class="fm-mini-btn" data-act="minus" title="Günstiger">−</button>
          <span class="fm-price-tag">${slot.askingPrice} 🪙</span>
          <button type="button" class="fm-mini-btn" data-act="plus" title="Teurer">+</button>
          <button type="button" class="fm-mini-btn fm-remove" data-act="remove" title="Vom Tisch nehmen">✕</button>
        </div>
      `;
      row.querySelector('[data-act="minus"]').addEventListener('click', () => {
        FleamarketManager.adjustSlotPrice(slot.slotId, -1);
        renderAll();
      });
      row.querySelector('[data-act="plus"]').addEventListener('click', () => {
        FleamarketManager.adjustSlotPrice(slot.slotId, 1);
        renderAll();
      });
      row.querySelector('[data-act="remove"]').addEventListener('click', () => {
        FleamarketManager.removeItemFromStand(slot.slotId);
        renderAll();
      });
      tableSlotsEl.appendChild(row);
    });
  }

  function renderInventoryList() {
    if (!invTabsEl || !invListEl) return;
    const catalog = FleamarketManager.getSellableCatalog();
    const tabs = [
      { id: 'quick', label: `✨ Funde & Snacks (${catalog.quick.length})` },
      { id: 'clothes', label: `👗 Kleidung (${catalog.clothes.length})` },
      { id: 'house', label: `🛋️ Möbel & Deko (${catalog.house.length})` }
    ];

    invTabsEl.innerHTML = '';
    tabs.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `home-tab-btn${activeInvTab === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        activeInvTab = t.id;
        renderInventoryList();
      });
      invTabsEl.appendChild(b);
    });

    const items = catalog[activeInvTab] || [];
    invListEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'store-shelf-item';
      empty.innerHTML = `
        <div class="store-shelf-item-head">
          <span class="store-shelf-item-icon">📦</span>
          <div class="store-shelf-item-meta">
            <strong>Hier ist gerade nichts übrig</strong>
            <p>${activeInvTab === 'quick' ? 'Tippe oben auf „🔍 Dachboden-Kiste“, um kleine Schätze zum Verkaufen zu finden!' : 'Kauf erst Sachen in den Läden, wenn du später welche weiterverkaufen möchtest.'}</p>
          </div>
        </div>
      `;
      invListEl.appendChild(empty);
      return;
    }

    const slotsCount = FleamarketManager.getState().slots.length;
    items.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'store-shelf-item clickable-card';
      card.innerHTML = `
        <div class="store-shelf-item-head">
          <span class="store-shelf-item-icon">${entry.icon}</span>
          <div class="store-shelf-item-meta">
            <strong>${entry.name}</strong>
            <p>${entry.desc}</p>
          </div>
        </div>
        <div class="store-shelf-item-actions">
          <button type="button" class="btn btn-small btn-primary" ${slotsCount >= 6 ? 'disabled' : ''}>
            ${slotsCount >= 6 ? 'Tisch voll (max. 6)' : `🧺 Auf Tisch legen (~${entry.basePrice} 🪙)`}
          </button>
        </div>
      `;
      const putItem = () => {
        const res = FleamarketManager.putItemOnStand(entry);
        if (res.ok) {
          spawnFX('#f59e0b', 430, 290, 6);
          showToast(`🧺 ${entry.icon} ${res.slot.name} für ${res.slot.askingPrice} 🪙 ausgelegt!`, 'success');
          renderAll();
        } else if (res.reason === 'table_full') {
          showToast('🧺 Auf deinen Flohmarkt-Tisch passen maximal 6 Sachen gleichzeitig!', 'warn');
        }
      };
      card.querySelector('button').addEventListener('click', putItem);
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        putItem();
      });
      invListEl.appendChild(card);
    });
  }

  function renderAll() {
    updateHeaderStats();
    renderBuyerOffer();
    renderTableSlots();
    renderInventoryList();
  }

  if (toggleOpenBtn) {
    toggleOpenBtn.addEventListener('click', () => {
      const st = FleamarketManager.getState();
      const nextOpen = !st.standOpen;
      if (nextOpen && st.slots.length === 0) {
        showToast('🧺 Leg erst mindestens 1 Produkt unten auf den Tisch, bevor du öffnest!', 'warn');
        return;
      }
      FleamarketManager.setStandOpen(nextOpen);
      if (nextOpen) {
        nextBuyerTick = 45;
        player.speechText = 'Flohmarkt geöffnet! Kommt vorbei! 📣';
        player.speechTimer = 140;
        showToast('🟢 Dein Flohmarktstand ist jetzt offen! Besucher schauen sich um!', 'success');
      } else {
        if (activeBuyer) {
          activeBuyer.state = 'leaving';
          activeBuyer.targetX = 40;
        }
        showToast('🔴 Flohmarktstand pausiert.', 'info');
      }
      renderAll();
    });
  }

  if (refillBtn) {
    refillBtn.addEventListener('click', () => {
      const res = FleamarketManager.refillAtticTreasures();
      if (res.ok) {
        showToast(`🔍 Gefunden: ${res.item.icon} ${res.item.name}! Gleich unten auf den Tisch legen!`, 'success');
        activeInvTab = 'quick';
        renderAll();
      } else {
        showToast('📦 Deine Dachboden-Kiste ist schon voll!', 'info');
      }
    });
  }

  if (backTownBtn) {
    backTownBtn.addEventListener('click', () => stateManager.setState('TOWN', { from: 'FLEAMARKET' }));
  }
  if (toHomeBtn) {
    toHomeBtn.addEventListener('click', () => stateManager.setState('HOME', { room: 'living_room' }));
  }

  function updateSimulation() {
    const st = FleamarketManager.getState();
    if (player.speechTimer > 0) player.speechTimer--;
    if (player.poseTimer > 0) {
      player.poseTimer--;
      if (player.poseTimer <= 0) player.pose = 'idle';
    }

    if (activeBuyer) {
      if (activeBuyer.speechTimer > 0) activeBuyer.speechTimer--;
      if (activeBuyer.state === 'walking') {
        const dx = activeBuyer.targetX - activeBuyer.x;
        if (Math.abs(dx) <= 4) {
          activeBuyer.x = activeBuyer.targetX;
          activeBuyer.state = 'browsing';
          activeBuyer.facing = 1;
          activeBuyer.speech = `Darf ich ${activeBuyer.itemIcon} für ${activeBuyer.offerPrice} 🪙?`;
          activeBuyer.speechTimer = 220;
          renderBuyerOffer();
        } else {
          activeBuyer.x += Math.sign(dx) * 2.4;
          activeBuyer.facing = Math.sign(dx);
        }
      } else if (activeBuyer.state === 'leaving') {
        const dx = activeBuyer.targetX - activeBuyer.x;
        if (Math.abs(dx) <= 6) {
          activeBuyer = null;
          renderBuyerOffer();
          talkPanel.refresh();
        } else {
          activeBuyer.x += Math.sign(dx) * 2.8;
          activeBuyer.facing = Math.sign(dx);
        }
      }
    } else if (st.standOpen && st.slots.length > 0) {
      nextBuyerTick--;
      if (nextBuyerTick <= 0) {
        spawnBuyer();
      }
    }
  }

  function drawScene() {
    if (!ctx || !canvas) return;
    animFrame++;
    updateSimulation();

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sunny Park / Promenade Sky & Background
    const sky = ctx.createLinearGradient(0, 0, 0, 225);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(0.7, '#bae6fd');
    sky.addColorStop(1, '#fef9c3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 225);

    ctx.fillStyle = '#86efac';
    ctx.fillRect(0, 195, w, 55);

    // Stone Promenade Ground
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 246, w, h - 246);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 246, w, 6);

    // Striped Flea Market Stand Canopy behind Player
    const standX = 430;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(standX - 185, 86, 12, 195);
    ctx.fillRect(standX + 173, 86, 12, 195);

    // Colorful striped awning
    const stripeW = 390 / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(standX - 195 + i * stripeW, 56, stripeW, 44, [6, 6, 12, 12]);
      ctx.fill();
    }

    // Banner Sign
    const st = FleamarketManager.getState();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(standX - 135, 22, 270, 30, [14]);
    ctx.fill();
    ctx.strokeStyle = st.standOpen ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '800 13px "Outfit", sans-serif';
    ctx.fillStyle = st.standOpen ? '#047857' : '#b45309';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.standOpen ? '🧺 FLOHMARKT · OFFEN!' : '🧺 MEIN FLOHMARKTSTAND', standX, 37);

    // Player standing behind table
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(0.88, 0.88);
    renderCharacter(ctx, 0, 0, PlayerConfig, {
      frame: animFrame,
      pose: player.pose,
      facing: player.facing
    });
    ctx.restore();

    // Wooden Display Table in front of player (y: 256..312)
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(standX - 196, 254, 392, 58, [12]);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(standX - 190, 250, 380, 26, [10]);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Displayed Items on Table (up to 6!)
    for (let i = 0; i < 6; i++) {
      const ix = standX - 150 + i * 60;
      const slot = st.slots[i];
      if (slot) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ix, 254, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = activeBuyer && activeBuyer.slotId === slot.slotId ? '#10b981' : '#f59e0b';
        ctx.lineWidth = activeBuyer && activeBuyer.slotId === slot.slotId ? 3 : 2;
        ctx.stroke();

        ctx.font = '21px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.icon, ix, 255);

        // Price tag on table front
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(ix - 20, 280, 40, 18, [7]);
        ctx.fill();
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`${slot.askingPrice}🪙`, ix, 289);
      } else {
        ctx.strokeStyle = 'rgba(146, 64, 14, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(ix, 256, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Companion Pets beside stand
    petFollowers.update(standX - 228, 290, 1, { minX: 40, maxX: w - 40, minY: 260, maxY: 420 });
    petFollowers.draw(ctx, animFrame, {
      scale: 0.9,
      showLeashes: false,
      anchorX: standX - 228,
      anchorY: 290,
      facing: 1
    });

    // Active Buyer walking/browsing in foreground!
    if (activeBuyer) {
      ctx.save();
      ctx.translate(activeBuyer.x, activeBuyer.y);
      ctx.scale(0.88, 0.88);
      renderCharacter(ctx, 0, 0, activeBuyer.visitor.config, {
        frame: animFrame,
        pose: activeBuyer.state === 'browsing' ? 'idle' : 'walk',
        facing: activeBuyer.facing
      });
      ctx.restore();

      if (activeBuyer.speechTimer > 0 && activeBuyer.speech) {
        drawCanvasSpeechBubble(ctx, activeBuyer.x, activeBuyer.y - 102, activeBuyer.speech, {
          accent: '#10b981',
          maxX: w - 10
        });
      }
    }

    if (player.speechTimer > 0 && player.speechText) {
      drawCanvasSpeechBubble(ctx, player.x, player.y - 104, player.speechText, {
        accent: '#ec4899',
        maxX: w - 10
      });
    }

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

  function enterFleamarket() {
    activeBuyer = null;
    nextBuyerTick = 60;
    petFollowers.reset(205, 290);
    if (toastEl) toastEl.classList.add('hidden');
    if (statusEl) statusEl.textContent = '🧺 Leg deine Sachen auf den Tisch & öffne deinen Flohmarktstand!';
    renderAll();
    talkPanel.refresh();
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
    if (stateManager.getState() === 'FLEAMARKET') updateHeaderStats();
  });

  stateManager.onStateChange((newState) => {
    if (newState === 'FLEAMARKET') {
      enterFleamarket();
      startLoop();
    } else {
      stopLoop();
    }
  });
}
