import { ShopManager } from '../editor/shopData.js';
import { BankManager } from '../economy/bankData.js';

const PRAKTIKUM_KEY = 'runner_praktikum_state';
const COOLDOWN_MS = 45000;
const OVERNIGHT_BREAK_MS = 9000;

export const STORE_PLACE_IDS = ['supermarket', 'salon', 'boutique', 'furniture', 'petshop', 'vehicles'];

export const PRAKTIKUM_SHIFTS = [
  {
    id: 'short',
    days: 2,
    label: '📅 2 Tage',
    durationHint: '2 Tage · 3 echte Aufgaben/Tag',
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
    durationHint: '3 Tage · 3 echte Aufgaben/Tag',
    stepSeconds: 8,
    taskWallet: 2,
    taskBank: 4,
    dayBonusBank: 5,
    finalBonusWallet: 6,
    finalBonusBank: 9,
    debtCutPerDay: 8,
    multiplier: 1.5,
    npcReply: 'Abgemacht! Drei ganze Praktikumstage — da packst du jeden Tag drinnen & draußen mit an!'
  },
  {
    id: 'pro',
    days: 5,
    label: '🌟 5 Tage',
    durationHint: '5 Tage · 3 echte Aufgaben/Tag',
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
    npcShort: 'Mia',
    npcIcon: '🛒',
    accent: '#059669',
    rewardWallet: 4,
    rewardBank: 6,
    focusOptions: [
      '🍓 Obst & Frischetheke',
      '💳 Kasse & Scanner',
      '🚲 Lieferdienst in die Nachbarschaft'
    ],
    npcAskLine: 'Schön, dass du ein Praktikum machen willst! Such dir deinen Schwerpunkt & die Tage aus:',
    npcApprove: 'Super Absprache! Hier sind deine echten Aufgaben drinnen & in der Traumstadt:',
    steps: [
      {
        id: 'sort_fruit',
        location: 'indoor',
        label: '🍓 Obst-Kisten frisch einsortieren',
        workingText: 'Sortiere alle 4 frischen Sorten ins Regal!',
        doneText: 'Alle Obst-Kisten glänzen frisch!',
        miniType: 'click_items',
        miniPrompt: 'Lege alle 4 Obst- & Gemüsesorten nacheinander in die Frischekiste:',
        items: [
          { id: 'apples', label: '🍎 Rote Äpfel', actionText: 'Äpfel einsortiert!' },
          { id: 'bananas', label: '🍌 Bananen', actionText: 'Bananen gestapelt!' },
          { id: 'strawberries', label: '🍓 Erdbeeren', actionText: 'Erdbeeren frisch gelegt!' },
          { id: 'carrots', label: '🥕 Möhren', actionText: 'Möhren ordentlich verpackt!' }
        ]
      },
      {
        id: 'help_register',
        location: 'indoor',
        label: '💳 Produkte an der Kasse scannen',
        workingText: 'Scanne die Kundenwünsche in der richtigen Reihenfolge!',
        doneText: 'Alle Einkäufe blitzschnell gescannt!',
        miniType: 'cashier_scan',
        miniPrompt: 'Der Kunde legt die Artikel aufs Band — scanne exakt in dieser Reihenfolge:',
        sequences: [
          ['🍎 Apfel', '🥛 Milch', '🧀 Käse'],
          ['🍞 Brot', '🍓 Erdbeeren', '🧃 Saft'],
          ['🧀 Käse', '🥨 Brezel', '🥛 Milch']
        ],
        buttons: ['🍎 Apfel', '🥛 Milch', '🧀 Käse', '🍞 Brot', '🍓 Erdbeeren', '🧃 Saft', '🥨 Brezel']
      },
      {
        id: 'deliver_groceries',
        location: 'town',
        label: '🚲 Einkauf zu Nachbarn in Traumstadt liefern',
        workingText: 'Bring draußen Oma Frieda & Herr Weber ihre Einkaufstüten!',
        doneText: 'Beide Nachbarn haben ihre frischen Einkäufe!',
        townStops: [
          {
            id: 'stop_frieda',
            x: 845,
            y: 268,
            icon: '🏡',
            label: 'Oma Frieda beliefern',
            actionLabel: '🧺 Apfel-Tüte übergeben',
            doneBubble: 'Vielen Dank für die frischen Äpfel! 🍎'
          },
          {
            id: 'stop_weber',
            x: 660,
            y: 268,
            icon: '🐕',
            label: 'Herr Weber beliefern',
            actionLabel: '🥛 Einkauf übergeben',
            doneBubble: 'Super pünktlich, danke! 👍'
          }
        ]
      }
    ]
  },

  salon: {
    placeLabel: '💇 Friseur-Praktikum',
    npcShort: 'Bella',
    npcIcon: '💇',
    accent: '#9333ea',
    rewardWallet: 4,
    rewardBank: 6,
    focusOptions: [
      '✂️ Spiegel & Pflege',
      '🎨 Haarfarben mischen',
      '📄 Werbung auf der Straße'
    ],
    npcAskLine: 'Wie schön, dass du fragst! Wobei möchtest du im Salon & draußen auf der Promenade helfen?',
    npcApprove: 'Perfekt abgesprochen! Auf geht’s zu deinen 3 Friseur-Aufgaben:',
    steps: [
      {
        id: 'polish_mirrors',
        location: 'indoor',
        label: '✨ Salon-Spiegel & Kämme blitzblank polieren',
        workingText: 'Poliere den großen Salon-Spiegel auf 100 % Glanz!',
        doneText: 'Die Spiegel funkeln wie neu!',
        miniType: 'pump_meter',
        miniPrompt: 'Poliere den Salon-Spiegel mit dem Tuch bis auf 100 %:',
        btnLabel: '🧽 Spiegel polieren (+25%)',
        tickMsgs: ['Sprüh auf den Spiegel… ✨', 'Poliert die linke Ecke… 🧽', 'Fast streifenfrei… 💫', 'Spiegel glänzt perfekt! 🌟']
      },
      {
        id: 'mix_colors',
        location: 'indoor',
        label: '🎨 Wunsch-Haarfarbe richtig anmischen',
        workingText: 'Mische die exakten 2 Farbflaschen für die Kundin!',
        doneText: 'Traumfarbe perfekt gemischt!',
        miniType: 'color_mix',
        recipes: [
          { title: 'Sonnenuntergangs-Pink', needed: ['🍓 Erdbeer-Rosa', '☀️ Gold-Blond'] },
          { title: 'Magisches Lavendel', needed: ['🫐 Mitternacht-Blau', '🍓 Erdbeer-Rosa'] },
          { title: 'Kastanien-Glanz', needed: ['🍫 Schoko-Braun', '🔥 Feuer-Rot'] }
        ],
        bottles: ['🍓 Erdbeer-Rosa', '☀️ Gold-Blond', '🫐 Mitternacht-Blau', '🍫 Schoko-Braun', '🔥 Feuer-Rot', '🌿 Minz-Grün']
      },
      {
        id: 'salon_flyers',
        location: 'town',
        label: '📄 Salon-Flyer draußen auf der Promenade verteilen',
        workingText: 'Geh raus in die Stadt und verteile Flyer an Tom & Mila!',
        doneText: 'Tom & Mila freuen sich über die Friseur-Gutscheine!',
        townStops: [
          {
            id: 'stop_tom',
            x: 1515,
            y: 414,
            icon: '🛹',
            label: 'Tom an der Promenade treffen',
            actionLabel: '📄 Salon-Flyer geben',
            doneBubble: 'Cool, ich schau bald für eine neue Frisur rein! 💇'
          },
          {
            id: 'stop_mila',
            x: 2475,
            y: 414,
            icon: '📸',
            label: 'Mila an der Promenade treffen',
            actionLabel: '🎟️ Haar-Spa-Gutschein geben',
            doneBubble: 'Oh wie lieb, das probier ich aus! ✨'
          }
        ]
      }
    ]
  },

  boutique: {
    placeLabel: '👗 Mode-Praktikum',
    npcShort: 'Nora',
    npcIcon: '👗',
    accent: '#db2777',
    rewardWallet: 4,
    rewardBank: 7,
    focusOptions: [
      '👗 Outfits & Schaufenster',
      '🎁 Geschenk-Service',
      '🛍️ Mode-Pakete ausliefern'
    ],
    npcAskLine: 'Oh ja, verstärk unser Mode-Team! Was willst du übernehmen und wie viele Tage?',
    npcApprove: 'Toll abgesprochen! Los geht es drinnen am Kleiderständer & draußen in Traumstadt:',
    steps: [
      {
        id: 'hang_dresses',
        location: 'indoor',
        label: '👗 Neue Outfits auf die Kleiderbügel hängen',
        workingText: 'Sortiere alle 4 Outfits ordentlich auf die Ständer!',
        doneText: 'Der Kleiderständer sieht aus wie im Katalog!',
        miniType: 'click_items',
        miniPrompt: 'Hänge jedes neue Outfit auf seinen passenden Bügel:',
        items: [
          { id: 'coat', label: '🧥 Prinzessinnen-Mantel', actionText: 'Mantel aufgehängt!' },
          { id: 'jeans', label: '👖 Sternen-Jeans', actionText: 'Jeans ordentlich gefaltet!' },
          { id: 'boots', label: '🥾 Glitzer-Stiefel', actionText: 'Stiefel aufs Podest gestellt!' },
          { id: 'hat', label: '👑 Glitzer-Haarreif', actionText: 'Accessoire dekoriert!' }
        ]
      },
      {
        id: 'style_window',
        location: 'indoor',
        label: '✨ Schaufenster-Puppen schick dekorieren',
        workingText: 'Dekoriere das Schaufenster bis es glänzt!',
        doneText: 'Das Schaufenster zieht alle Blicke an!',
        miniType: 'pump_meter',
        miniPrompt: 'Schmücke das Boutique-Schaufenster Schritt für Schritt:',
        btnLabel: '🎀 Schaufenster dekorieren (+25%)',
        tickMsgs: ['Lichterkette aufgehängt… 💡', 'Glitzer-Sterne drapiert… ✨', 'Schleifen gebunden… 🎀', 'Perfektes Schaufenster! 👗']
      },
      {
        id: 'deliver_fashion',
        location: 'town',
        label: '🛍️ Mode-Bestellungen in die Traumstadt liefern',
        workingText: 'Bring draußen Jonas & Lina ihre bestellten Outfits!',
        doneText: 'Jonas & Lina strahlen in ihren neuen Outfits!',
        townStops: [
          {
            id: 'stop_jonas',
            x: 2135,
            y: 414,
            icon: '🎸',
            label: 'Jonas das Paket bringen',
            actionLabel: '🛍️ Bühnen-Jacke übergeben',
            doneBubble: 'Mega, danke dir! Perfekt für die Gitarre! 🎸'
          },
          {
            id: 'stop_lina',
            x: 3410,
            y: 268,
            icon: '🎨',
            label: 'Lina vor dem Café treffen',
            actionLabel: '🎁 Mode-Tüte übergeben',
            doneBubble: 'Wie schick! Tausend Dank! 🎨'
          }
        ]
      }
    ]
  },

  furniture: {
    placeLabel: '🛋️ Möbel- & Bau-Praktikum',
    npcShort: 'Baumeister Tom',
    npcIcon: '🛋️',
    accent: '#d97706',
    rewardWallet: 5,
    rewardBank: 7,
    focusOptions: [
      '🛋️ Ausstellung einrichten',
      '🪵 Bau-Werkbank',
      '📏 Haus-Beratung draußen'
    ],
    npcAskLine: 'Praktikum bei uns? Klar! Pack drinnen im Showroom & draußen in der Nachbarschaft an:',
    npcApprove: 'Guter Plan! Werkbank, Kissen und Haus-Vermessung warten auf dich:',
    steps: [
      {
        id: 'fluff_cushions',
        location: 'indoor',
        label: '🛋️ Showroom-Möbel & Kissen herrichten',
        workingText: 'Richte alle 4 Möbel-Plätze gemütlich her!',
        doneText: 'Die Wohn-Ausstellung sieht super einladend aus!',
        miniType: 'click_items',
        miniPrompt: 'Mach alle 4 Ausstellungsstücke im Möbelhaus bereit:',
        items: [
          { id: 'sofa', label: '🛋️ Samt-Sofa aufschütteln', actionText: 'Kissen kuschelig!' },
          { id: 'lamp', label: '💡 Stehlampe testen', actionText: 'Warmes Licht an!' },
          { id: 'plant', label: '🪴 Zimmerpflanze gießen', actionText: 'Blätter glänzen!' },
          { id: 'wood', label: '🪵 Holz-Muster ordnen', actionText: 'Farbtöne sortiert!' }
        ]
      },
      {
        id: 'build_table',
        location: 'indoor',
        label: '🔨 Kleines Holzregal an der Werkbank bauen',
        workingText: 'Schraube & schleife an der Bau-Werkbank!',
        doneText: 'Ein wunderschönes Holzregal ist fertig!',
        miniType: 'pump_meter',
        miniPrompt: 'Baue an der Werkbank Stück für Stück fertig:',
        btnLabel: '🔨 Sägen, schleifen & schrauben (+25%)',
        tickMsgs: ['Bretter zugesägt… 🪚', 'Kanten glatt geschliffen… 🪵', 'Fest verschraubt… 🔧', 'Regal steht stabil! 🏆']
      },
      {
        id: 'measure_homes',
        location: 'town',
        label: '📏 Draußen Haus-Maße & Holzmuster prüfen',
        workingText: 'Miss draußen an deinem Haus & zeig Frau Kaya Holzmuster!',
        doneText: 'Alle Bau-Maße und Muster wurden perfekt geprüft!',
        townStops: [
          {
            id: 'stop_home',
            x: 155,
            y: 268,
            icon: '🏡',
            label: 'Dein Haus ausmessen',
            actionLabel: '📏 Maßband anlegen',
            doneBubble: 'Perfekt vermessen für neue Traum-Möbel! 📏'
          },
          {
            id: 'stop_kaya',
            x: 1030,
            y: 268,
            icon: '🐱',
            label: 'Frau Kaya Holzmuster zeigen',
            actionLabel: '🪵 Eichen-Muster zeigen',
            doneBubble: 'Das helle Holz passt toll zum Garten! 🌳'
          }
        ]
      }
    ]
  },

  petshop: {
    placeLabel: '🐾 Tierhandlungs-Praktikum',
    npcShort: 'Lena',
    npcIcon: '🐾',
    accent: '#0284c7',
    rewardWallet: 5,
    rewardBank: 6,
    focusOptions: [
      '🥣 Tier-Pflege',
      '🦴 Leckerlis abwiegen',
      '🚲 Futter-Lieferservice'
    ],
    npcAskLine: 'Die Tiere freuen sich riesig! Wobei möchtest du im Laden & draußen helfen?',
    npcApprove: 'Abgemacht! Die Näpfe, die Waage und die Nachbars-Tiere warten schon:',
    steps: [
      {
        id: 'fill_bowls',
        location: 'indoor',
        label: '🥣 Gehege versorgen & Wassernäpfe füllen',
        workingText: 'Versorge alle 4 Tierbereiche liebevoll!',
        doneText: 'Alle Tierchen schnurren und wedeln!',
        miniType: 'click_items',
        miniPrompt: 'Kümmere dich nacheinander um alle 4 Tierstationen:',
        items: [
          { id: 'puppies', label: '🐶 Welpen-Napf füllen', actionText: 'Frisches Wasser drin!' },
          { id: 'kittens', label: '🐱 Kätzchen bürsten', actionText: 'Samtweiches Fell!' },
          { id: 'bunnies', label: '🐰 Häschen Heu geben', actionText: 'Knusper-Heu gereicht!' },
          { id: 'ponies', label: '🐴 Pony-Sattel putzen', actionText: 'Leder glänzt!' }
        ]
      },
      {
        id: 'weigh_treats',
        location: 'indoor',
        label: '⚖️ Leckerli-Tütchen aufs Gramm genau abwiegen',
        workingText: 'Wiege genau die Wunschmenge an Leckerlis ab!',
        doneText: 'Aufs Gramm genau abgewogen!',
        miniType: 'exact_weight',
        targets: [100, 125, 150],
        increments: [10, 25, 50],
        unit: 'g'
      },
      {
        id: 'deliver_treats',
        location: 'town',
        label: '🦴 Leckerlis in der Nachbarschaft ausliefern',
        workingText: 'Bring draußen Herr Weber & Frau Kaya frische Tier-Snacks!',
        doneText: 'Bello & Mieze in der Nachbarschaft sind bestens versorgt!',
        townStops: [
          {
            id: 'stop_weber_pet',
            x: 660,
            y: 268,
            icon: '🐕',
            label: 'Herr Weber (Bello-Snack)',
            actionLabel: '🦴 Knochen-Tüte abgeben',
            doneBubble: 'Bello macht vor Freude einen Luftsprung! 🐶'
          },
          {
            id: 'stop_kaya_pet',
            x: 1030,
            y: 268,
            icon: '🐱',
            label: 'Frau Kaya (Katzen-Snack)',
            actionLabel: '🐟 Lachs-Snack abgeben',
            doneBubble: 'Mieze schnurrt laut vor Glück! 😻'
          }
        ]
      }
    ]
  },

  vehicles: {
    placeLabel: '🚗 Fahrzeug-Praktikum',
    npcShort: 'Kati',
    npcIcon: '🚗',
    accent: '#0284c7',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🚲 Räder & Reifen',
      '🔑 Werkstatt-Ordnung',
      '🅿️ Probefahrt & Parkplatz'
    ],
    npcAskLine: 'In der Werkstatt & auf dem Parkplatz ist immer Action! Wie lang möchtest du anpacken?',
    npcApprove: 'Klasse Absprache! Pumpe, Werkzeug & Straßen-Check warten auf dich:',
    steps: [
      {
        id: 'check_tires',
        location: 'indoor',
        label: '🚲 Fahrrad- & Roller-Reifen auf 100 % aufpumpen',
        workingText: 'Pumpe die Werkstatt-Reifen mit voller Kraft auf!',
        doneText: 'Alle Reifen haben optimalen Druck!',
        miniType: 'pump_meter',
        miniPrompt: 'Pumpe den Reifen mit der Luftpumpe auf 100 % Druck:',
        btnLabel: '🌬️ Reifen aufpumpen (+25%)',
        tickMsgs: ['Pfft… 25% Druck!', 'Weiter so… 50% Druck!', 'Schon richtig prall… 75%!', 'Perfekter Reifendruck (100%)! 🚲']
      },
      {
        id: 'sort_keys',
        location: 'indoor',
        label: '🔧 Werkzeug & Fahrzeugschlüssel richtig zuordnen',
        workingText: 'Ordne jedes Teil genau an seinen Werkstatt-Platz!',
        doneText: 'Die Werkzeugwand ist blitzsauber sortiert!',
        miniType: 'match_pairs',
        miniPrompt: 'Ordne jedes Fundstück aus der Werkstatt dem richtigen Platz zu:',
        pairs: [
          { item: '🔑 Autoschlüssel', options: ['🔑 Schlüssel-Brett', '🛞 Reifen-Regal', '🛢️ Öl-Schrank'], answer: '🔑 Schlüssel-Brett' },
          { item: '🔧 Schraubenschlüssel', options: ['🔑 Schlüssel-Brett', '🧰 Werkzeug-Wand', '🛢️ Öl-Schrank'], answer: '🧰 Werkzeug-Wand' },
          { item: '🪖 Fahrradhelm', options: ['🧰 Werkzeug-Wand', '🚲 Zweirad-Ständer', '🔑 Schlüssel-Brett'], answer: '🚲 Zweirad-Ständer' }
        ]
      },
      {
        id: 'road_test',
        location: 'town',
        label: '🅿️ Probefahrt & Parkplatz-Kontrolle in Traumstadt',
        workingText: 'Prüfe draußen die Straße vorm Laden & den Stadt-Parkplatz!',
        doneText: 'Fahrzeug-Testfahrt & Parkplatz-Check top bestanden!',
        townStops: [
          {
            id: 'stop_shopfront',
            x: 2925,
            y: 268,
            icon: '🚲',
            label: 'Brems-Test vorm Fahrzeug-Haus',
            actionLabel: '🔧 Bremsen & Licht prüfen',
            doneBubble: 'Licht leuchtet hell, Bremsen greifen sofort! 💡'
          },
          {
            id: 'stop_parkinglot',
            x: 6075,
            y: 268,
            icon: '🅿️',
            label: 'Stadt-Parkplatz kontrollieren',
            actionLabel: '🅿️ Parkbuchten checken',
            doneBubble: 'Alle Parkbuchten sind frei und markiert! 🅿️'
          }
        ]
      }
    ]
  },

  police: {
    placeLabel: '🚓 Polizei-Praktikum',
    npcShort: 'Kommissarin Paula',
    npcIcon: '👮‍♀️',
    accent: '#1d4ed8',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🎒 Fundbüro sortieren',
      '🚦 Ampeln & Schulweg',
      '📻 Funk-Zentrale'
    ],
    npcAskLine: 'Verstärkung auf dem Revier & auf Streife ist willkommen! Was willst du übernehmen?',
    npcApprove: 'Verstanden, Partner! Fundbüro, Funk und echte Ampel-Kontrolle draußen warten:',
    steps: [
      {
        id: 'lost_found',
        location: 'indoor',
        label: '🎒 Fundbüro-Sachen richtig zuordnen',
        workingText: 'Sortiere jede abgegebene Fundsache ins richtige Fach!',
        doneText: 'Alle Fundsachen ordentlich katalogisiert!',
        miniType: 'match_pairs',
        miniPrompt: 'Welches Fundstück gehört in welches Polizei-Fach?',
        pairs: [
          { item: '🗝️ Haustürschlüssel', options: ['🔑 Schlüssel-Tresor', '🎒 Rucksack-Regal', '🚲 Fahrrad-Hof'], answer: '🔑 Schlüssel-Tresor' },
          { item: '🧣 Roter Wollschal', options: ['🔑 Schlüssel-Tresor', '🧣 Kleider-Kiste', '🚲 Fahrrad-Hof'], answer: '🧣 Kleider-Kiste' },
          { item: '🛴 Blauer Tretroller', options: ['🧣 Kleider-Kiste', '🔑 Schlüssel-Tresor', '🚲 Fahrrad-Hof'], answer: '🚲 Fahrrad-Hof' }
        ]
      },
      {
        id: 'radio_log',
        location: 'indoor',
        label: '📻 Notruf-Protokolle & Streifenliste abhaken',
        workingText: 'Prüfe alle 4 Revier-Meldungen am Funkpult!',
        doneText: 'Alle Funk-Meldungen ordentlich abgeheftet!',
        miniType: 'click_items',
        miniPrompt: 'Arbeite alle 4 Meldungen am Polizeifunk ab:',
        items: [
          { id: 'log1', label: '📻 Streifenwagen 1 melden', actionText: 'Funk-Check ok!' },
          { id: 'log2', label: '🔑 Zellen-Schlüssel prüfen', actionText: 'Schloss gesichert!' },
          { id: 'log3', label: '🔦 Taschenlampen laden', actionText: 'Akkus voll!' },
          { id: 'log4', label: '📋 Tagesbericht abheften', actionText: 'Ordner komplett!' }
        ]
      },
      {
        id: 'traffic_check',
        location: 'town',
        label: '🚦 Straßen-Ampeln & Zebrastreifen in Traumstadt prüfen',
        workingText: 'Geh auf Streife und prüfe die Ampeln vor der Wache & Boutique!',
        doneText: 'Alle Ampeln & Zebrastreifen in Traumstadt sind sicher!',
        townStops: [
          {
            id: 'stop_police_light',
            x: 4500,
            y: 268,
            icon: '🚦',
            label: 'Ampel an der Polizeiwache prüfen',
            actionLabel: '🚦 Ampelschaltung testen',
            doneBubble: 'Grün, Gelb, Rot schalten perfekt! 🚦'
          },
          {
            id: 'stop_boutique_light',
            x: 1980,
            y: 268,
            icon: '🚸',
            label: 'Zebrastreifen an der Boutique sichern',
            actionLabel: '🚸 Übergang kontrollieren',
            doneBubble: 'Autos halten brav am Stopp-Streifen! 🚓'
          }
        ]
      }
    ]
  },

  fire: {
    placeLabel: '🚒 Feuerwehr-Praktikum',
    npcShort: 'Brandmeister Max',
    npcIcon: '👨‍🚒',
    accent: '#dc2626',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🧯 Schlauch-Technik',
      '⛑️ Fahrzeug & Ausrüstung',
      '💧 Straßen-Hydranten'
    ],
    npcAskLine: 'Stark, dass du mit anpackst! Wähle deine Feuerwache- & Hydranten-Aufgaben:',
    npcApprove: 'Alles klar, Einsatz-Team! Erst in der Halle checken, dann raus an die Hydranten:',
    steps: [
      {
        id: 'roll_hose',
        location: 'indoor',
        label: '🧯 Langen Feuerwehr-Schlauch sauber aufrollen',
        workingText: 'Rolle den dicken roten Löschschlauch auf 100 % auf!',
        doneText: 'Der Schlauch liegt wie im Lehrbuch!',
        miniType: 'pump_meter',
        miniPrompt: 'Kurble und rolle den Löschschlauch komplett auf:',
        btnLabel: '🧯 Schlauch aufrollen (+25%)',
        tickMsgs: ['Erste Schlinge sitzt… 🧯', 'Halbe Länge eingerollt… 💪', 'Fast fertig aufgerollt… 🔥', 'Schlauch sauber verstaut! ✅']
      },
      {
        id: 'check_gear',
        location: 'indoor',
        label: '⛑️ Helme, Blaulicht & Löschwagen prüfen',
        workingText: 'Prüfe alle 4 wichtigen Sicherheitspunkte am Löschfahrzeug!',
        doneText: 'Das Feuerwehrauto ist sofort einsatzbereit!',
        miniType: 'click_items',
        miniPrompt: 'Kontrolliere alle 4 Dinge vor dem nächsten Einsatz:',
        items: [
          { id: 'helmet', label: '⛑️ Schutzhelme zählen', actionText: 'Alle Helme poliert!' },
          { id: 'siren', label: '🚨 Blaulicht testen', actionText: 'Blaulicht blitzt hell!' },
          { id: 'tank', label: '💧 Wassertank messen', actionText: 'Tank zu 100% voll!' },
          { id: 'ladder', label: '🪜 Drehleiter ölen', actionText: 'Leiter gleitet glatt!' }
        ]
      },
      {
        id: 'test_hydrant',
        location: 'town',
        label: '💧 Straßen-Hydranten draußen in Traumstadt testen',
        workingText: 'Geh raus auf die Straße und dreh beide Stadt-Hydranten zur Probe auf!',
        doneText: 'Beide Straßen-Hydranten liefern vollen Wasserdruck!',
        townStops: [
          {
            id: 'stop_hydrant_1',
            x: 4725,
            y: 268,
            icon: '🚒',
            label: 'Hydrant an der Feuerwehr testen',
            actionLabel: '💧 Hydrant 1 aufdrehen',
            doneBubble: 'Wasserdruck an Hydrant 1 ist super! 💦'
          },
          {
            id: 'stop_hydrant_2',
            x: 2765,
            y: 268,
            icon: '💧',
            label: 'Hydrant bei der Tierhandlung prüfen',
            actionLabel: '💧 Hydrant 2 messen',
            doneBubble: 'Hydrant 2 meldet 100 % Druck! ✅'
          }
        ]
      }
    ]
  },

  school: {
    placeLabel: '🏫 Schul-Praktikum',
    npcShort: 'Frau Sommer',
    npcIcon: '👩‍🏫',
    accent: '#059669',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '📝 Tafel & Mathe-Rätsel',
      '📚 Lese-Ecke & Hefte',
      '🚸 Schulweg & Bücherdienst'
    ],
    npcAskLine: 'Wie schön! Hilf mir hier im Klassenzimmer & draußen auf dem Schulweg:',
    npcApprove: 'Wunderbare Absprache! Die Klasse & ich zählen drinnen und draußen auf dich:',
    steps: [
      {
        id: 'clean_board',
        location: 'indoor',
        label: '📝 Tafel wischen & Rechenaufgabe vorbereiten',
        workingText: 'Wische erst die Tafel sauber und löse die Beispiel-Aufgabe!',
        doneText: 'Die Tafel strahlt perfekt für die nächste Stunde!',
        miniType: 'board_quiz',
        wipeGoal: 3,
        quizzes: [
          { prompt: 'Für die 2. Klasse: Was ergibt 8 + 7?', options: ['14', '15', '16'], answer: '15' },
          { prompt: 'Für die 3. Klasse: Was ergibt 4 × 6?', options: ['22', '24', '26'], answer: '24' },
          { prompt: 'Knobel-Frage: Was ergibt 25 − 9?', options: ['14', '16', '18'], answer: '16' }
        ]
      },
      {
        id: 'sort_books',
        location: 'indoor',
        label: '📚 Hefte, Kreide & Pausenspiele bereitlegen',
        workingText: 'Verteile alle 4 Schulsachen auf die Tische!',
        doneText: 'Alle Kinder haben ihre Bücher & Pausenspiele!',
        miniType: 'click_items',
        miniPrompt: 'Lege alle 4 Dinge im Klassenzimmer bereit:',
        items: [
          { id: 'notebooks', label: '📓 Rechenhefte austeilen', actionText: 'Hefte auf jedem Platz!' },
          { id: 'chalk', label: '🖍️ Bunte Kreide ordnen', actionText: 'Kreide liegt bereit!' },
          { id: 'books', label: '📖 Lesebücher sortieren', actionText: 'Leseecke glänzt!' },
          { id: 'ropes', label: '🔔 Pausenseile holen', actionText: 'Pausenkiste komplett!' }
        ]
      },
      {
        id: 'school_crossing',
        location: 'town',
        label: '🚸 Schulweg sichern & Bücherkiste ins Café bringen',
        workingText: 'Prüfe draußen den Schulweg vor der Schule & bring Lina die Bücher!',
        doneText: 'Schulweg sicher & Bücherkiste angekommen!',
        townStops: [
          {
            id: 'stop_school_ampel',
            x: 5130,
            y: 268,
            icon: '🚸',
            label: 'Schulweg-Ampel vor der Schule',
            actionLabel: '🚸 Schulweg prüfen',
            doneBubble: 'Der Zebrastreifen vor der Schule ist sicher! 🏫'
          },
          {
            id: 'stop_school_lina',
            x: 3410,
            y: 268,
            icon: '📚',
            label: 'Lesebücher zu Lina bringen',
            actionLabel: '📚 Bücherkiste abgeben',
            doneBubble: 'Danke für die tollen Lesebücher! 📖'
          }
        ]
      }
    ]
  },

  shelter: {
    placeLabel: '🐾 Tierheim-Praktikum',
    npcShort: 'Tierpfleger Leo',
    npcIcon: '🐾',
    accent: '#0284c7',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🥣 Füttern & Decken',
      '⚖️ Futter-Rationen wiegen',
      '🐕 Gassi gehen in Traumstadt'
    ],
    npcAskLine: 'Unsere Tierheim-Tiere freuen sich so sehr! Hilf im Tierheim & geh draußen Gassi:',
    npcApprove: 'Top abgemacht! Versorge die Gehege und geh danach mit Wuschel raus an die Luft:',
    steps: [
      {
        id: 'shelter_care',
        location: 'indoor',
        label: '🥣 Alle 4 Tierheim-Gehege sauber machen & füttern',
        workingText: 'Füttere Wuschel, Mimi, Hoppel & Rex und schüttle Decken auf!',
        doneText: 'Alle Tierchen schmatzen glücklich in sauberen Betten!',
        miniType: 'click_items',
        miniPrompt: 'Kümmere dich der Reihe nach um alle 4 Schützlinge:',
        items: [
          { id: 'wuschel', label: '🐶 Wuschel napf füllen', actionText: 'Wuschel wedelt!' },
          { id: 'mimi', label: '🐱 Mimi Decke aufschütteln', actionText: 'Mimi schnurrt!' },
          { id: 'hoppel', label: '🐰 Hoppel Möhren geben', actionText: 'Hoppel knabbert!' },
          { id: 'rex', label: '🐕 Rex Gehege fegen', actionText: 'Rex bellt fröhlich!' }
        ]
      },
      {
        id: 'shelter_weigh',
        location: 'indoor',
        label: '⚖️ Spezial-Futter für die Welpen abwiegen',
        workingText: 'Wiege genau die Tagesportion für die Welpen ab!',
        doneText: 'Gesunde Futterportion perfekt abgemessen!',
        miniType: 'exact_weight',
        targets: [100, 150, 125],
        increments: [10, 25, 50],
        unit: 'g'
      },
      {
        id: 'shelter_walk',
        location: 'town',
        label: '🐕 Mit Wuschel draußen in Traumstadt Gassi gehen',
        workingText: 'Geh mit Wuschel raus auf die Promenade & triff Mila!',
        doneText: 'Wuschel hat sich draußen richtig ausgetobt!',
        townStops: [
          {
            id: 'stop_walk_promenade',
            x: 4815,
            y: 414,
            icon: '🐕',
            label: 'Runde über die Promenade',
            actionLabel: '🐾 Mit Wuschel Gassi gehen',
            doneBubble: 'Wuff! Frische Luft ist so toll! 🌳'
          },
          {
            id: 'stop_walk_mila',
            x: 2475,
            y: 414,
            icon: '🎾',
            label: 'Spiel-Stopp bei Tierfotografin Mila',
            actionLabel: '🎾 Ball werfen & Foto machen',
            doneBubble: 'Mila hat ein süßes Foto von Wuschel gemacht! 📸'
          }
        ]
      }
    ]
  },

  kita: {
    placeLabel: '🧸 Kita-Praktikum',
    npcShort: 'Frau Becker',
    npcIcon: '🧸',
    accent: '#f97316',
    rewardWallet: 5,
    rewardBank: 8,
    focusOptions: [
      '🍎 Obstteller & Becher',
      '🧱 Bauklötze & Spielecke',
      '🚲 Kita-Spaziergang'
    ],
    npcAskLine: 'Hallo in der Kita Sonnenschein! Hilf unseren Kleinen drinnen beim Spielen & draußen beim Spaziergang:',
    npcApprove: 'Wie schön, dass du mithilfst! Obstpause, Spielecke und unser kleiner Kita-Ausflug warten:',
    steps: [
      {
        id: 'kita_snack',
        location: 'indoor',
        label: '🍎 Obstteller & Wasserbecher für die Kita vorbereiten',
        workingText: 'Bereite alle 4 gesunden Kleinigkeiten für die Kinder vor!',
        doneText: 'Alle Kinder haben Obst & Wasser auf dem Tisch!',
        miniType: 'click_items',
        miniPrompt: 'Bereite alles für die Kita-Pause vor:',
        items: [
          { id: 'apples', label: '🍎 Apfelspalten schneiden', actionText: 'Frisch auf dem Teller!' },
          { id: 'bananas', label: '🍌 Bananenstücke verteilen', actionText: 'Lecker!' },
          { id: 'cups', label: '🥤 Wasserbecher füllen', actionText: 'Becher stehen bereit!' },
          { id: 'napkins', label: '🧻 Servietten hinlegen', actionText: 'Tisch sauber eingedeckt!' }
        ]
      },
      {
        id: 'kita_sort',
        location: 'indoor',
        label: '🧱 Bauklötze & Bilderbücher in der Spielecke sortieren',
        workingText: 'Räume jedes Spielzeug in die richtige bunte Kita-Kiste!',
        doneText: 'Die Spielecke glänzt wieder ordentlich!',
        miniType: 'match_pairs',
        miniPrompt: 'Welches Spielzeug gehört in welche Kiste?',
        pairs: [
          { item: '🧱 Holz-Bauklötze', options: ['📦 Bau-Kiste', '📚 Bücher-Regal', '🎨 Bastel-Tisch'], answer: '📦 Bau-Kiste' },
          { item: '📖 Bilderbuch „Kleiner Bär“', options: ['📦 Bau-Kiste', '📚 Bücher-Regal', '🎨 Bastel-Tisch'], answer: '📚 Bücher-Regal' },
          { item: '🖍️ Bunte Wachsmaler', options: ['📚 Bücher-Regal', '📦 Bau-Kiste', '🎨 Bastel-Tisch'], answer: '🎨 Bastel-Tisch' }
        ]
      },
      {
        id: 'kita_walk',
        location: 'town',
        label: '🚲 Mit Kita-Kindern Spaziergang über die Promenade',
        workingText: 'Sichere erst die Kita-Tür draußen und mach Halt an der Promenade!',
        doneText: 'Der Kita-Ausflug war wunderschön und alle sind wohlbehalten zurück!',
        townStops: [
          {
            id: 'stop_kita_gate',
            x: 5760,
            y: 268,
            icon: '🧸',
            label: 'Kita-Eingang & Warnwesten checken',
            actionLabel: '🧸 Warnwesten verteilen',
            doneBubble: 'Alle Kinder tragen leuchtende Westen! 🦺'
          },
          {
            id: 'stop_kita_promenade',
            x: 4815,
            y: 414,
            icon: '🌞',
            label: 'Kleine Pause auf der Promenade',
            actionLabel: '🍓 Picknick-Stopp machen',
            doneBubble: 'Die Kleinen freuen sich über die frische Luft! 🎈'
          }
        ]
      }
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
        activeOutdoorMission: parsed.activeOutdoorMission && typeof parsed.activeOutdoorMission === 'object'
          ? parsed.activeOutdoorMission
          : null,
        totalCompleted: Number(parsed.totalCompleted || 0),
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    }
  } catch {
    // ignore
  }
  return { cooldowns: {}, activeByPlace: {}, activeOutdoorMission: null, totalCompleted: 0, history: [] };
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

  getTownExitFromPayload(placeId) {
    if (STORE_PLACE_IDS.includes(placeId)) {
      return { from: 'STORE', lastShopId: placeId };
    }
    if (placeId === 'police') return { from: 'STATION_POLICE' };
    if (placeId === 'fire') return { from: 'STATION_FIRE' };
    if (placeId === 'school') return { from: 'COMMUNITY_SCHOOL' };
    if (placeId === 'shelter') return { from: 'COMMUNITY_SHELTER' };
    if (placeId === 'kita') return { from: 'COMMUNITY_KITA' };
    return { from: 'TOWN' };
  },

  getReturnNavigation(placeId) {
    const spec = this.getSpec(placeId);
    const label = spec ? spec.placeLabel : 'Praktikum';
    if (STORE_PLACE_IDS.includes(placeId)) {
      return { state: 'STORE', payload: { shopId: placeId, from: 'TOWN' }, label };
    }
    if (placeId === 'police' || placeId === 'fire') {
      return { state: 'STATION', payload: { stationType: placeId, from: 'TOWN' }, label };
    }
    if (placeId === 'school' || placeId === 'shelter' || placeId === 'kita') {
      return { state: 'COMMUNITY', payload: { placeType: placeId, from: 'TOWN' }, label };
    }
    return { state: 'TOWN', payload: {}, label };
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

  getActiveOutdoorMission() {
    const st = readState();
    const mission = st.activeOutdoorMission;
    if (!mission) return null;
    const active = st.activeByPlace?.[mission.placeId];
    if (!active || active.phase !== 'working') return null;
    if (Array.isArray(active.doneStepIds) && active.doneStepIds.includes(mission.stepId)) {
      return null;
    }
    return mission;
  },

  activateOutdoorMission(placeId, stepId) {
    const spec = this.getSpec(placeId);
    const st = readState();
    const active = st.activeByPlace?.[placeId];
    if (!spec || !active || active.phase !== 'working') return { ok: false };
    const step = spec.steps.find((s) => s.id === stepId && s.location === 'town');
    if (!step || !Array.isArray(step.townStops) || step.townStops.length === 0) {
      return { ok: false };
    }

    const mission = {
      placeId,
      placeLabel: spec.placeLabel,
      accent: spec.accent || '#0284c7',
      stepId: step.id,
      stepLabel: step.label,
      workingText: step.workingText,
      doneText: step.doneText,
      currentDay: active.currentDay,
      daysTotal: active.daysTotal,
      stops: step.townStops.map((s) => ({ ...s, done: false }))
    };
    st.activeOutdoorMission = mission;
    writeState(st);
    return { ok: true, mission };
  },

  clearActiveOutdoorMission() {
    const st = readState();
    if (st.activeOutdoorMission) {
      st.activeOutdoorMission = null;
      writeState(st);
    }
  },

  completeOutdoorStop(stopId) {
    const st = readState();
    const mission = st.activeOutdoorMission;
    if (!mission || !Array.isArray(mission.stops)) return { ok: false };
    const stop = mission.stops.find((s) => s.id === stopId);
    if (!stop) return { ok: false };
    if (stop.done) return { ok: false, reason: 'already_done', mission };

    stop.done = true;
    const allStopsDone = mission.stops.every((s) => s.done);
    if (allStopsDone) {
      st.activeOutdoorMission = null;
      writeState(st);
      const stepResult = this.completeTaskStep(mission.placeId, mission.stepId);
      return {
        ok: true,
        stop,
        missionDone: true,
        mission,
        stepResult
      };
    }

    st.activeOutdoorMission = mission;
    writeState(st);
    return {
      ok: true,
      stop,
      missionDone: false,
      mission,
      remainingStops: mission.stops.filter((s) => !s.done).length
    };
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
    if (st.activeOutdoorMission?.placeId === placeId) {
      st.activeOutdoorMission = null;
    }
    writeState(st);
    return active;
  },

  cancelPraktikum(placeId) {
    const st = readState();
    if (st.activeByPlace && st.activeByPlace[placeId]) {
      delete st.activeByPlace[placeId];
    }
    if (st.activeOutdoorMission?.placeId === placeId) {
      st.activeOutdoorMission = null;
    }
    writeState(st);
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
    if (st.activeOutdoorMission?.placeId === placeId && st.activeOutdoorMission?.stepId === stepId) {
      st.activeOutdoorMission = null;
    }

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
      window.dispatchEvent(new CustomEvent('runner:praktikum-updated'));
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
