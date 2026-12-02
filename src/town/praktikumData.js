import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';

const PRAKTIKUM_KEY = 'runner_praktikum_state';
const COOLDOWN_MS = 45000;

export const PRAKTIKUM_SHIFTS = [
  {
    id: 'short',
    label: '☀️ Kurz-Schicht',
    durationHint: 'ca. 15 Sek.',
    stepSeconds: 5,
    multiplier: 1.0,
    npcReply: 'Alles klar, eine kurze Schnupper-Schicht passt super!'
  },
  {
    id: 'standard',
    label: '📆 Halbtags-Schicht',
    durationHint: 'ca. 24 Sek.',
    stepSeconds: 8,
    multiplier: 1.5,
    npcReply: 'Abgemacht! Für einen halben Tag brauchen wir genau deine Hilfe!'
  },
  {
    id: 'pro',
    label: '🌟 Profi-Schicht',
    durationHint: 'ca. 33 Sek.',
    stepSeconds: 11,
    multiplier: 2.0,
    npcReply: 'Stark! Eine ganze Profi-Schicht — das lohnt sich richtig!'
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
        totalCompleted: Number(parsed.totalCompleted || 0),
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    }
  } catch {
    // ignore
  }
  return { cooldowns: {}, totalCompleted: 0, history: [] };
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

  getShifts() {
    return PRAKTIKUM_SHIFTS;
  },

  getCooldownRemainingSec(placeId) {
    const st = readState();
    const until = Number(st.cooldowns[placeId] || 0);
    const diff = until - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  },

  completePraktikum(placeId, options = {}) {
    const spec = this.getSpec(placeId);
    if (!spec) return { ok: false };
    const shift = PRAKTIKUM_SHIFTS.find((s) => s.id === options.shiftId) || PRAKTIKUM_SHIFTS[0];
    const focusLabel = options.focusLabel || (spec.focusOptions?.[0] || '');

    const st = readState();
    st.cooldowns[placeId] = Date.now() + COOLDOWN_MS;
    st.totalCompleted = (st.totalCompleted || 0) + 1;
    st.history = [
      { placeId, label: spec.placeLabel, shiftId: shift.id, focusLabel, at: Date.now() },
      ...(st.history || [])
    ].slice(0, 12);
    writeState(st);

    const mult = shift.multiplier || 1;
    const walletGain = Math.round((spec.rewardWallet || 4) * mult);
    const bankGain = Math.round((spec.rewardBank || 6) * mult);
    ShopManager.addCoins(walletGain);
    BankManager.depositEarned(bankGain, `${spec.placeLabel}${focusLabel ? ` (${focusLabel})` : ''}`);

    let debtReduced = 0;
    const debtInfo = BankManager.getDebtInfo();
    if (debtInfo.debt > 0 && debtInfo.compromiseActive?.type === 'praktikum') {
      const debtCut = shift.id === 'pro' ? 25 : shift.id === 'standard' ? 20 : 15;
      const redRes = BankManager.applyDebtReduction(debtCut, `🤝 Schulden-Praktikum (${spec.placeLabel})`);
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
      shiftLabel: shift.label,
      focusLabel,
      debtReduced,
      remainingDebt: BankManager.getDebt(),
      levelUpBonus: prog.levelUpBonus || 0
    };
  }
};
