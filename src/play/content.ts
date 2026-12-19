export interface Line {
  id: string;
  label: string;
  reply: string;
  min?: number;
  max?: number;
  once?: boolean;
  rel?: number;
  mood?: number;
  money?: number;
  flag?: string;
  job?: 'zem' | 'zem-long' | 'marche' | 'maquis' | 'code';
  rent?: 'chambre' | 'salon' | 'villa';
  buy?: 'moto' | 'car' | 'plante' | 'poster';
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  site: string;
  dx: number;
  dz: number;
  shirt: number;
  greet: [string, string, string];
  lines: Line[];
}

const bye = (reply: string): Line => ({ id: 'bye', label: 'À bientôt', reply, rel: 0 });

export const NPCS: NpcDef[] = [
  {
    id: 'enyonam',
    name: 'Enyonam',
    role: 'Sur la plage',
    site: 'plage',
    dx: 0,
    dz: 0,
    shirt: 0x1f8aad,
    greet: [
      '« Tu viens d’arriver ? La mer est plus honnête que la ville. »',
      '« Te revoilà. Le vent a gardé ta place. »',
      '« Assieds-toi. Aujourd’hui le Golfe est doux. »',
    ],
    lines: [
      { id: 'mer', label: 'Regarder la mer avec elle', reply: 'Vous ne dites presque rien. Le moral revient avec la vague.', once: true, max: 40, rel: 14, mood: 6, flag: 'talk:enyonam' },
      { id: 'ville', label: 'Demander par où commencer', reply: '« Mange quelque chose, puis va au Grand Marché voir Afi. Et si tu veux sentir la ville, prends une course en zém. »', rel: 8, flag: 'talk:enyonam' },
      { id: 'course', label: 'Faire une petite course en zém', reply: '« Kossi laisse une moto juste là. Un client t’attend plus loin sur le boulevard. »', rel: 6, job: 'zem' },
      { id: 'flirt', label: 'Rester jusqu’au soir', reply: '« Alors ne parle pas trop. Le ciel fait déjà le discours. »', min: 55, once: true, rel: 16, mood: 10 },
      bye('« Le sable gardera tes pas. »'),
    ],
  },
  {
    id: 'kossi',
    name: 'Kossi',
    role: 'Zémidjan',
    site: 'spawn',
    dx: -28,
    dz: 2,
    shirt: 0xe2a31a,
    greet: [
      '« Tu sais tenir un guidon, ou tu regardes les motos passer ? »',
      '« Monte. La ville paie ceux qui connaissent les nids-de-poule. »',
      '« Mon ami ! Aujourd’hui les clients sont pressés, c’est bon pour nous. »',
    ],
    lines: [
      { id: 'warm', label: 'Demander comment ça marche', reply: '« Tu prends le client, tu le poses, tu ne renverses personne. Le reste, c’est du style. »', max: 30, once: true, rel: 12, flag: 'talk:kossi' },
      { id: 'job', label: 'Prendre un service (3 courses)', reply: '« Trois clients. Roule bien, le compteur regarde. »', rel: 4, job: 'zem-long' },
      { id: 'story', label: 'Écouter une course folle', reply: 'Il raconte un chien, un virage et un ministre pressé. Tu ris pour de vrai.', rel: 8, mood: 4 },
      { id: 'flirt', label: 'Proposer une balade sans compteur', reply: 'Il coupe le moteur imaginaire. « Sans client, alors. Juste la mer. »', min: 60, once: true, rel: 14, mood: 8 },
      bye('« Klaxonne si tu passes. »'),
    ],
  },
  {
    id: 'afi',
    name: 'Afi',
    role: 'Pagnes, Grand Marché',
    site: 'marche',
    dx: 8,
    dz: 6,
    shirt: 0xc43b6e,
    greet: [
      '« Les yeux, pas les mains. Tu cherches du tissu ou du travail ? »',
      '« Toi. J’ai un motif qui partira avant ce soir. »',
      '« Viens derrière l’étal. Les curieux n’ont pas besoin de tout entendre. »',
    ],
    lines: [
      { id: 'warm', label: 'Saluer et demander conseil', reply: '« Pour un toit pas cher, va voir Komlan à Tokoin. Dis que tu viens d’Afi. »', max: 34, once: true, rel: 14, flag: 'talk:afi' },
      { id: 'job', label: 'Tenir l’étal un moment', reply: '« Les clients disent ce qu’ils veulent. Toi, tu ne te trompes pas. »', rel: 5, job: 'marche' },
      { id: 'chat', label: 'Parler des clientes du matin', reply: 'Vous riez d’une tante qui voulait « quelque chose de simple » en dix couleurs.', rel: 8, mood: 3 },
      { id: 'flirt', label: 'L’inviter après la fermeture', reply: '« Le marché ne ferme pas pour un regard. Pour un jus, peut-être. »', min: 60, once: true, rel: 14, mood: 8, money: -800 },
      bye('« Ne laisse personne te faire un mauvais prix. »'),
    ],
  },
  {
    id: 'komlan',
    name: 'Komlan',
    role: 'Propriétaire à Tokoin',
    site: 'tokoin',
    dx: 0,
    dz: 0,
    shirt: 0x8d5524,
    greet: [
      '« Tu visites, ou tu comptes les fissures pour négocier ? »',
      '« Le courant saute parfois. Je te le dis avant, c’est déjà un geste. »',
      '« Tu paies. Ça se fait rare. Entre à l’ombre. »',
    ],
    lines: [
      { id: 'chambre', label: 'Louer la chambre (4 000 FCFA)', reply: '« Un lit, un ventilateur, la cour. Le loyer est dans la caution, pour cette fois. »', rent: 'chambre', money: -4000, rel: 6, flag: 'talk:komlan' },
      { id: 'salon', label: 'Louer le chambre-salon (12 000)', reply: '« Salon séparé. Tu pourras recevoir sans que tout le quartier soit dans ta marmite. »', rent: 'salon', money: -12000, rel: 4 },
      { id: 'villa', label: 'Viser la villa de Kodjoviakopé (28 000)', reply: '« Si tu as vraiment ça, Mawuli te donnera les clés. Moi je garde Tokoin. »', min: 10, rel: 2 },
      { id: 'chat', label: 'Écouter l’histoire de la cour', reply: 'Son père a planté le manguier. Tu comprends pourquoi il tient aux lieux.', rel: 7, mood: 2 },
      bye('« Pousse la porte, elle ferme mal. »'),
    ],
  },
  {
    id: 'yao',
    name: 'Yao',
    role: 'Maquis de Déckon',
    site: 'deckon',
    dx: 4,
    dz: -6,
    shirt: 0xc4492c,
    greet: [
      '« Tu commandes, ou tu bloques le passage ? »',
      '« Le poulet est prêt. Toi, je ne sais pas encore. »',
      '« Viens derrière. Les bonnes places ne sont pas sur la rue. »',
    ],
    lines: [
      { id: 'warm', label: 'Complimenter la grillade', reply: 'Il hoche la tête, presque souriant. « Reviens quand tu as vraiment faim. »', max: 30, once: true, rel: 10 },
      { id: 'job', label: 'Faire le service', reply: '« Quatre tables. Tu te trompes de plat, tu m’entends. »', rel: 4, job: 'maquis' },
      { id: 'party', label: 'Demander si la cour est libre', reply: '« Amène tes gens, paie tes boissons, et personne ne casse une chaise. »', min: 20, once: true, rel: 8, flag: 'cour-yao' },
      bye('« La rue t’attend. »'),
    ],
  },
  {
    id: 'ama',
    name: 'Ama',
    role: 'Étudiante, université',
    site: 'universite',
    dx: 12,
    dz: 8,
    shirt: 0x314e8a,
    greet: [
      '« Tu es perdu sur le campus, ou tu cherches la salle réseau ? »',
      '« J’ai un partiel et une idée d’appli. Aide-moi à choisir le moins raisonnable. »',
      '« J’ai gardé l’ombre. Le cours peut attendre dix minutes. »',
    ],
    lines: [
      { id: 'warm', label: 'Demander ce qu’elle étudie', reply: '« L’info. Les ordinateurs se plaignent clairement. Les gens, moins. »', max: 40, once: true, rel: 12 },
      { id: 'job', label: 'Prendre un petit contrat', reply: '« Un site pour un maquis. Rien de glamour. Le paiement, lui, l’est un peu. »', rel: 4, job: 'code' },
      { id: 'study', label: 'Réviser cinq minutes', reply: 'Le temps passe sans que tu le voies. Tu repars plus clair.', rel: 8, mood: 3 },
      { id: 'flirt', label: 'Proposer un jus après les cours', reply: 'Elle ferme le cahier. « D’accord. Mais on ne parle pas que d’algorithmes. »', min: 58, once: true, rel: 14, mood: 8 },
      bye('« Le wifi va encore tomber. File. »'),
    ],
  },
  {
    id: 'mawuli',
    name: 'Mawuli',
    role: 'À Kodjoviakopé',
    site: 'kodjo',
    dx: -10,
    dz: 6,
    shirt: 0x24315e,
    greet: [
      '« Si tu vends quelque chose, la villa d’à côté paie mieux. »',
      '« Tu roules, ou tu regardes ceux qui roulent ? »',
      '« J’ai poussé le deadline. Assieds-toi, le ventilateur est honnête. »',
    ],
    lines: [
      { id: 'warm', label: 'Parler du quartier', reply: '« Ici ça sent le sel. C’est pour ça que les loyers ont des ailes. »', max: 40, once: true, rel: 10 },
      { id: 'villa', label: 'Acheter la villa (28 000 FCFA)', reply: '« Les clés sont à toi. N’oublie pas que la mer ronge aussi les peintures. »', rent: 'villa', money: -28000, rel: 6 },
      { id: 'car', label: 'Lui racheter la voiture (22 000)', reply: '« Elle a connu la corniche. Elle en veut encore. »', buy: 'car', money: -22000, rel: 4 },
      bye('« Je pousse un commit. Toi, pousse ta journée. »'),
    ],
  },
  {
    id: 'edem',
    name: 'Edem',
    role: 'Au port',
    site: 'port',
    dx: 16,
    dz: 10,
    shirt: 0x245c73,
    greet: [
      '« Le quai n’est pas une promenade. »',
      '« Tu es encore là. Bon. »',
      '« Si tu cherches du travail sérieux, parle moins et tiens la cadence. »',
    ],
    lines: [
      { id: 'warm', label: 'Saluer sans traîner', reply: 'Il répond d’un signe. C’est déjà beaucoup.', max: 30, once: true, rel: 10 },
      { id: 'eau', label: 'Lui offrir un sachet d’eau', reply: 'Il boit, hoche la tête, et te montre quelle grille évite le chef.', money: -100, rel: 8, mood: 2 },
      { id: 'port', label: 'Demander ce qu’on charge', reply: '« Du ciment, du riz, des histoires. Le port ne dort pas, toi si, j’espère. »', rel: 6 },
      bye('« Fais attention aux camions. »'),
    ],
  },
];

export const FOODS = [
  { id: 'alloco', name: 'Alloco', cost: 500, hunger: 20, mood: 8, blurb: 'Banane plantain frite, piment à côté.' },
  { id: 'akoume', name: 'Akoumé sauce', cost: 600, hunger: 34, mood: 4, blurb: 'La pâte de maïs qui tient au corps.' },
  { id: 'brochettes', name: 'Brochettes', cost: 1200, hunger: 30, mood: 12, blurb: 'Le feu, la viande, la route qui continue.' },
  { id: 'bissap', name: 'Jus de bissap', cost: 300, hunger: 8, mood: 6, blurb: 'Frais, rouge, un peu sucré.' },
] as const;

export const QUESTS: Record<string, { title: string; text: string; site?: string }> = {
  plage: { title: 'La mer', text: 'Parle à Enyonam, les pieds dans le sable.', site: 'plage' },
  course: { title: 'Première course', text: 'Fais une course en zémidjan. Enyonam ou Kossi peuvent te lancer.', site: 'spawn' },
  faim: { title: 'Manger', text: 'Achète alloco, akoumé ou des brochettes à un étal.', site: 'spawn' },
  marche: { title: 'Assigamé', text: 'Va voir Afi au Grand Marché. Un zém va plus vite que les pieds.', site: 'marche' },
  toit: { title: 'Un toit', text: 'Loue une chambre chez Komlan, à Tokoin.', site: 'tokoin' },
  ami: { title: 'Quelqu’un', text: 'Reviens parler. À 35 de lien, la ville te compte parmi les siens.' },
  fete: { title: 'La fête', text: 'Chez toi, lance une fête. Il faut 6 000 FCFA et au moins un proche.', site: 'tokoin' },
};

export const CODE_QUIZ = [
  { prompt: 'Le maquis veut un bouton « réserver ». Tu l’écris en…', options: ['HTML', 'peinture à l’huile', 'morse'], answer: 0 },
  { prompt: 'La page est toute blanche. Tu regardes d’abord…', options: ['la console', 'la météo', 'le ventilateur'], answer: 0 },
  { prompt: 'Le client dit « juste un petit changement ». Ça veut dire…', options: ['prévois du temps', 'cinq secondes', 'c’est gratuit'], answer: 0 },
  { prompt: 'Pour que le site marche sur un téléphone, tu penses…', options: ['à l’écran étroit', 'seulement à l’ordinateur', 'à imprimer'], answer: 0 },
  { prompt: 'Le wifi du campus tombe. Tu…', options: ['sauves ton fichier', 'accuses la mer', 'recommandes le délestage'], answer: 0 },
];

export const MARKET_ITEMS = ['Pagne', 'Alloco', 'Crédit', 'Tomates'];

export function hearts(value: number): string {
  const filled = Math.max(0, Math.min(5, Math.round(value / 20)));
  return '♥'.repeat(filled) + '♡'.repeat(5 - filled);
}

export function greetIndex(rel: number): 0 | 1 | 2 {
  if (rel >= 55) return 2;
  if (rel >= 18) return 1;
  return 0;
}
