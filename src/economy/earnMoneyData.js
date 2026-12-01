import { ShopManager } from '../editor/shopData.js';
import { BankManager } from './bankData.js';

const EARN_KEY = 'runner_earn_state';
const WHEEL_REGEN_MS = 300000; // 5 minutes for passive ticket regen
const QUIZ_REGEN_MS = 90000;   // 90 seconds per quiz energy
const TREASURE_COOLDOWN_MS = 90000; // 90 seconds cooldown

export const WHEEL_SEGMENTS = [
  { label: '+1 🪙', coins: 1, color: '#38bdf8', textColor: '#ffffff' },
  { label: '+3 🪙', coins: 3, color: '#34d399', textColor: '#581c87' },
  { label: '+2 🪙 + 🥘', coins: 2, supply: 'food', supplyLabel: '1x Koch-Zutaten', color: '#fbbf24', textColor: '#581c87' },
  { label: '+4 🪙', coins: 4, color: '#a855f7', textColor: '#ffffff' },
  { label: '+1 🪙', coins: 1, color: '#f472b6', textColor: '#ffffff' },
  { label: '+3 🪙', coins: 3, color: '#ec4899', textColor: '#ffffff' },
  { label: '+2 🪙 + 🦴', coins: 2, supply: 'petFood', supplyLabel: '1x Tierfutter', color: '#22d3ee', textColor: '#581c87' },
  { label: '8 🪙!', coins: 8, jackpot: true, color: '#fde047', textColor: '#701a75' }
];

export const MISSION_DEFS = [
  {
    id: 'run_meters',
    title: 'Lauf-Champion',
    icon: '🏃',
    baseTarget: 400,
    stepTarget: 250,
    baseReward: 5,
    stepReward: 2,
    describe: (target) => `Laufe insgesamt ${target} m im Rennen`
  },
  {
    id: 'solve_riddles',
    title: 'Rätsel-Fuchs',
    icon: '🧩',
    baseTarget: 4,
    stepTarget: 3,
    baseReward: 5,
    stepReward: 2,
    describe: (target) => `Löse ${target} Rätsel (im Lauf oder Blitz-Quiz)`
  },
  {
    id: 'collect_coins',
    title: 'Münzsammler',
    icon: '🪙',
    baseTarget: 45,
    stepTarget: 30,
    baseReward: 5,
    stepReward: 2,
    describe: (target) => `Sammle ${target} 🪙 auf der Laufstrecke`
  },
  {
    id: 'home_care',
    title: 'Haus- & Tierfreund',
    icon: '🏡',
    baseTarget: 6,
    stepTarget: 3,
    baseReward: 4,
    stepReward: 2,
    describe: (target) => `Erledige ${target} Pflege-Aktionen in Haus & Garten`
  },
  {
    id: 'serve_icecream',
    title: 'Café- & Eis-Profi',
    icon: '🍽️',
    baseTarget: 5,
    stepTarget: 3,
    baseReward: 6,
    stepReward: 2,
    describe: (target) => `Bediene ${target} Tische in Café & Eisdiele`
  },
  {
    id: 'pet_sitter',
    title: 'Nachbar-Tiersitter',
    icon: '🐕',
    baseTarget: 5,
    stepTarget: 3,
    baseReward: 6,
    stepReward: 2,
    describe: (target) => `Passe auf ${target} Hunde & Tiere bei den Nachbarn auf`
  }
];

function getDefaultEarnState() {
  const now = Date.now();
  const missions = {};
  MISSION_DEFS.forEach((m) => {
    missions[m.id] = { progress: 0, tier: 1 };
  });
  return {
    wheelTickets: 1,
    lastWheelRegen: now,
    quizEnergy: 2,
    lastQuizRegen: now,
    quizStreak: 0,
    treasureNextAt: 0,
    missions
  };
}

export const EarnMoneyManager = {
  getState() {
    const def = getDefaultEarnState();
    let state;
    try {
      const raw = localStorage.getItem(EARN_KEY);
      if (!raw) {
        state = def;
      } else {
        const parsed = JSON.parse(raw);
        state = {
          wheelTickets: typeof parsed.wheelTickets === 'number' ? parsed.wheelTickets : def.wheelTickets,
          lastWheelRegen: parsed.lastWheelRegen || Date.now(),
          quizEnergy: typeof parsed.quizEnergy === 'number' ? parsed.quizEnergy : def.quizEnergy,
          lastQuizRegen: parsed.lastQuizRegen || Date.now(),
          quizStreak: parsed.quizStreak || 0,
          treasureNextAt: parsed.treasureNextAt || 0,
          missions: { ...def.missions, ...(parsed.missions || {}) }
        };
      }
    } catch {
      state = def;
    }

    const now = Date.now();
    let dirty = false;

    // Passive wheel ticket regen up to 1 ticket
    if (state.wheelTickets < 1) {
      const elapsed = now - state.lastWheelRegen;
      if (elapsed >= WHEEL_REGEN_MS) {
        const gained = Math.floor(elapsed / WHEEL_REGEN_MS);
        state.wheelTickets = Math.min(1, state.wheelTickets + gained);
        state.lastWheelRegen = now;
        dirty = true;
      }
    } else {
      state.lastWheelRegen = now;
    }

    // Passive quiz energy regen up to 2
    if (state.quizEnergy < 2) {
      const elapsed = now - state.lastQuizRegen;
      if (elapsed >= QUIZ_REGEN_MS) {
        const gained = Math.floor(elapsed / QUIZ_REGEN_MS);
        state.quizEnergy = Math.min(2, state.quizEnergy + gained);
        state.lastQuizRegen = now;
        dirty = true;
      }
    } else {
      state.lastQuizRegen = now;
    }

    if (dirty) {
      this.saveState(state);
    }
    return state;
  },

  saveState(state) {
    try {
      localStorage.setItem(EARN_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  },

  recordEvent({ meters = 0, riddles = 0, coins = 0, care = 0, icecream = 0, petsit = 0, runFinished = false } = {}) {
    const state = this.getState();

    if (meters > 0 && state.missions.run_meters) {
      state.missions.run_meters.progress += meters;
    }
    if (riddles > 0 && state.missions.solve_riddles) {
      state.missions.solve_riddles.progress += riddles;
    }
    if (coins > 0 && state.missions.collect_coins) {
      state.missions.collect_coins.progress += coins;
    }
    if (care > 0 && state.missions.home_care) {
      state.missions.home_care.progress += care;
    }
    if (icecream > 0 && state.missions.serve_icecream) {
      state.missions.serve_icecream.progress += icecream;
    }
    if (petsit > 0 && state.missions.pet_sitter) {
      state.missions.pet_sitter.progress += petsit;
    }

    // Finishing a run refreshes quiz & treasure hunt and grants a wheel ticket if >= 120m
    if (runFinished) {
      state.quizEnergy = Math.max(state.quizEnergy || 0, 2);
      state.lastQuizRegen = Date.now();
      state.treasureNextAt = 0;
      if (meters >= 120) {
        state.wheelTickets = Math.min(3, state.wheelTickets + 1);
      }
    }

    this.saveState(state);
    return state;
  },

  getMissionsView() {
    const state = this.getState();
    return MISSION_DEFS.map((def) => {
      const entry = state.missions[def.id] || { progress: 0, tier: 1 };
      const target = def.baseTarget + (entry.tier - 1) * def.stepTarget;
      const reward = def.baseReward + (entry.tier - 1) * def.stepReward;
      const progress = Math.min(target, entry.progress);
      return {
        id: def.id,
        title: `${def.title} (Stufe ${entry.tier})`,
        icon: def.icon,
        desc: def.describe(target),
        progress,
        rawProgress: entry.progress,
        target,
        reward,
        tier: entry.tier,
        ready: entry.progress >= target
      };
    });
  },

  claimMission(missionId) {
    const state = this.getState();
    const def = MISSION_DEFS.find((m) => m.id === missionId);
    if (!def) return { ok: false };

    const entry = state.missions[missionId] || { progress: 0, tier: 1 };
    const target = def.baseTarget + (entry.tier - 1) * def.stepTarget;
    const reward = def.baseReward + (entry.tier - 1) * def.stepReward;

    if (entry.progress < target) {
      return { ok: false, reason: 'not_ready' };
    }

    entry.progress = Math.max(0, entry.progress - target);
    entry.tier += 1;
    state.missions[missionId] = entry;
    this.saveState(state);

    BankManager.depositEarned(reward, `📋 Mission: ${def.title}`);
    return { ok: true, reward, newTier: entry.tier };
  },

  getReadyBadgeCount() {
    const state = this.getState();
    const missionsReady = this.getMissionsView().filter((m) => m.ready).length;
    const wheelReady = state.wheelTickets > 0 ? 1 : 0;
    return missionsReady + wheelReady;
  },

  spinWheel() {
    const state = this.getState();
    if (state.wheelTickets <= 0) {
      return { ok: false, reason: 'no_tickets' };
    }
    state.wheelTickets -= 1;
    if (state.wheelTickets < 2) {
      state.lastWheelRegen = Date.now();
    }
    this.saveState(state);

    const index = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segment = WHEEL_SEGMENTS[index];
    BankManager.depositEarned(segment.coins, '🎡 Glücksrad-Gewinn');

    return { ok: true, index, segment, ticketsLeft: state.wheelTickets };
  },

  getTreasureCooldownLeftMs() {
    const state = this.getState();
    return Math.max(0, state.treasureNextAt - Date.now());
  },

  startTreasureCooldown() {
    const state = this.getState();
    state.treasureNextAt = Date.now() + TREASURE_COOLDOWN_MS;
    this.saveState(state);
  },

  awardTreasureCoins(amount) {
    if (amount > 0) {
      BankManager.depositEarned(amount, '🪙 Schatzjagd-Beute');
    }
    return BankManager.getBalance();
  },

  answerQuiz(isCorrect) {
    const state = this.getState();
    if (state.quizEnergy <= 0) {
      return { ok: false, reason: 'no_energy' };
    }

    state.quizEnergy -= 1;
    if (state.quizEnergy < 2) {
      state.lastQuizRegen = Date.now();
    }

    let coinsEarned = 0;
    let streakBonus = 0;

    if (isCorrect) {
      coinsEarned = 2;
      state.quizStreak = (state.quizStreak || 0) + 1;
      if (state.quizStreak % 3 === 0) {
        streakBonus = 1;
      }
      if (state.missions.solve_riddles) {
        state.missions.solve_riddles.progress += 1;
      }
      BankManager.depositEarned(coinsEarned + streakBonus, '🧠 Blitz-Quiz');
    } else {
      state.quizStreak = 0;
    }

    this.saveState(state);
    return {
      ok: true,
      isCorrect,
      coinsEarned,
      streakBonus,
      totalEarned: coinsEarned + streakBonus,
      energyLeft: state.quizEnergy,
      streak: state.quizStreak
    };
  }
};
