import { GameConfig } from '../editor/characterData.js';
import { SHOP_CATALOG, ShopManager } from '../editor/shopData.js';
import { HighscoreManager } from '../game/highscoreData.js';
import { HomeManager } from '../home/homeData.js';
import { getTransportMeta } from '../town/transportRenderer.js';

export function setupBackgroundSelectScreen(stateManager) {
  const container = document.getElementById('bgCardsContainer');
  const backToEditorBtn = document.getElementById('backToEditorBtn');
  const bgCoinsVal = document.getElementById('bgCoinsVal');
  const bgHighscoreBestVal = document.getElementById('bgHighscoreBestVal');
  const bgRunnerNameInput = document.getElementById('bgRunnerNameInput');
  const bgHighscoreBtn = document.getElementById('bgHighscoreBtn');
  const bgMountBar = document.getElementById('bgMountBar');
  const bgToast = document.getElementById('bgToast');
  let toastTimer = null;

  function showToast(msg, type = 'info') {
    if (!bgToast) return;
    bgToast.textContent = msg;
    bgToast.className = `shop-toast shop-toast-${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      bgToast.classList.add('hidden');
    }, 2600);
  }

  function syncRunnerControls() {
    if (bgRunnerNameInput && document.activeElement !== bgRunnerNameInput) {
      bgRunnerNameInput.value = HighscoreManager.getRunnerName();
    }
    if (bgHighscoreBestVal) {
      bgHighscoreBestVal.textContent = HighscoreManager.getOverallBestScore();
    }
  }

  function renderMountBar() {
    if (!bgMountBar) return;
    const ownedMounts = HomeManager.getOwnedMounts();
    const ownedVehicles = HomeManager.getOwnedVehicles();
    const activeTransport = HomeManager.getRaceTransport();
    bgMountBar.innerHTML = '';

    const label = document.createElement('span');
    label.className = 'bg-mount-label';
    label.textContent = '🚀 Starten mit:';
    bgMountBar.appendChild(label);

    const footBtn = document.createElement('button');
    footBtn.type = 'button';
    footBtn.className = `bg-mount-chip${!activeTransport ? ' active' : ''}`;
    footBtn.textContent = '🏃 Zu Fuß';
    footBtn.addEventListener('click', () => {
      HomeManager.setRaceTransport(null, null);
      renderMountBar();
      renderBackgroundCards();
    });
    bgMountBar.appendChild(footBtn);

    if (ownedMounts.length === 0 && ownedVehicles.length === 0) {
      const petShopBtn = document.createElement('button');
      petShopBtn.type = 'button';
      petShopBtn.className = 'bg-mount-chip shop-link';
      petShopBtn.textContent = '🐾 Reittiere kaufen';
      petShopBtn.addEventListener('click', () => {
        stateManager.setState('STORE', { shopId: 'petshop', aisle: 'mounts' });
      });
      bgMountBar.appendChild(petShopBtn);

      const vehShopBtn = document.createElement('button');
      vehShopBtn.type = 'button';
      vehShopBtn.className = 'bg-mount-chip shop-link';
      vehShopBtn.textContent = '🚗 Gefährte kaufen';
      vehShopBtn.addEventListener('click', () => {
        stateManager.setState('STORE', { shopId: 'vehicles', aisle: 'rollers' });
      });
      bgMountBar.appendChild(vehShopBtn);
      return;
    }

    ownedMounts.forEach((mount) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = activeTransport?.kind === 'mount' && activeTransport?.id === mount.id;
      btn.className = `bg-mount-chip${isSelected ? ' active' : ''}`;
      btn.textContent = `${mount.icon} ${mount.name}`;
      btn.addEventListener('click', () => {
        HomeManager.setRaceTransport('mount', mount.id);
        renderMountBar();
        renderBackgroundCards();
        showToast(`${mount.icon} Du reitest auf „${mount.name}“ los! Wähle unten deine Welt.`, 'success');
      });
      bgMountBar.appendChild(btn);
    });

    ownedVehicles.forEach((vehicle) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = activeTransport?.kind === 'vehicle' && activeTransport?.id === vehicle.id;
      btn.className = `bg-mount-chip${isSelected ? ' active' : ''}`;
      btn.textContent = `${vehicle.icon} ${vehicle.name}`;
      btn.addEventListener('click', () => {
        HomeManager.setRaceTransport('vehicle', vehicle.id);
        renderMountBar();
        renderBackgroundCards();
        showToast(`${vehicle.icon} Du fährst mit „${vehicle.name}“ los! Wähle unten deine Welt.`, 'success');
      });
      bgMountBar.appendChild(btn);
    });

    const hasCompanions = HomeManager.getCompanionPets().length > 0 || HomeManager.getSittingCompanions().length > 0;
    if (activeTransport && hasCompanions) {
      const petMode = HomeManager.getPetTransportMode();
      const petRow = document.createElement('div');
      petRow.className = 'bg-mount-pet-row';

      const petLbl = document.createElement('span');
      petLbl.className = 'bg-mount-label';
      petLbl.textContent = '🐾 Begleittiere:';
      petRow.appendChild(petLbl);

      [
        { mode: 'alongside', label: '🏃 Tiere laufen daneben', toast: '🐾 Deine Tiere rennen neben deinem Gefährt/Reittier her!' },
        { mode: 'ride', label: '💺 Tiere sitzen mit', toast: '🐾 Deine Tiere sitzen beim Rennen direkt mit dir zusammen!' }
      ].forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `bg-mount-chip${petMode === opt.mode ? ' active' : ''}`;
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          HomeManager.setPetTransportMode(opt.mode);
          renderMountBar();
          showToast(opt.toast, 'success');
        });
        petRow.appendChild(b);
      });

      bgMountBar.appendChild(petRow);
    }
  }

  function renderBackgroundCards() {
    if (!container) return;
    const coins = ShopManager.getCoins();
    if (bgCoinsVal) bgCoinsVal.textContent = coins;
    syncRunnerControls();
    renderMountBar();

    const activeTransport = HomeManager.getRaceTransport();
    const activeMeta = getTransportMeta(activeTransport);
    const isVehicle = activeMeta?.kind === 'vehicle';
    const verb = isVehicle ? 'losfahren' : 'losreiten';
    const prep = isVehicle ? 'Mit' : 'Auf';
    const startLabel = activeMeta
      ? `${activeMeta.icon} ${prep} ${activeMeta.name.split(' ')[0]} ${verb}!`
      : '🏃 Losrennen!';

    container.innerHTML = '';

    // Surprise / Random Tour Card (always available!)
    const randomCard = document.createElement('div');
    randomCard.className = 'bg-card bg-card-surprise';
    randomCard.innerHTML = `
      <div class="bg-card-preview surprise-preview">🎲✨</div>
      <h3>🎲 Überraschungs-Tour</h3>
      <p>Startet in einer zufälligen freigeschalteten Welt und wechselt unterwegs!</p>
      <button type="button" class="btn btn-primary select-bg-btn">${activeMeta ? `${activeMeta.icon} Zufällig ${verb}` : 'Zufällig starten'}</button>
    `;
    randomCard.addEventListener('click', () => {
      const unlockedBgs = SHOP_CATALOG.background
        .filter((b) => ShopManager.isUnlocked('background', b.id))
        .map((b) => b.id);
      const chosen = unlockedBgs[Math.floor(Math.random() * unlockedBgs.length)] || 'meadow';
      GameConfig.background = chosen;
      stateManager.setState('GAME', { background: chosen, transport: HomeManager.getRaceTransport() });
    });
    container.appendChild(randomCard);

    // Individual Worlds
    SHOP_CATALOG.background.forEach((bg) => {
      const unlocked = ShopManager.isUnlocked('background', bg.id);

      const card = document.createElement('div');
      card.className = `bg-card${!unlocked ? ' locked' : ''}`;

      const tagHtml = !unlocked
        ? `<span class="bg-corner-badge new">👗 In der Boutique</span>`
        : bg.isNew
          ? `<span class="bg-corner-badge new">✨ NEU</span>`
          : '';

      const btnText = unlocked
        ? startLabel
        : '👗 Ticket in Mode-Boutique holen';
      const btnClass = unlocked ? 'btn-primary' : 'btn-secondary';

      card.innerHTML = `
        ${tagHtml}
        <div class="bg-card-preview ${bg.previewClass}"></div>
        <h3>${bg.icon || ''} ${bg.name}</h3>
        <p>${bg.description}</p>
        <button type="button" class="btn ${btnClass} select-bg-btn">${btnText}</button>
      `;

      card.addEventListener('click', () => {
        if (ShopManager.isUnlocked('background', bg.id)) {
          GameConfig.background = bg.id;
          stateManager.setState('GAME', { background: bg.id, transport: HomeManager.getRaceTransport() });
          return;
        }
        stateManager.setState('STORE', { shopId: 'boutique', aisle: 'background' });
      });

      container.appendChild(card);
    });
  }

  if (bgRunnerNameInput) {
    bgRunnerNameInput.addEventListener('change', () => {
      HighscoreManager.setRunnerName(bgRunnerNameInput.value);
      bgRunnerNameInput.value = HighscoreManager.getRunnerName();
    });
  }

  if (bgHighscoreBtn) {
    bgHighscoreBtn.addEventListener('click', () => {
      if (bgRunnerNameInput) {
        HighscoreManager.setRunnerName(bgRunnerNameInput.value);
      }
      window.dispatchEvent(new CustomEvent('runner:open-highscores', { detail: { tab: 'top' } }));
    });
  }

  if (backToEditorBtn) {
    backToEditorBtn.addEventListener('click', () => {
      stateManager.setState('EDITOR');
    });
  }

  window.addEventListener('runner:coins-updated', () => {
    if (stateManager.getState() === 'BACKGROUND_SELECT') {
      renderBackgroundCards();
    }
  });

  window.addEventListener('runner:transport-updated', () => {
    if (stateManager.getState() === 'BACKGROUND_SELECT') {
      renderBackgroundCards();
    }
  });

  window.addEventListener('runner:pet-transport-mode-updated', () => {
    if (stateManager.getState() === 'BACKGROUND_SELECT') {
      renderMountBar();
    }
  });

  window.addEventListener('runner:pets-updated', () => {
    if (stateManager.getState() === 'BACKGROUND_SELECT') {
      renderMountBar();
    }
  });

  window.addEventListener('runner:highscores-updated', () => {
    syncRunnerControls();
  });

  stateManager.onStateChange((newState) => {
    if (newState === 'BACKGROUND_SELECT') {
      renderBackgroundCards();
    }
  });

  renderBackgroundCards();
}
