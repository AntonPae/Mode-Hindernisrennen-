import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';

const PRAKTIKUM_KEY = 'runner_praktikum_state';
const COOLDOWN_MS = 55000;

export const PRAKTIKUM_DATA = {
  supermarket: {
    placeLabel: '🛒 Supermarkt-Praktikum',
    rewardWallet: 4,
    rewardBank: 6,
    npcApprove: 'Super Idee! Wir suchen gerade eine Praktikantin/einen Praktikanten! Hilf mir kurz bei 3 Aufgaben:',
    steps: [
      { id: 'sort_fruit', label: '🍓 Obst-Kisten frisch einsortieren', doneText: 'Kisten glänzen ordentlich!' },
      { id: 'stock_shelf', label: '📦 Kühlregal sauber auffüllen', doneText: 'Alle Regale sind wieder voll!' },
      { id: 'help_register', label: '💳 Kunden an der Kasse einpacken helfen', doneText: 'Kundschaft ist begeistert!' }
    ]
  },
  salon: {
    placeLabel: '💇 Friseur-Praktikum',
    rewardWallet: 4,
    rewardBank: 6,
    npcApprove: 'Wie schön, dass du fragst! Im Friseur-Praktikum zeig ich dir 3 coole Handgriffe:',
    steps: [
      { id: 'fold_towels', label: '🧺 Weiche Friseur-Handtücher falten', doneText: 'Alles ordentlich gestapelt!' },
      { id: 'clean_brushes', label: '✂️ Kämme & Spiegel blitzblank putzen', doneText: 'Die Spiegel funkeln!' },
      { id: 'mix_colors', label: '🎨 Farbflaschen ordentlich sortieren', doneText: 'Alle Farben stehen bereit!' }
    ]
  },
  boutique: {
    placeLabel: '👗 Mode-Praktikum',
    rewardWallet: 4,
    rewardBank: 7,
    npcApprove: 'Oh ja, verstärk unser Mode-Team als Praktikum! Hier sind deine 3 Aufgaben:',
    steps: [
      { id: 'hang_dresses', label: '👗 Kleider auf Bügel hängen', doneText: 'Sieht aus wie im Katalog!' },
      { id: 'style_window', label: '✨ Schaufenster schick dekorieren', doneText: 'Das Schaufenster strahlt!' },
      { id: 'wrap_gifts', label: '🎁 Mode-Tüten für Kunden falten', doneText: 'Perfekt verpackt!' }
    ]
  },
  furniture: {
    placeLabel: '🛋️ Möbel- & Bau-Praktikum',
    rewardWallet: 5,
    rewardBank: 7,
    npcApprove: 'Praktikum bei uns? Klar! Pack kurz mit an bei diesen 3 Aufgaben:',
    steps: [
      { id: 'fluff_cushions', label: '🛋️ Sofa-Kissen gemütlich aufschütteln', doneText: 'Super kuschelig!' },
      { id: 'check_lamps', label: '💡 Deko-Lichter & Lampen testen', doneText: 'Alle Lichter leuchten!' },
      { id: 'sort_wood', label: '🪵 Baupläne & Farbmuster ordnen', doneText: 'Werkbank ist bereit!' }
    ]
  },
  petshop: {
    placeLabel: '🐾 Tierhandlungs-Praktikum',
    rewardWallet: 5,
    rewardBank: 6,
    npcApprove: 'Die Tiere freuen sich riesig über ein Praktikum von dir! Hilf kurz mit:',
    steps: [
      { id: 'fill_bowls', label: '🥣 Wassernäpfe frisch auffüllen', doneText: 'Alle Näpfe glänzen!' },
      { id: 'weigh_treats', label: '🦴 Leckerli-Tütchen abwiegen', doneText: 'Genau richtig portioniert!' },
      { id: 'brush_pets', label: '🐾 Gehege sauber fegen & streicheln', doneText: 'Die Tierchen schnurren!' }
    ]
  },
  vehicles: {
    placeLabel: '🚗 Fahrzeug-Praktikum',
    rewardWallet: 5,
    rewardBank: 8,
    npcApprove: 'In unserer Werkstatt ist immer Platz für ein Praktikum! Schau dir diese 3 Aufgaben an:',
    steps: [
      { id: 'check_tires', label: '🚲 Fahrrad- & Roller-Reifen prüfen', doneText: 'Alle Reifen haben Druck!' },
      { id: 'polish_car', label: '✨ Auto-Scheinwerfer blitzblank polieren', doneText: 'Glänzt wie neu!' },
      { id: 'sort_keys', label: '🔑 Werkstatt-Schlüssel aufhängen', doneText: 'Alles am richtigen Haken!' }
    ]
  },
  police: {
    placeLabel: '🚓 Polizei-Praktikum',
    rewardWallet: 5,
    rewardBank: 8,
    npcApprove: 'Verstärkung auf dem Revier ist willkommen! Mach diese 3 Polizei-Praktikumsaufgaben:',
    steps: [
      { id: 'lost_found', label: '🎒 Fundbüro-Kiste ordentlich sortieren', doneText: 'Alle Fundsachen katalogisiert!' },
      { id: 'traffic_check', label: '🚦 Zebrastreifen-Sicherheit prüfen', doneText: 'Schulweg in Traumstadt ist sicher!' },
      { id: 'radio_log', label: '📻 Funk-Meldungen ordentlich abheften', doneText: 'Revier ist top organisiert!' }
    ]
  },
  fire: {
    placeLabel: '🚒 Feuerwehr-Praktikum',
    rewardWallet: 5,
    rewardBank: 8,
    npcApprove: 'Stark, dass du ein Feuerwehr-Praktikum machen willst! Pack bei diesen 3 Aufgaben mit an:',
    steps: [
      { id: 'roll_hose', label: '🧯 Feuerwehr-Schlauch sauber aufrollen', doneText: 'Der Schlauch liegt perfekt!' },
      { id: 'check_gear', label: '⛑️ Helme & Blaulicht durchchecken', doneText: 'Ausrüstung einsatzbereit!' },
      { id: 'test_hydrant', label: '💧 Hydranten-Druck am Wagen testen', doneText: 'Voller Wasserdruck steht!' }
    ]
  }
};

function readState() {
  try {
    const raw = localStorage.getItem(PRAKTIKUM_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        cooldowns: parsed.cooldowns || {},
        totalCompleted: Number(parsed.totalCompleted || 0)
      };
    }
  } catch {
    // ignore
  }
  return { cooldowns: {}, totalCompleted: 0 };
}

function writeState(st) {
  try {
    localStorage.setItem(PRAKTIKUM_KEY, JSON.stringify(st));
  } catch {
    // ignore
  }
}

export const PraktikumManager = {
  getSpec(placeId) {
    return PRAKTIKUM_DATA[placeId] || null;
  },

  getCooldownRemainingSec(placeId) {
    const st = readState();
    const until = Number(st.cooldowns[placeId] || 0);
    const diff = until - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  },

  completePraktikum(placeId) {
    const spec = this.getSpec(placeId);
    if (!spec) return { ok: false };
    const st = readState();
    st.cooldowns[placeId] = Date.now() + COOLDOWN_MS;
    st.totalCompleted = (st.totalCompleted || 0) + 1;
    writeState(st);

    const walletGain = spec.rewardWallet || 4;
    const bankGain = spec.rewardBank || 6;
    ShopManager.addCoins(walletGain);
    BankManager.depositEarned(bankGain, spec.placeLabel);

    let debtReduced = 0;
    const debtInfo = BankManager.getDebtInfo();
    if (debtInfo.debt > 0 && debtInfo.compromiseActive?.type === 'praktikum') {
      const redRes = BankManager.applyDebtReduction(15, `🤝 Schulden-Praktikum (${spec.placeLabel})`);
      if (redRes.ok) debtReduced = redRes.reduced;
    }

    const prog = ShopManager.recordProgress(0, 2);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('runner:coins-updated'));
      window.dispatchEvent(new CustomEvent('runner:bank-updated'));
    }

    return {
      ok: true,
      walletGain,
      bankGain,
      debtReduced,
      remainingDebt: BankManager.getDebt(),
      levelUpBonus: prog.levelUpBonus || 0
    };
  }
};
