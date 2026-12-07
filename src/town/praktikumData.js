import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';

const PRAKTIKUM_KEY = 'runner_praktikum_state';
const COOLDOWN_MS = 45000;
const OVERNIGHT_BREAK_MS = 9000;

export const PRAKTIKUM_SHIFTS = [
  {
    id: 'short',
    days: 2,
    label: '📅 2 Tage',
    durationHint: '2 Tage · je 3 Aufgaben',
    stepSeconds: 7,
    taskWallet: 2,
    taskBank: 3,
    dayBonusBank: 4,
    finalBonusWallet: 4,
    finalBonusBank: 6,
    debtCutPerDay: 8,
    multiplier: 1.0,
    npcReply: 'Alles klar! Dann machst du bei uns ein 2-Tage-Praktikum — genau wie im Café!'
  },
  {
    id: 'standard',
    days: 3,
    label: '📆 3 Tage',
    durationHint: '3 Tage · je 3 Aufgaben',
    stepSeconds: 8,
    taskWallet: 2,
    taskBank: 4,
    dayBonusBank: 5,
    finalBonusWallet: 6,
    finalBonusBank: 9,
    debtCutPerDay: 8,
    multiplier: 1.5,
    npcReply: 'Abgemacht! Drei ganze Praktikumstage — da packst du jeden Tag richtig mit an!'
  },
  {
    id: 'pro',
    days: 5,
    label: '🌟 5 Tage',
    durationHint: '5 Tage · je 3 Aufgaben',
    stepSeconds: 9,
    taskWallet: 3,
    taskBank: 4,
    dayBonusBank: 6,
    finalBonusWallet: 10,
    finalBonusBank: 14,
    debtCutPerDay: 8,
    multiplier: 2.0,
    npcReply: 'Stark! Eine volle 5-Tage-Praktikumswoche — das gibt am Ende einen dicken Abschlussbonus!'
  }
];

export const PRAKTIKUM_DATA = {
  supermarket: {
    placeLabel: '🛒 Supermarkt-Praktikum',
    npcShort: 'Bäckerin',
    npcIcon: '🛒',
    rewardWallet: 4,
    rewardBank: 6,
    focusOptions: [
      '🍓 Obst & Frischetheke',
      '📦 Regale & Lager',
      '💳 Kasse & Kundschaft'
    ],
    npcAskLine: 'Schön, dass du ein Praktikum machen willst! Lass uns absprechen, was du machen möchtest und wie lange:',
    npcApprove: 'Super Absprache! Nimm dir ruhig Zeit für deine 3 abgesprochenen Aufgaben:',
    steps: [
      { id: 'sort_fruit', label: '🍓 Obst-Kisten frisch einsortieren', workingText: 'Sortiert knackiges Obst in die Kisten…', doneText: 'Kisten glänzen ordentlich!' },
      { id: 'stock_shelf', label: '📦 Kühlregal sauber auffüllen', workingText: 'Räumt Milch & Snacks ins Kühlregal…', doneText: 'Alle Regale sind wieder voll!' },
      { id: 'help_register', label: '💳 Kunden an der Kasse einpacken helfen', workingText: 'Packt Einkäufe freundlich in Taschen…', doneText: 'Kundschaft ist begeistert!' }
    ]
  },
  salon: {
    placeLabel: '💇 Friseur-Praktikum',
    npcShort: 'Stylistin',
    npcIcon: '💇',
    rewardWallet: 4,
    rewardBank: 6,
    focusOptions: [
      '🧺 Handtücher & Pflege',
      '✂️ Salon & Spiegel',
      '🎨 Farben & Styling'
    ],
    npcAskLine: 'Wie schön, dass du fragst! Wobei möchtest du im Salon helfen und welche Schicht passt dir?',
    npcApprove: 'Perfekt abgesprochen! Dann starten wir gemeinsam mit diesen 3 Salon-Aufgaben:',
    steps: [
      { id: 'fold_towels', label: '🧺 Weiche Friseur-Handtücher falten', workingText: 'Faltet flauschige Handtücher ordentlich…', doneText: 'Alles ordentlich gestapelt!' },
      { id: 'clean_brushes', label: '✂️ Kämme & Spiegel blitzblank putzen', workingText: 'Poliert Spiegel und Bürsten sauber…', doneText: 'Die Spiegel funkeln!' },
      { id: 'mix_colors', label: '🎨 Farbflaschen ordentlich sortieren', workingText: 'Sortiert bunte Haarfarben im Regal…', doneText: 'Alle Farben stehen bereit!' }
    ]
  },
  boutique: {
    placeLabel: '👗 Mode-Praktikum',
    npcShort: 'Designerin',
    npcIcon: '👗',
    rewardWallet: 4,
    rewardBank: 7,
    focusOptions: [
      '👗 Outfits & Kleiderständer',
      '✨ Schaufenster-Deko',
      '🎁 Geschenk-Service'
    ],
    npcAskLine: 'Oh ja, verstärk unser Mode-Team! Was willst du heute besonders übernehmen und wie lange?',
    npcApprove: 'Toll abgesprochen! Los geht es mit deinen 3 Mode-Aufgaben:',
    steps: [
      { id: 'hang_dresses', label: '👗 Kleider auf Bügel hängen', workingText: 'Hängt neue Outfits sorgfältig auf…', doneText: 'Sieht aus wie im Katalog!' },
      { id: 'style_window', label: '✨ Schaufenster schick dekorieren', workingText: 'Dekoriert das Schaufenster mit Glitzer…', doneText: 'Das Schaufenster strahlt!' },
      { id: 'wrap_gifts', label: '🎁 Mode-Tüten für Kunden falten', workingText: 'Bindet hübsche Schleifen um Mode-Tüten…', doneText: 'Perfekt verpackt!' }
    ]
  },
  furniture: {
    placeLabel: '🛋️ Möbel- & Bau-Praktikum',
    npcShort: 'Tischler',
    npcIcon: '🛋️',
    rewardWallet: 5,
    rewardBank: 7,
    focusOptions: [
      '🛋️ Wohn-Ausstellung',
      '💡 Lampen & Technik',
      '🪵 Bau-Werkbank'
    ],
    npcAskLine: 'Praktikum bei uns? Klar! Lass uns abmachen, wo du anpackst und wie lang die Schicht geht:',
    npcApprove: 'Guter Plan! Pack mit Ruhe bei diesen 3 Aufgaben mit an:',
    steps: [
      { id: 'fluff_cushions', label: '🛋️ Sofa-Kissen gemütlich aufschütteln', workingText: 'Schüttelt Kissen auf und richtet Sofas…', doneText: 'Super kuschelig!' },
      { id: 'check_lamps', label: '💡 Deko-Lichter & Lampen testen', workingText: 'Prüft Lampenschirme und Lichterketten…', doneText: 'Alle Lichter leuchten!' },
      { id: 'sort_wood', label: '🪵 Baupläne & Farbmuster ordnen', workingText: 'Sortiert Holz- und Farbmuster fein säuberlich…', doneText: 'Werkbank ist bereit!' }
    ]
  },
  petshop: {
    placeLabel: '🐾 Tierhandlungs-Praktikum',
    npcShort: 'Tierpflegerin',
    npcIcon: '🐾',
    rewardWallet: 5,
    rewardBank: 6,
    focusOptions: [
      '🥣 Wasser & Futter',
      '🦴 Leckerlis abwiegen',
      '🐾 Gehege & Fellpflege'
    ],
    npcAskLine: 'Die Tiere freuen sich riesig! Sprechen wir kurz ab, was du übernimmst und wie viel Zeit du hast:',
    npcApprove: 'Abgemacht! Die Tierchen warten schon auf deine 3 Aufgaben:',
    steps: [
      { id: 'fill_bowls', label: '🥣 Wassernäpfe frisch auffüllen', workingText: 'Spült Näpfe aus und füllt frisches Wasser…', doneText: 'Alle Näpfe glänzen!' },
      { id: 'weigh_treats', label: '🦴 Leckerli-Tütchen abwiegen', workingText: 'Wiegt gesunde Leckerlis exakt ab…', doneText: 'Genau richtig portioniert!' },
      { id: 'brush_pets', label: '🐾 Gehege sauber fegen & streicheln', workingText: 'Fegt Gehege sauber und kuschelt kurz…', doneText: 'Die Tierchen schnurren!' }
    ]
  },
  vehicles: {
    placeLabel: '🚗 Fahrzeug-Praktikum',
    npcShort: 'Mechaniker',
    npcIcon: '🚗',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🚲 Räder & Roller',
      '✨ Auto-Pflege',
      '🔑 Werkstatt-Ordnung'
    ],
    npcAskLine: 'In der Werkstatt ist immer was zu tun! Sprechen wir deine Aufgaben und Schichtlänge kurz ab:',
    npcApprove: 'Klasse Absprache! Schnapp dir das Werkzeug für diese 3 Aufgaben:',
    steps: [
      { id: 'check_tires', label: '🚲 Fahrrad- & Roller-Reifen prüfen', workingText: 'Prüft Reifendruck und pumpt ordentlich auf…', doneText: 'Alle Reifen haben Druck!' },
      { id: 'polish_car', label: '✨ Auto-Scheinwerfer blitzblank polieren', workingText: 'Poliert Lack und Scheinwerfer glänzend…', doneText: 'Glänzt wie neu!' },
      { id: 'sort_keys', label: '🔑 Werkstatt-Schlüssel aufhängen', workingText: 'Sortiert Schraubenschlüssel & Autoschlüssel…', doneText: 'Alles am richtigen Haken!' }
    ]
  },
  police: {
    placeLabel: '🚓 Polizei-Praktikum',
    npcShort: 'Kommissarin Paula',
    npcIcon: '👮‍♀️',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🎒 Fundbüro-Dienst',
      '🚦 Schulweg-Sicherheit',
      '📻 Funk & Zentrale'
    ],
    npcAskLine: 'Verstärkung auf dem Revier ist willkommen! Lass uns absprechen, was du heute übernimmst:',
    npcApprove: 'Verstanden, Partner! Bearbeite sorgfältig diese 3 Revier-Aufgaben:',
    steps: [
      { id: 'lost_found', label: '🎒 Fundbüro-Kiste ordentlich sortieren', workingText: 'Katalogisiert alle Fundsachen sauber…', doneText: 'Alle Fundsachen katalogisiert!' },
      { id: 'traffic_check', label: '🚦 Zebrastreifen-Sicherheit prüfen', workingText: 'Kontrolliert Ampeln und Zebrastreifen…', doneText: 'Schulweg in Traumstadt ist sicher!' },
      { id: 'radio_log', label: '📻 Funk-Meldungen ordentlich abheften', workingText: 'Trägt Funk-Protokolle ordentlich ein…', doneText: 'Revier ist top organisiert!' }
    ]
  },
  fire: {
    placeLabel: '🚒 Feuerwehr-Praktikum',
    npcShort: 'Brandmeister Max',
    npcIcon: '👨‍🚒',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🧯 Schlauch-Technik',
      '⛑️ Helme & Fahrzeug',
      '💧 Hydranten-Check'
    ],
    npcAskLine: 'Stark, dass du mit anpackst! Sprechen wir zusammen ab, welcher Bereich und welche Schicht dir passt:',
    npcApprove: 'Alles klar, Einsatz-Team! Arbeite diese 3 Feuerwehr-Aufgaben gründlich ab:',
    steps: [
      { id: 'roll_hose', label: '🧯 Feuerwehr-Schlauch sauber aufrollen', workingText: 'Rollt den langen Löschschlauch sauber auf…', doneText: 'Der Schlauch liegt perfekt!' },
      { id: 'check_gear', label: '⛑️ Helme & Blaulicht durchchecken', workingText: 'Prüft Schutzhelme, Jacken und Blaulicht…', doneText: 'Ausrüstung einsatzbereit!' },
      { id: 'test_hydrant', label: '💧 Hydranten-Druck am Wagen testen', workingText: 'Misst den Wasserdruck am Löschwagen…', doneText: 'Voller Wasserdruck steht!' }
    ]
  },
  school: {
    placeLabel: '🏫 Schul-Praktikum',
    npcShort: 'Frau Sommer',
    npcIcon: '👩‍🏫',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '📝 Tafel & Mathe-Hefte',
      '📚 Lese- & Bastel-Ecke',
      '🔔 Pausenhof & Spiele'
    ],
    npcAskLine: 'Wie schön! Lass uns kurz absprechen, wobei du mir in der Klasse helfen möchtest und wie lange:',
    npcApprove: 'Wunderbare Absprache! Die Klasse freut sich über deine 3 Schul-Aufgaben:',
    steps: [
      { id: 'clean_board', label: '📝 Tafel wischen & Kreide bereitlegen', workingText: 'Wischt die grüne Tafel sauber und ordnet Kreide…', doneText: 'Die Tafel strahlt für die nächste Stunde!' },
      { id: 'sort_books', label: '📚 Schulbücher & Hefte austeilen', workingText: 'Legt Hefte und Lesebücher auf die Tische…', doneText: 'Alle Kinder haben ihre Hefte!' },
      { id: 'prep_recess', label: '🔔 Pausenspiele & Glocke vorbereiten', workingText: 'Richtet Springseile & Pausenhof-Spiele her…', doneText: 'Die Pause wird richtig toll!' }
    ]
  },
  shelter: {
    placeLabel: '🐾 Tierheim-Praktikum',
    npcShort: 'Tierpfleger Leo',
    npcIcon: '🐾',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🥣 Füttern & Wasser',
      '🐕 Hunde ausführen & spielen',
      '🧹 Gehege & Kuscheldecken'
    ],
    npcAskLine: 'Unsere Tierheim-Tiere freuen sich so sehr! Wobei hilfst du heute und wie lang machen wir die Schicht?',
    npcApprove: 'Top abgemacht! Nimm dir Zeit für diese 3 liebevollen Tierheim-Aufgaben:',
    steps: [
      { id: 'shelter_feed', label: '🥣 Futternäpfe für Hunde & Katzen füllen', workingText: 'Füllt frisches Futter und Wasser in alle Näpfe…', doneText: 'Wuschel & Mimi schmatzen glücklich!' },
      { id: 'shelter_clean', label: '🧹 Kuscheldecken aufschütteln & fegen', workingText: 'Fegt die Gehege und schüttelt Decken auf…', doneText: 'Alles blitzsauber und gemütlich!' },
      { id: 'shelter_play', label: '🎾 Mit den Tierheim-Tieren spielen & Gassi üben', workingText: 'Spielt Ball mit den Hunden und streichelt Hoppel…', doneText: 'Alle Tierchen wedeln fröhlich!' }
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
        activeByPlace: parsed.activeByPlace && typeof parsed.activeByPlace === 'object' ? parsed.activeByPlace : {},
        totalCompleted: Number(parsed.totalCompleted || 0),
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    }
  } catch {
    // ignore
  }
  return { cooldowns: {}, activeByPlace: {}, totalCompleted: 0, history: [] };
}

function writeState(st) {
  try {
    localStorage.setItem(PRAKTIKUM_KEY, JSON.stringify(st));
  } catch {
    // ignore
  }
}

export function estimatePraktikumTotalCoins(spec, shift) {
  if (!spec || !shift) return 0;
  const stepsCount = spec.steps?.length || 3;
  const days = shift.days || 3;
  const perTask = (shift.taskWallet || 2) + (shift.taskBank || 3);
  const perDay = stepsCount * perTask + (shift.dayBonusBank || 4);
  return days * perDay + (shift.finalBonusWallet || 4) + (shift.finalBonusBank || 6);
}

export const PraktikumManager = {
  getSpec(placeId) {
    return PRAKTIKUM_DATA[placeId] || null;
  },

  getShifts() {
    return PRAKTIKUM_SHIFTS;
  },

  getCooldownRemainingSec(placeId) {
    const st = readState();
    const until = Number(st.cooldowns[placeId] || 0);
    const diff = until - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  },

  getActive(placeId) {
    const st = readState();
    const entry = st.activeByPlace?.[placeId];
    return entry && typeof entry === 'object' ? entry : null;
  },

  getBetweenDaysRemainingSec(placeId) {
    const active = this.getActive(placeId);
    if (!active || active.phase !== 'between_days') return 0;
    const diff = Number(active.nextDayAt || 0) - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  },

  startPraktikum(placeId, options = {}) {
    const spec = this.getSpec(placeId);
    if (!spec) return null;
    const shift = PRAKTIKUM_SHIFTS.find((s) => s.id === options.shiftId) || PRAKTIKUM_SHIFTS[1];
    const focusIdx = Math.max(0, Math.floor(options.focusIdx || 0));
    const focusLabel = options.focusLabel || (spec.focusOptions?.[focusIdx] || '');
    const customNote = String(options.customNote || '').trim().slice(0, 70);

    const active = {
      placeId,
      shiftId: shift.id,
      daysTotal: shift.days,
      currentDay: 1,
      focusIdx,
      focusLabel,
      customNote,
      phase: 'working',
      doneStepIds: [],
      nextDayAt: 0,
      totalWalletEarned: 0,
      totalBankEarned: 0,
      totalDebtReduced: 0,
      startedAt: Date.now()
    };
    const st = readState();
    st.activeByPlace[placeId] = active;
    writeState(st);
    return active;
  },

  cancelPraktikum(placeId) {
    const st = readState();
    if (st.activeByPlace && st.activeByPlace[placeId]) {
      delete st.activeByPlace[placeId];
      writeState(st);
    }
  },

  startNextDay(placeId) {
    const st = readState();
    const active = st.activeByPlace?.[placeId];
    if (!active || active.phase !== 'between_days') return { ok: false };
    const waitLeft = Number(active.nextDayAt || 0) - Date.now();
    if (waitLeft > 0) {
      return { ok: false, waitSec: Math.ceil(waitLeft / 1000) };
    }
    active.currentDay = Math.min(active.daysTotal, (active.currentDay || 1) + 1);
    active.phase = 'working';
    active.doneStepIds = [];
    active.nextDayAt = 0;
    st.activeByPlace[placeId] = active;
    writeState(st);
    return { ok: true, active };
  },

  advanceOvernightAll() {
    const st = readState();
    let changed = false;
    Object.values(st.activeByPlace || {}).forEach((active) => {
      if (active && active.phase === 'between_days' && Number(active.nextDayAt || 0) > Date.now()) {
        active.nextDayAt = Date.now();
        changed = true;
      }
    });
    if (changed) {
      writeState(st);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('runner:praktikum-updated'));
      }
    }
    return changed;
  },

  completeTaskStep(placeId, stepId) {
    const spec = this.getSpec(placeId);
    const st = readState();
    const active = st.activeByPlace?.[placeId];
    if (!spec || !active || active.phase !== 'working') return { ok: false };

    const shift = PRAKTIKUM_SHIFTS.find((s) => s.id === active.shiftId) || PRAKTIKUM_SHIFTS[1];
    const doneSet = new Set(Array.isArray(active.doneStepIds) ? active.doneStepIds : []);
    if (doneSet.has(stepId)) return { ok: false, reason: 'already_done' };

    doneSet.add(stepId);
    active.doneStepIds = Array.from(doneSet);

    let walletGain = shift.taskWallet || 2;
    let bankGain = shift.taskBank || 3;
    let debtReduced = 0;

    const allTasksTodayDone = doneSet.size >= spec.steps.length;
    const isFinalDay = allTasksTodayDone && active.currentDay >= active.daysTotal;

    if (allTasksTodayDone) {
      bankGain += shift.dayBonusBank || 4;
      if (isFinalDay) {
        walletGain += shift.finalBonusWallet || 4;
        bankGain += shift.finalBonusBank || 6;
      }
    }

    ShopManager.addCoins(walletGain);
    BankManager.depositEarned(
      bankGain,
      `${spec.placeLabel} (Tag ${active.currentDay}/${active.daysTotal})`
    );

    const debtInfo = BankManager.getDebtInfo();
    if (allTasksTodayDone && debtInfo.debt > 0 && debtInfo.compromiseActive?.type === 'praktikum') {
      const cut = shift.debtCutPerDay || 8;
      const redRes = BankManager.applyDebtReduction(
        cut,
        `🤝 Schulden-Praktikum Tag ${active.currentDay} (${spec.placeLabel})`
      );
      if (redRes.ok) debtReduced = redRes.reduced;
    }

    active.totalWalletEarned = (active.totalWalletEarned || 0) + walletGain;
    active.totalBankEarned = (active.totalBankEarned || 0) + bankGain;
    active.totalDebtReduced = (active.totalDebtReduced || 0) + debtReduced;

    const finishedDay = active.currentDay;
    const daysTotal = active.daysTotal;
    const focusLabel = active.focusLabel || (spec.focusOptions?.[0] || '');

    let xpGain = 1;
    if (allTasksTodayDone) xpGain += 1;
    if (isFinalDay) xpGain += 2;
    const prog = ShopManager.recordProgress(0, xpGain);

    if (isFinalDay) {
      delete st.activeByPlace[placeId];
      st.cooldowns[placeId] = Date.now() + COOLDOWN_MS;
      st.totalCompleted = (st.totalCompleted || 0) + 1;
      st.history = [
        {
          placeId,
          label: spec.placeLabel,
          shiftId: shift.id,
          daysTotal,
          focusLabel,
          at: Date.now()
        },
        ...(st.history || [])
      ].slice(0, 12);
    } else if (allTasksTodayDone) {
      active.phase = 'between_days';
      active.nextDayAt = Date.now() + OVERNIGHT_BREAK_MS;
      st.activeByPlace[placeId] = active;
    } else {
      st.activeByPlace[placeId] = active;
    }
    writeState(st);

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
      currentDay: finishedDay,
      daysTotal,
      isDayCompleted: allTasksTodayDone,
      isFinalDay,
      shiftLabel: shift.label,
      focusLabel,
      totalWalletEarned: active.totalWalletEarned,
      totalBankEarned: active.totalBankEarned,
      totalDebtReduced: active.totalDebtReduced,
      levelUpBonus: prog.levelUpBonus || 0
    };
  }
};
