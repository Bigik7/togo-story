import type {
  AvatarConfig,
  BackgroundId,
  DistrictId,
  Effect,
  Gender,
  JobId,
  Needs,
} from './types';

export interface District {
  id: DistrictId;
  name: string;
  short: string;
  blurb: string;
  x: number;
  y: number;
  color: string;
}

export const DISTRICTS: readonly District[] = [
  {
    id: 'agoe',
    name: 'Agoè',
    short: 'Agoè',
    blurb: 'Au nord, plaques tournantes des zémidjans et loyers plus doux.',
    x: 200,
    y: 72,
    color: '#e07a2f',
  },
  {
    id: 'universite',
    name: 'Université de Lomé',
    short: 'Université',
    blurb: 'Campus, amphis, et le wifi qui lâche juste avant l’examen.',
    x: 278,
    y: 148,
    color: '#2a4d8f',
  },
  {
    id: 'adidogome',
    name: 'Adidogomé',
    short: 'Adidogomé',
    blurb: 'Quartier en extension : immeubles neufs et motos partout.',
    x: 86,
    y: 158,
    color: '#1f7a4d',
  },
  {
    id: 'tokoin',
    name: 'Tokoin',
    short: 'Tokoin',
    blurb: 'Résidentiel et tranquille, cours intérieures et cahiers de soutien.',
    x: 156,
    y: 236,
    color: '#c4492c',
  },
  {
    id: 'hedzranawoe',
    name: 'Hédzranawoé',
    short: 'Hédzranawoé',
    blurb: 'Commerces, cours et le rythme d’une ville qui travaille.',
    x: 312,
    y: 246,
    color: '#a3206a',
  },
  {
    id: 'nyekonakpoe',
    name: 'Nyékonakpoè',
    short: 'Nyékonakpoè',
    blurb: 'Au centre : salons de coiffure, cours et vie de voisinage.',
    x: 108,
    y: 322,
    color: '#7a4e2d',
  },
  {
    id: 'marche',
    name: 'Grand Marché',
    short: 'Assigamé',
    blurb: 'Assigamé. Pagnes, épices, cris de vendeurs : le cœur battant.',
    x: 214,
    y: 334,
    color: '#d4a017',
  },
  {
    id: 'deckon',
    name: 'Déckon',
    short: 'Déckon',
    blurb: 'Maquis, nuits longues, amis qui arrivent sans prévenir.',
    x: 318,
    y: 400,
    color: '#c43b5a',
  },
  {
    id: 'kodjoviakope',
    name: 'Kodjoviakopé',
    short: 'Kodjoviakopé',
    blurb: 'Villas, brise marine, et ceux qui rentrent de loin.',
    x: 62,
    y: 448,
    color: '#0e7490',
  },
  {
    id: 'be',
    name: 'Bè',
    short: 'Bè',
    blurb: 'Vieux quartier de pêcheurs, entre mer, cours et klaxons.',
    x: 168,
    y: 430,
    color: '#e07a5f',
  },
  {
    id: 'port',
    name: 'Port autonome',
    short: 'Le Port',
    blurb: 'Conteneurs, cornes de brume, et le travail qui commence tôt.',
    x: 108,
    y: 548,
    color: '#245c73',
  },
  {
    id: 'plage',
    name: 'Plage du Mono',
    short: 'La Plage',
    blurb: 'Le boulevard du Mono et le Golfe de Guinée, grand ouvert.',
    x: 250,
    y: 528,
    color: '#3aa0c8',
  },
];

export function districtById(id: DistrictId): District {
  const found = DISTRICTS.find((d) => d.id === id);
  if (!found) throw new Error(`Quartier inconnu : ${id}`);
  return found;
}

export interface BackgroundDef {
  id: BackgroundId;
  titles: Record<Gender, string>;
  text: string;
  money: number;
  district: DistrictId;
  needs: Needs;
  rel: Record<string, number>;
}

export const BACKGROUNDS: Record<BackgroundId, BackgroundDef> = {
  quartier: {
    id: 'quartier',
    titles: {
      femme: 'Enfant du quartier',
      homme: 'Enfant du quartier',
      nonbinaire: 'Enfant du quartier',
    },
    text: 'Tu as grandi entre la mer et les ruelles de Bè. Tu reconnais les zémidjans à leur klaxon.',
    money: 12000,
    district: 'be',
    needs: { energy: 82, hunger: 70, mood: 74, health: 80, reputation: 24 },
    rel: { kossi: 18 },
  },
  etudiant: {
    id: 'etudiant',
    titles: {
      femme: 'Étudiante',
      homme: 'Étudiant',
      nonbinaire: 'Sur le campus',
    },
    text: 'Tu suis des cours à l’Université de Lomé. Le temps et l’argent sont comptés, les idées moins.',
    money: 16000,
    district: 'universite',
    needs: { energy: 74, hunger: 66, mood: 68, health: 82, reputation: 14 },
    rel: { ama: 16 },
  },
  nouveau: {
    id: 'nouveau',
    titles: {
      femme: 'Nouvelle en ville',
      homme: 'Nouveau en ville',
      nonbinaire: 'Arrivée en ville',
    },
    text: 'Tu arrives de l’intérieur. Le Grand Marché t’assourdit, et c’est pour ça que tu es là.',
    money: 22000,
    district: 'marche',
    needs: { energy: 78, hunger: 72, mood: 62, health: 84, reputation: 8 },
    rel: {},
  },
  diaspora: {
    id: 'diaspora',
    titles: {
      femme: 'Retour au pays',
      homme: 'Retour au pays',
      nonbinaire: 'Retour au pays',
    },
    text: 'Tu reviens avec un peu d’économies. Kodjoviakopé te sert de premier point de chute.',
    money: 55000,
    district: 'kodjoviakope',
    needs: { energy: 72, hunger: 76, mood: 66, health: 86, reputation: 12 },
    rel: { mawuli: 10 },
  },
};

export interface JobUnlock {
  /** At least this reputation is enough on its own. 0 means no reputation gate. */
  rep: number;
  backgrounds: BackgroundId[];
  xp: { job: JobId; amount: number }[];
}

export interface JobDef {
  id: JobId;
  names: Record<Gender, string>;
  districts: DistrictId[];
  basePay: number;
  hours: number;
  energy: number;
  hunger: number;
  mood: number;
  rep: number;
  blurb: string;
  unlock: JobUnlock;
}

export const JOBS: Record<JobId, JobDef> = {
  zemidjan: {
    id: 'zemidjan',
    names: {
      femme: 'Conductrice de zémidjan',
      homme: 'Conducteur de zémidjan',
      nonbinaire: 'Zémidjan',
    },
    districts: ['be', 'agoe', 'deckon', 'port'],
    basePay: 4500,
    hours: 4,
    energy: 20,
    hunger: 8,
    mood: 1,
    rep: 1,
    blurb: 'Tu slalomes entre les taxis. Le vent paie mal, les courses un peu mieux.',
    unlock: { rep: 0, backgrounds: [], xp: [] },
  },
  marche: {
    id: 'marche',
    names: {
      femme: 'Vendeuse au Grand Marché',
      homme: 'Vendeur au Grand Marché',
      nonbinaire: 'Vente au Grand Marché',
    },
    districts: ['marche'],
    basePay: 4000,
    hours: 4,
    energy: 16,
    hunger: 8,
    mood: 2,
    rep: 1,
    blurb: 'Crier les prix, plier les pagnes, rendre la monnaie sans te tromper.',
    unlock: { rep: 0, backgrounds: [], xp: [] },
  },
  pagne: {
    id: 'pagne',
    names: {
      femme: 'Revendeuse de pagnes',
      homme: 'Revendeur de pagnes',
      nonbinaire: 'Revente de pagnes',
    },
    districts: ['marche', 'hedzranawoe'],
    basePay: 5600,
    hours: 4,
    energy: 14,
    hunger: 6,
    mood: 3,
    rep: 2,
    blurb: 'Tu connais les motifs qui partent le vendredi. La marge est dans l’œil.',
    unlock: { rep: 12, backgrounds: [], xp: [{ job: 'marche', amount: 14 }] },
  },
  maquis: {
    id: 'maquis',
    names: {
      femme: 'Serveuse de maquis',
      homme: 'Serveur de maquis',
      nonbinaire: 'Service en maquis',
    },
    districts: ['deckon', 'be'],
    basePay: 3800,
    hours: 4,
    energy: 16,
    hunger: 6,
    mood: 8,
    rep: 1,
    blurb: 'Plateaux, brochettes, et les habitués qui t’appellent par ton prénom.',
    unlock: { rep: 0, backgrounds: [], xp: [] },
  },
  soutien: {
    id: 'soutien',
    names: {
      femme: 'Professeure de soutien',
      homme: 'Professeur de soutien',
      nonbinaire: 'Soutien scolaire',
    },
    districts: ['universite', 'tokoin'],
    basePay: 6500,
    hours: 3,
    energy: 12,
    hunger: 5,
    mood: 4,
    rep: 2,
    blurb: 'Maths, français, et des parents qui paient à la fin du mois. Parfois.',
    unlock: { rep: 22, backgrounds: ['etudiant', 'diaspora'], xp: [] },
  },
  freelance: {
    id: 'freelance',
    names: {
      femme: 'Développeuse freelance',
      homme: 'Développeur freelance',
      nonbinaire: 'Dev freelance',
    },
    districts: ['universite', 'kodjoviakope'],
    basePay: 12000,
    hours: 5,
    energy: 16,
    hunger: 6,
    mood: 2,
    rep: 2,
    blurb: 'Sites, bugs, et clients qui écrivent « petit projet simple » à 23 h.',
    unlock: {
      rep: 45,
      backgrounds: ['etudiant', 'diaspora'],
      xp: [{ job: 'soutien', amount: 28 }],
    },
  },
  coiffure: {
    id: 'coiffure',
    names: {
      femme: 'Coiffeuse',
      homme: 'Coiffeur',
      nonbinaire: 'Salon de coiffure',
    },
    districts: ['nyekonakpoe', 'adidogome'],
    basePay: 5500,
    hours: 4,
    energy: 15,
    hunger: 6,
    mood: 6,
    rep: 2,
    blurb: 'Tresses, dégradés, et toutes les nouvelles du quartier en prime.',
    unlock: { rep: 10, backgrounds: ['quartier'], xp: [] },
  },
};

export const LEVELS = [
  { xp: 0, mult: 1 },
  { xp: 40, mult: 1.28 },
  { xp: 100, mult: 1.65 },
] as const;

export function levelIndex(xp: number): number {
  if (xp >= LEVELS[2].xp) return 2;
  if (xp >= LEVELS[1].xp) return 1;
  return 0;
}

export function levelTitle(index: number, gender: Gender): string {
  if (index <= 0) {
    if (gender === 'femme') return 'Débutante';
    return 'Débutant';
  }
  if (index === 1) {
    if (gender === 'femme') return 'Confirmée';
    return 'Confirmé';
  }
  if (gender === 'femme') return 'Réputée';
  return 'Réputé';
}

export interface HousingDef {
  id: string;
  name: string;
  district: DistrictId;
  rent: number;
  deposit: number;
  comfort: number;
  blurb: string;
}

export const HOUSING: readonly HousingDef[] = [
  {
    id: 'chambre-agoe',
    name: 'Chambre simple',
    district: 'agoe',
    rent: 7000,
    deposit: 7000,
    comfort: 44,
    blurb: 'Un lit, un ventilateur, les zémidjans dès l’aube.',
  },
  {
    id: 'cite-u',
    name: 'Chambre en cité',
    district: 'universite',
    rent: 5000,
    deposit: 5000,
    comfort: 38,
    blurb: 'Petite, bruyante les soirs d’examens, parfaite pour réviser.',
  },
  {
    id: 'salon-tokoin',
    name: 'Chambre-salon',
    district: 'tokoin',
    rent: 14000,
    deposit: 14000,
    comfort: 60,
    blurb: 'Salon séparé, courant parfois capricieux, cour calme.',
  },
  {
    id: 'salon-adidogome',
    name: 'Chambre-salon neuve',
    district: 'adidogome',
    rent: 16000,
    deposit: 16000,
    comfort: 64,
    blurb: 'Immeuble récent, un peu loin du centre, eau qui coule.',
  },
  {
    id: 'appart-hedz',
    name: 'Appartement',
    district: 'hedzranawoe',
    rent: 22000,
    deposit: 22000,
    comfort: 72,
    blurb: 'Deux pièces et un balcon d’où l’on voit le va-et-vient.',
  },
  {
    id: 'appart-deckon',
    name: 'Appartement vivant',
    district: 'deckon',
    rent: 20000,
    deposit: 20000,
    comfort: 66,
    blurb: 'Près des maquis. Tu dors tard, tu vis tard.',
  },
  {
    id: 'villa-kodjo',
    name: 'Villa avec cour',
    district: 'kodjoviakope',
    rent: 45000,
    deposit: 45000,
    comfort: 90,
    blurb: 'Cour, climatiseur, à deux pas de la mer.',
  },
];

export const COUSIN_HOME = {
  id: 'cousin',
  name: 'Chez le cousin',
  rent: 0,
  deposit: 0,
  comfort: 30,
  blurb: 'Un matelas dans le salon. Gratuit. Le dessin animé du voisin à fond.',
};

export interface MealDef {
  id: string;
  name: string;
  price: number;
  hunger: number;
  mood: number;
  energy: number;
  minutes: number;
  districts: DistrictId[] | 'all';
  blurb: string;
}

export const MEALS: readonly MealDef[] = [
  {
    id: 'bissap',
    name: 'Jus de bissap',
    price: 300,
    hunger: 6,
    mood: 5,
    energy: 4,
    minutes: 20,
    districts: 'all',
    blurb: 'Frais, rouge, un peu sucré. Ça remet la journée d’aplomb.',
  },
  {
    id: 'akoume',
    name: 'Akoumé sauce',
    price: 500,
    hunger: 34,
    mood: 4,
    energy: 2,
    minutes: 45,
    districts: ['be', 'marche', 'deckon', 'agoe', 'tokoin', 'adidogome', 'hedzranawoe', 'nyekonakpoe', 'port'],
    blurb: 'La pâte de maïs et une sauce qui tient au corps.',
  },
  {
    id: 'pate',
    name: 'Pâte sauce arachide',
    price: 700,
    hunger: 36,
    mood: 6,
    energy: 2,
    minutes: 50,
    districts: ['marche', 'be', 'tokoin', 'adidogome', 'hedzranawoe', 'agoe'],
    blurb: 'Tu mangeras avec la main, comme il faut.',
  },
  {
    id: 'riz',
    name: 'Riz gras',
    price: 800,
    hunger: 32,
    mood: 4,
    energy: 1,
    minutes: 40,
    districts: ['universite', 'tokoin', 'marche', 'hedzranawoe', 'kodjoviakope'],
    blurb: 'Riz, légumes, et un peu de viande si la marmite est généreuse.',
  },
  {
    id: 'alloco',
    name: 'Alloco',
    price: 500,
    hunger: 18,
    mood: 8,
    energy: 1,
    minutes: 30,
    districts: ['marche', 'plage', 'be', 'deckon', 'kodjoviakope'],
    blurb: 'Banane plantain frite, piment à côté, rien à ajouter.',
  },
  {
    id: 'brochettes',
    name: 'Brochettes',
    price: 1200,
    hunger: 28,
    mood: 10,
    energy: 0,
    minutes: 50,
    districts: ['deckon', 'be', 'plage', 'nyekonakpoe'],
    blurb: 'Le feu, la viande, la nuit qui commence.',
  },
  {
    id: 'fufu',
    name: 'Fufu sauce',
    price: 1500,
    hunger: 42,
    mood: 8,
    energy: 1,
    minutes: 55,
    districts: ['deckon', 'be', 'kodjoviakope', 'plage'],
    blurb: 'Lourd, doux, exactement ce qu’il faut après une longue course.',
  },
  {
    id: 'poisson',
    name: 'Poisson braisé',
    price: 2500,
    hunger: 40,
    mood: 14,
    energy: 2,
    minutes: 70,
    districts: ['plage', 'kodjoviakope', 'port', 'be'],
    blurb: 'Tiré du feu, avec de l’attiéké ou du pain, face à la mer.',
  },
];

export interface ActivityDef {
  id: 'maquis' | 'plage' | 'balade';
  label: string;
  blurb: string;
  districts: DistrictId[] | 'all';
  cost: number;
  minutes: number;
  energy: number;
  hunger: number;
  mood: number;
  health: number;
}

export const ACTIVITIES: Record<ActivityDef['id'], ActivityDef> = {
  balade: {
    id: 'balade',
    label: 'Flâner',
    blurb: 'Tu marches sans but et tu laisses la ville parler.',
    districts: 'all',
    cost: 0,
    minutes: 60,
    energy: -6,
    hunger: -4,
    mood: 8,
    health: 1,
  },
  maquis: {
    id: 'maquis',
    label: 'Sortir au maquis',
    blurb: 'Musique, rires, et les nouvelles qui circulent plus vite que les plats.',
    districts: ['deckon', 'be', 'nyekonakpoe'],
    cost: 1800,
    minutes: 120,
    energy: -8,
    hunger: -4,
    mood: 16,
    health: 0,
  },
  plage: {
    id: 'plage',
    label: 'Aller à la plage',
    blurb: 'Le vent du Golfe remet les idées en place.',
    districts: ['plage', 'kodjoviakope', 'be'],
    cost: 0,
    minutes: 120,
    energy: -6,
    hunger: -4,
    mood: 18,
    health: 3,
  },
};

export const PARTY_COST = 12000;
export const PARTY_SPOTS: readonly DistrictId[] = ['deckon', 'plage', 'be', 'marche', 'kodjoviakope'];

export interface NpcChoice {
  id: string;
  label: string;
  reply: string;
  minRel: number;
  maxRel?: number;
  once?: boolean;
  flirt?: boolean;
  effects: Effect;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  district: DistrictId;
  gender: 'femme' | 'homme';
  blurb: string;
  avatar: AvatarConfig;
  greet: { low: string; mid: string; high: string; couple: string };
  choices: NpcChoice[];
}

const bye = (reply: string): NpcChoice => ({
  id: 'bye',
  label: 'À bientôt',
  reply,
  minRel: 0,
  effects: {},
});

export const NPCS: readonly NpcDef[] = [
  {
    id: 'kossi',
    name: 'Kossi',
    role: 'Conducteur de zémidjan',
    district: 'be',
    gender: 'homme',
    blurb: 'Il rit plus fort que son moteur. Il connaît chaque nid-de-poule de Bè.',
    avatar: { skin: 3, hair: 'court', hairColor: 0, top: 'soleil', accessory: 'casquette' },
    greet: {
      low: '« Tu cherches une course, ou tu regardes les motos passer ? »',
      mid: '« Monte, on fait le tour. Enfin, si tu paies le carburant en histoires. »',
      high: '« Mon ami ! La ville est calme aujourd’hui. Méfie-toi, ça ne dure pas. »',
      couple: '« Te voilà. J’ai gardé le casque propre, c’est dire. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Tu es de Bè depuis toujours ?',
        reply: '« Né ici, élevé ici. La mer me doit encore de l’argent. » Il te tape l’épaule.',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 14, mood: 2, tone: 'social' },
      },
      {
        id: 'story',
        label: 'Raconte une course folle',
        reply: 'Il décrit un client pressé, un chien, et un virage à Kodjoviakopé. Tu ris pour de vrai.',
        minRel: 0,
        effects: { rel: 8, mood: 4, tone: 'social' },
      },
      {
        id: 'clients',
        label: 'Présente-moi des clients réguliers',
        reply: '« Demain, le marché ouvre tôt. Dis que tu viens de ma part. » Il te glisse un billet d’avance.',
        minRel: 35,
        once: true,
        effects: { rel: 6, money: 1500, reputation: 2, tone: 'good', log: 'Kossi te passe des clients.' },
      },
      {
        id: 'flirt',
        label: 'Proposer une balade au bord de l’eau',
        reply: 'Il coupe le moteur. « Sans compteur, alors. Juste la mer. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 12, money: -2000, date: true, tone: 'social' },
      },
      bye('« Je reste là. Klaxonne si tu passes. »'),
    ],
  },
  {
    id: 'afi',
    name: 'Afi',
    role: 'Vendeuse de pagnes',
    district: 'marche',
    gender: 'femme',
    blurb: 'Elle plie le wax plus vite qu’on ne discute le prix. Son œil ne se trompe pas.',
    avatar: { skin: 2, hair: 'foulard', hairColor: 1, top: 'geometrique', accessory: 'creoles' },
    greet: {
      low: '« Tu touches avec les yeux, pas avec les mains. Tu cherches quoi ? »',
      mid: '« Toi encore. J’ai un motif qui t’ira, mais tu vas faire semblant de réfléchir. »',
      high: '« Assieds-toi derrière l’étal. Les curieux n’ont pas besoin de tout entendre. »',
      couple: '« J’ai gardé le bleu. Pas pour vendre. Pour toi. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Saluer et demander d’où viennent les tissus',
        reply: '« De partout, et de Lomé quand même. Le motif voyage, le goût reste. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 14, mood: 2, tone: 'social' },
      },
      {
        id: 'deal',
        label: 'Demander un bon plan, sans forcer',
        reply: 'Elle baisse la voix. « Si tu reviens tôt, il y a un lot mal étiqueté. »',
        minRel: 15,
        once: true,
        effects: {
          rel: 8,
          flag: 'stock',
          marketDeal: true,
          tone: 'good',
          log: 'Afi te glisse un bon plan de pagnes. Les prix du coin baissent un moment.',
        },
      },
      {
        id: 'chat',
        label: 'Parler des clientes du matin',
        reply: 'Vous riez d’une tante qui voulait « quelque chose de simple » en dix couleurs.',
        minRel: 0,
        effects: { rel: 7, mood: 3, tone: 'social' },
      },
      {
        id: 'flirt',
        label: 'L’inviter à fermer l’étal plus tôt',
        reply: '« Le marché ne ferme pas pour un regard. Mais pour un jus, peut-être. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 10, money: -1500, date: true, tone: 'social' },
      },
      bye('« Va. Et ne laisse personne te faire un mauvais prix. »'),
    ],
  },
  {
    id: 'ama',
    name: 'Ama',
    role: 'Étudiante en info',
    district: 'universite',
    gender: 'femme',
    blurb: 'Elle révise sous les manguiers et débogue comme on discute.',
    avatar: { skin: 1, hair: 'tresses', hairColor: 0, top: 'indigo', accessory: 'lunettes' },
    greet: {
      low: '« Tu es perdu sur le campus, ou tu cherches la salle réseau ? »',
      mid: '« J’ai un partiel et trois idées d’appli. Aide-moi à choisir le moins raisonnable. »',
      high: '« J’ai gardé une place à l’ombre. Le cours peut attendre dix minutes. »',
      couple: '« J’ai poussé mon devoir pour te voir. Ne le dis pas à la prof. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Demander ce qu’elle étudie',
        reply: '« L’info, parce que les ordinateurs se plaignent clairement. Les gens, moins. »',
        minRel: 0,
        maxRel: 40,
        once: true,
        effects: { rel: 14, mood: 2, tone: 'social' },
      },
      {
        id: 'study',
        label: 'Réviser un peu avec elle',
        reply: 'Une heure passe sans que tu voies l’heure. Tu repars plus clair.',
        minRel: 10,
        effects: { rel: 8, mood: 3, energy: -4, tone: 'social' },
      },
      {
        id: 'gig',
        label: 'Parler d’un petit contrat freelance',
        reply: '« Si tu codes proprement, je te présente mon oncle. Il paie, lui. »',
        minRel: 35,
        once: true,
        effects: { rel: 6, money: 2500, reputation: 2, tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'Proposer un jus après les cours',
        reply: 'Elle ferme le cahier. « D’accord. Mais on ne parle pas d’algorithmes. Enfin, pas tout le temps. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 12, money: -800, date: true, tone: 'social' },
      },
      bye('« File. Le réseau de la bibliothèque ne va pas se réparer tout seul. »'),
    ],
  },
  {
    id: 'yao',
    name: 'Yao',
    role: 'Patron de maquis',
    district: 'deckon',
    gender: 'homme',
    blurb: 'Sa voix porte plus loin que la sono. Il sert d’abord, il juge ensuite.',
    avatar: { skin: 4, hair: 'rase', hairColor: 0, top: 'laterite', accessory: 'aucun' },
    greet: {
      low: '« Tu commandes, ou tu bloques le passage ? »',
      mid: '« Le poulet est prêt. Toi, je ne sais pas encore. »',
      high: '« Viens derrière. Les bonnes places ne sont pas sur la rue. »',
      couple: '« J’ai baissé la musique. Un peu. C’est déjà beaucoup. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Complimenter la grillade, sincèrement',
        reply: 'Il hoche la tête, presque souriant. « Reviens quand tu as vraiment faim. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 12, mood: 3, tone: 'social' },
      },
      {
        id: 'help',
        label: 'Proposer un coup de main au service',
        reply: 'Tu portes deux plateaux. Il te glisse un pourboire sans commentaire.',
        minRel: 15,
        effects: { rel: 8, money: 800, energy: -6, mood: 2, tone: 'social' },
      },
      {
        id: 'party',
        label: 'Lui demander si la cour est libre un soir',
        reply: '« Amène tes gens, paie tes boissons, et personne ne casse une chaise. »',
        minRel: 35,
        once: true,
        effects: { rel: 8, reputation: 2, flag: 'cour-yao', tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'Rester après la fermeture',
        reply: 'Les chaises sont sur les tables. Il te sert un dernier verre, sans le compter.',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 10, money: -1000, date: true, tone: 'social' },
      },
      bye('« La rue t’attend. Moi aussi, si tu as soif. »'),
    ],
  },
  {
    id: 'selom',
    name: 'Sélom',
    role: 'Coiffeur',
    district: 'nyekonakpoe',
    gender: 'homme',
    blurb: 'Le salon est petit, les miroirs grands, et Sélom sait tout avant la radio.',
    avatar: { skin: 2, hair: 'boucles', hairColor: 2, top: 'ocean', accessory: 'perles' },
    greet: {
      low: '« Assieds-toi ou parle, mais ne reste pas dans le miroir des autres. »',
      mid: '« J’ai une histoire, et elle te concerne peut-être. Ou ton voisin. »',
      high: '« Ferme la porte. Ce que je vais dire ne sort pas avec les cheveux par terre. »',
      couple: '« J’ai annulé un client. Ne prends pas l’habitude, prends juste le fauteuil. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Demander depuis quand le salon existe',
        reply: '« Depuis que ma tante m’a laissé les ciseaux. Le quartier a changé, pas les secrets. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 12, mood: 2, tone: 'social' },
      },
      {
        id: 'rumor',
        label: 'Écouter les nouvelles du coin',
        reply: 'Tu repars avec deux rumeurs utiles et une coupe que tu n’avais pas prévue.',
        minRel: 15,
        effects: { rel: 7, mood: 4, reputation: 1, money: -500, tone: 'social' },
      },
      {
        id: 'job',
        label: 'Demander s’il cherche une paire de mains',
        reply: '« Si tu sais balayer sans écouter trop fort, on verra. » Il te fait un signe entendu.',
        minRel: 20,
        once: true,
        effects: { rel: 8, reputation: 3, tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'Proposer de fermer tôt et marcher',
        reply: 'Il range les peignes plus lentement que d’habitude. « Nyékonakpoè est joli le soir. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 11, money: -500, date: true, tone: 'social' },
      },
      bye('« Reviens avant que la ville te décoiffe. »'),
    ],
  },
  {
    id: 'mawuli',
    name: 'Mawuli',
    role: 'Développeur',
    district: 'kodjoviakope',
    gender: 'homme',
    blurb: 'Il travaille face à la mer et fait semblant que le wifi y est meilleur.',
    avatar: { skin: 2, hair: 'court', hairColor: 1, top: 'indigo', accessory: 'lunettes' },
    greet: {
      low: '« Si tu vends quelque chose, la villa d’à côté paie mieux. »',
      mid: '« Tu codes, ou tu regardes les gens qui codent ? Les deux se ressemblent. »',
      high: '« J’ai poussé le deadline. Assieds-toi, le ventilateur est honnête. »',
      couple: '« J’ai fermé l’ordi. C’est rare. Note-le. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Parler du retour au pays, sans jugement',
        reply: 'Il reste silencieux une seconde. « On revient, et la ville a continué sans nous. C’est normal. »',
        minRel: 0,
        maxRel: 40,
        once: true,
        effects: { rel: 14, mood: 2, tone: 'social' },
      },
      {
        id: 'code',
        label: 'Relire un bout de son projet',
        reply: 'Tu trouves un bug bête. Il grogne, puis te remercie comme il faut.',
        minRel: 15,
        effects: { rel: 8, mood: 3, reputation: 1, tone: 'social' },
      },
      {
        id: 'client',
        label: 'Demander s’il peut partager un client',
        reply: '« Un site de maquis. Rien de glamour. Le paiement, lui, l’est. »',
        minRel: 35,
        once: true,
        effects: { rel: 6, money: 4000, reputation: 2, tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'Proposer une marche sur le boulevard',
        reply: '« Sans ordinateur. Marché conclu. » Le vent fait le reste.',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 10, date: true, tone: 'social' },
      },
      bye('« Je pousse un commit. Toi, pousse ta journée. »'),
    ],
  },
  {
    id: 'enyonam',
    name: 'Enyonam',
    role: 'Artiste',
    district: 'plage',
    gender: 'femme',
    blurb: 'Elle dessine le Golfe et vend les croquis avant que le vent les prenne.',
    avatar: { skin: 1, hair: 'boucles', hairColor: 4, top: 'ocean', accessory: 'perles' },
    greet: {
      low: '« Si tu poses, je te dessine. Si tu parles, je te dessine quand même. »',
      mid: '« Le ciel est trop propre aujourd’hui. Il manque un nuage, ou une histoire. »',
      high: '« J’ai gardé le banc à l’ombre. Les touristes peuvent rester au soleil. »',
      couple: '« Je n’ai rien dessiné de toi. Je préfère te regarder en vrai. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Regarder ses dessins sans marchander',
        reply: '« Merci. La plupart des gens demandent le prix avant de voir la mer. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 14, mood: 4, tone: 'social' },
      },
      {
        id: 'sit',
        label: 'S’asseoir et regarder les pirogues',
        reply: 'Vous ne dites presque rien. Le moral revient avec la marée.',
        minRel: 0,
        effects: { rel: 8, mood: 8, tone: 'social' },
      },
      {
        id: 'buy',
        label: 'Acheter un petit croquis',
        reply: 'Elle signe au dos ton prénom, mal orthographié, et ça te plaît.',
        minRel: 15,
        once: true,
        effects: { rel: 8, money: -2000, mood: 6, tone: 'social' },
      },
      {
        id: 'flirt',
        label: 'Rester jusqu’au coucher du soleil',
        reply: '« Alors ne parle pas trop. Le ciel fait déjà le discours. » Elle se rapproche.',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 16, mood: 14, date: true, tone: 'social' },
      },
      bye('« Le vent gardera ta place. Moi aussi, un moment. »'),
    ],
  },
  {
    id: 'akoua',
    name: 'Akoua',
    role: 'Voisine',
    district: 'adidogome',
    gender: 'femme',
    blurb: 'Elle connaît chaque famille de l’immeuble et la vraie heure du délestage.',
    avatar: { skin: 3, hair: 'tresses', hairColor: 1, top: 'palmier', accessory: 'creoles' },
    greet: {
      low: '« Tu es nouveau dans l’escalier, ou tu cherches quelqu’un ? »',
      mid: '« J’ai du riz en trop. Ne fais pas semblant de ne pas avoir faim. »',
      high: '« Entre. Les chaussures restent dehors, les soucis aussi si tu peux. »',
      couple: '« J’ai cuisiné pour deux. C’était prévu, ne discute pas. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Te présenter correctement',
        reply: '« Bon. Si tu fais du bruit après 22 h, on en reparle. Sinon, bienvenue. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 14, mood: 3, reputation: 1, tone: 'social' },
      },
      {
        id: 'food',
        label: 'Accepter une assiette',
        reply: 'La sauce est meilleure que tout ce que tu paies en ville. Elle refuse l’argent, puis accepte la moitié.',
        minRel: 15,
        effects: { rel: 8, hunger: 20, mood: 6, money: -400, tone: 'social' },
      },
      {
        id: 'help',
        label: 'L’aider à monter des courses',
        reply: 'Quatre étages. Elle te doit un service, et elle s’en souvient.',
        minRel: 10,
        effects: { rel: 8, energy: -6, reputation: 1, tone: 'social' },
      },
      {
        id: 'flirt',
        label: 'Proposer de cuisiner ensemble dimanche',
        reply: '« Dimanche, d’accord. Tu coupes les oignons, je décide du reste. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 10, date: true, tone: 'social' },
      },
      bye('« Ferme la porte du bas, les enfants oublient toujours. »'),
    ],
  },
  {
    id: 'komlan',
    name: 'Komlan',
    role: 'Propriétaire',
    district: 'tokoin',
    gender: 'homme',
    blurb: 'Il parle loyer sans élever la voix. C’est précisément ce qui inquiète.',
    avatar: { skin: 4, hair: 'court', hairColor: 5, top: 'laterite', accessory: 'lunettes' },
    greet: {
      low: '« Tu visites, ou tu comptes les fissures pour négocier ? »',
      mid: '« Le courant saute le jeudi. Je te le dis avant, c’est déjà un geste. »',
      high: '« Tu paies à l’heure. Ça se fait rare. Assieds-toi à l’ombre. »',
      couple: '« Le loyer n’a pas de cœur. Moi, je m’en tiens au loyer. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Demander des nouvelles de la cour',
        reply: '« Calme, si chacun paie. Les manguiers, eux, ne doivent rien. »',
        minRel: 0,
        maxRel: 50,
        once: true,
        effects: { rel: 10, tone: 'social' },
      },
      {
        id: 'deal',
        label: 'Parler franchement du prix',
        reply: '« Je ne baisse pas. Mais je ne te chasse pas au premier retard d’un jour. »',
        minRel: 15,
        once: true,
        effects: { rel: 8, reputation: 1, flag: 'grace-komlan', tone: 'info' },
      },
      {
        id: 'chat',
        label: 'Écouter l’histoire de la maison',
        reply: 'Son père a construit la cour. Tu comprends pourquoi il tient aux délais.',
        minRel: 20,
        effects: { rel: 6, mood: 2, tone: 'social' },
      },
      bye('« La porte ferme mal. Pousse fort, et paie à temps. »'),
    ],
  },
  {
    id: 'edem',
    name: 'Edem',
    role: 'Docker au port',
    district: 'port',
    gender: 'homme',
    blurb: 'Peu de mots. Des épaules qui ont vu plus de conteneurs que de discours.',
    avatar: { skin: 5, hair: 'rase', hairColor: 0, top: 'palmier', accessory: 'aucun' },
    greet: {
      low: '« Le quai n’est pas une promenade. »',
      mid: '« Tu es encore là. Bon. Le café est amer, comme le quart de nuit. »',
      high: '« Si tu cherches du travail sérieux, parle moins et tiens la cadence. »',
      couple: '« Je n’ai pas le temps pour les grandes phrases. Mais je suis là. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Saluer sans traîner',
        reply: 'Il répond d’un signe. C’est déjà beaucoup.',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 12, tone: 'social' },
      },
      {
        id: 'shift',
        label: 'Demander comment se passe le quart',
        reply: '« Chaud. Bruyant. Payé. » Puis, plus bas : « Ramène de l’eau si tu reviens. »',
        minRel: 12,
        effects: { rel: 7, mood: 2, tone: 'social' },
      },
      {
        id: 'tip',
        label: 'Lui offrir un sachet d’eau',
        reply: 'Il boit, hoche la tête, et te dit quelle grille évite le chef trop pressé.',
        minRel: 15,
        effects: { rel: 8, money: -100, reputation: 1, tone: 'social' },
      },
      bye('« Fais attention aux camions. »'),
    ],
  },
  {
    id: 'sena',
    name: 'Sena',
    role: 'Commerçante',
    district: 'hedzranawoe',
    gender: 'femme',
    blurb: 'Elle tient deux étals et un carnet où rien ne se perd.',
    avatar: { skin: 3, hair: 'afro', hairColor: 2, top: 'soleil', accessory: 'creoles' },
    greet: {
      low: '« Si tu n’achètes pas, dis-le. Mon temps a un prix, lui aussi. »',
      mid: '« Tu as l’œil. Pas encore le carnet, mais l’œil. »',
      high: '« Viens compter avec moi. Les chiffres aiment la compagnie honnête. »',
      couple: '« J’ai fermé cinq minutes plus tôt. C’est mon plus beau compliment. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Demander comment elle a commencé',
        reply: '« Un carton, un parasol, et une tante qui ne faisait pas crédit. J’ai suivi la tante. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 12, mood: 2, tone: 'social' },
      },
      {
        id: 'advice',
        label: 'Demander conseil pour revendre',
        reply: '« Achète moins, connais mieux. Et ne mens jamais sur un défaut du tissu. »',
        minRel: 15,
        effects: { rel: 8, reputation: 1, tone: 'social' },
      },
      {
        id: 'lot',
        label: 'Lui proposer un lot de pagnes',
        reply: 'Elle feuillette le carnet. « J’en prends la moitié. Le reste, tu le places toi-même. »',
        minRel: 35,
        once: true,
        effects: { rel: 6, money: 3000, tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'L’inviter après la fermeture des comptes',
        reply: '« Après les comptes. Pas avant. Tu apprendras la patience, c’est utile. »',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 8, money: -1200, date: true, tone: 'social' },
      },
      bye('« Reviens avec des chiffres, pas avec des promesses. »'),
    ],
  },
  {
    id: 'koffi',
    name: 'Koffi',
    role: 'Mécanicien moto',
    district: 'agoe',
    gender: 'homme',
    blurb: 'Ses mains sont noires de graisse et son diagnostic est rarement faux.',
    avatar: { skin: 4, hair: 'court', hairColor: 0, top: 'geometrique', accessory: 'aucun' },
    greet: {
      low: '« Si ta moto tousse, pose-la. Si c’est toi qui tousses, ce n’est pas mon métier. »',
      mid: '« Agoè use les freins. Les gens aussi, parfois. »',
      high: '« J’ai une bouteille d’eau fraîche. Ne touche à rien avec les mains propres. »',
      couple: '« J’ai lavé les mains. Deux fois. Tu peux approcher. »',
    },
    choices: [
      {
        id: 'warm',
        label: 'Lui demander le secret d’une bonne moto',
        reply: '« L’huile, et un conducteur qui n’a pas honte de rouler doucement sous la pluie. »',
        minRel: 0,
        maxRel: 34,
        once: true,
        effects: { rel: 12, mood: 2, tone: 'social' },
      },
      {
        id: 'help',
        label: 'Tenir une clé, apprendre un geste',
        reply: 'Tu ressors graissé et un peu plus fier. Il te doit un réglage.',
        minRel: 10,
        effects: { rel: 8, energy: -5, reputation: 1, tone: 'social' },
      },
      {
        id: 'tip',
        label: 'Demander les coins où les courses paient',
        reply: '« Le port à l’aube, le campus à la sortie des cours. Et jamais sans casque. »',
        minRel: 30,
        once: true,
        effects: { rel: 6, money: 1000, tone: 'good' },
      },
      {
        id: 'flirt',
        label: 'Proposer un jus quand l’atelier ferme',
        reply: 'Il regarde l’heure sur une moto. « Quand celle-ci démarre, je te suis. » Elle démarre.',
        minRel: 60,
        once: true,
        flirt: true,
        effects: { rel: 14, mood: 10, money: -600, date: true, tone: 'social' },
      },
      bye('« Klaxonne deux fois si c’est moi que tu cherches. »'),
    ],
  },
];

export function npcById(id: string): NpcDef | undefined {
  return NPCS.find((npc) => npc.id === id);
}

export interface EventTemplate {
  id: string;
  title: string;
  text: string;
  weight: number;
  when: (ctx: { hour: number; weather: 'soleil' | 'pluie' | 'chaleur'; district: DistrictId; flags: Record<string, boolean>; job: JobId | null }) => boolean;
  choices: {
    id: string;
    label: string;
    detail: string;
    effects: Effect;
  }[];
}

export const EVENTS: readonly EventTemplate[] = [
  {
    id: 'pluie',
    title: 'La pluie tombe',
    text: 'Le ciel de Lomé se décide d’un coup. Les zémidjans ralentissent, les bâches sortent, et la ville sent la terre chaude.',
    weight: 3,
    when: ({ weather }) => weather !== 'pluie',
    choices: [
      {
        id: 'courir',
        label: 'Courir s’abriter',
        detail: 'Tu arrives trempé, mais à l’abri. La pluie va durer un moment.',
        effects: { mood: -2, energy: -4, weather: 'pluie', tone: 'info' },
      },
      {
        id: 'profiter',
        label: 'Rester sous l’averse une minute',
        detail: 'C’est frais. Tes chaussures s’en souviendront.',
        effects: { mood: 4, health: 1, weather: 'pluie', tone: 'info' },
      },
    ],
  },
  {
    id: 'chaleur',
    title: 'Le soleil tape',
    text: 'L’après-midi colle à la peau. Même l’ombre semble fatiguée.',
    weight: 3,
    when: ({ hour, weather }) => hour >= 11 && hour <= 16 && weather === 'soleil',
    choices: [
      {
        id: 'sachet',
        label: 'Acheter un sachet d’eau (100 FCFA)',
        detail: 'L’eau est fraîche. Tu reprends tes esprits.',
        effects: { money: -100, energy: 6, mood: 4, hunger: 2, weather: 'chaleur', tone: 'good' },
      },
      {
        id: 'supporter',
        label: 'Supporter',
        detail: 'Tu continues, un peu plus lentement.',
        effects: { energy: -6, mood: -3, weather: 'chaleur', tone: 'bad' },
      },
    ],
  },
  {
    id: 'delestage',
    title: 'Coupure de courant',
    text: 'Les ventilateurs s’arrêtent ensemble. Quelqu’un, quelque part, dit « encore » sans surprise.',
    weight: 2,
    when: ({ hour }) => hour >= 19 || hour < 5,
    choices: [
      {
        id: 'lampe',
        label: 'Allumer la lampe du téléphone',
        detail: 'La nuit devient petite. Le délestage, lui, reste.',
        effects: { mood: -4, powerCut: true, tone: 'bad' },
      },
      {
        id: 'dehors',
        label: 'Sortir prendre l’air',
        detail: 'La rue est plus vivante que la maison noire.',
        effects: { mood: 2, energy: -3, powerCut: true, tone: 'info' },
      },
    ],
  },
  {
    id: 'bonplan',
    title: 'Bon plan au marché',
    text: 'Un lot de pagnes a été mal compté. Afi n’est pas loin, et le vendeur veut s’en débarrasser avant ce soir.',
    weight: 2,
    when: ({ district, flags }) =>
      (district === 'marche' || district === 'hedzranawoe') && !flags.stock,
    choices: [
      {
        id: 'acheter',
        label: 'Acheter le lot (2 500 FCFA)',
        detail: 'Tu pourras le revendre à Assigamé ou à Hédzranawoé.',
        effects: { money: -2500, flag: 'stock', tone: 'good', log: 'Tu tiens un lot de pagnes à revendre.' },
      },
      {
        id: 'laisser',
        label: 'Laisser passer',
        detail: 'Tu gardes ton argent. Le marché ne manque pas d’occasions.',
        effects: { mood: 1, tone: 'info' },
      },
    ],
  },
  {
    id: 'client',
    title: 'Client généreux',
    text: 'Quelqu’un est pressé, content, ou simplement de bonne humeur. Le pourboire dépasse l’habitude.',
    weight: 2,
    when: ({ job }) => job === 'zemidjan' || job === 'marche' || job === 'maquis' || job === 'pagne',
    choices: [
      {
        id: 'merci',
        label: 'Remercier et ranger le billet',
        detail: 'La journée se retourne.',
        effects: { money: 2000, reputation: 1, mood: 4, tone: 'good' },
      },
    ],
  },
  {
    id: 'fete',
    title: 'Fête de rue',
    text: 'Une sono, des chaises sorties, et un mariage ou un baptême : la rue a décidé de danser.',
    weight: 2,
    when: ({ hour }) => hour >= 16,
    choices: [
      {
        id: 'danser',
        label: 'Danser un peu',
        detail: 'Tu oublies l’heure. Le moral aussi.',
        effects: { mood: 12, energy: -6, reputation: 1, tone: 'good' },
      },
      {
        id: 'regarder',
        label: 'Regarder depuis le bord',
        detail: 'La musique te suit encore deux rues plus loin.',
        effects: { mood: 5, tone: 'info' },
      },
    ],
  },
  {
    id: 'trouvaille',
    title: 'Un billet par terre',
    text: 'Un billet de 2 000 FCFA tremble près du caniveau. Personne ne se retourne.',
    weight: 2,
    when: () => true,
    choices: [
      {
        id: 'garder',
        label: 'Le garder',
        detail: 'Personne ne réclame. Ta réputation, si, un petit peu.',
        effects: { money: 2000, reputation: -2, mood: 1, tone: 'info' },
      },
      {
        id: 'demander',
        label: 'Demander autour de toi',
        detail: 'Une vendeuse te remercie. Le billet n’était pas à toi, et ça se sait.',
        effects: { reputation: 4, mood: 6, tone: 'good' },
      },
    ],
  },
  {
    id: 'cousin',
    title: 'Le cousin appelle',
    text: '« La sauce est prête, mais le gaz est fini. Tu peux envoyer un peu ? »',
    weight: 2,
    when: ({ flags }) => !flags['cousin-aide'],
    choices: [
      {
        id: 'envoyer',
        label: 'Envoyer 2 000 FCFA',
        detail: 'Il te bénit au téléphone, un peu trop longtemps.',
        effects: { money: -2000, mood: 5, reputation: 1, flag: 'cousin-aide', tone: 'good' },
      },
      {
        id: 'non',
        label: 'Pas aujourd’hui',
        detail: 'Il comprend. Toi, un peu moins.',
        effects: { mood: -3, flag: 'cousin-aide', tone: 'bad' },
      },
    ],
  },
];

export const TUTORIAL: readonly { title: string; text: string }[] = [
  {
    title: 'Akwaba',
    text: 'Bienvenue à Lomé. Ici tu gères ton temps, tes francs CFA, et les gens que tu croises. Rien ne se passe tout seul : chaque geste avance l’horloge.',
  },
  {
    title: 'La carte',
    text: 'Chaque point est un vrai quartier. Touche-le, puis choisis à pied, en zémidjan ou en taxi. Sur ordinateur, les flèches changent de quartier et Entrée part en zém.',
  },
  {
    title: 'Tes besoins',
    text: 'Énergie, faim, humeur, santé, réputation. Mange, dors, sors. Si tu ignores ton ventre, la santé suit.',
  },
  {
    title: 'Le travail',
    text: 'Postule dans le quartier, puis fais un service. L’expérience mène à une promotion et à de meilleurs métiers.',
  },
  {
    title: 'Les gens',
    text: 'Parle, reviens, deviens proche. Un rendez-vous se mérite. Les fêtes et le loyer aussi : surveille le jour.',
  },
];

export const SKINS = ['#f3c7a4', '#e0ac78', '#c68642', '#8d5524', '#5c3317', '#3d2414'] as const;
export const HAIR_COLORS = ['#1a120c', '#3b2416', '#6b3a22', '#a35a2a', '#c9842a', '#d9c7b0'] as const;

export const HAIR_OPTIONS: { id: AvatarConfig['hair']; label: string }[] = [
  { id: 'court', label: 'Court' },
  { id: 'afro', label: 'Afro' },
  { id: 'tresses', label: 'Tresses' },
  { id: 'boucles', label: 'Boucles' },
  { id: 'rase', label: 'Rasé' },
  { id: 'foulard', label: 'Foulard' },
];

export const TOP_OPTIONS: { id: AvatarConfig['top']; label: string }[] = [
  { id: 'soleil', label: 'Soleil' },
  { id: 'ocean', label: 'Océan' },
  { id: 'geometrique', label: 'Géométrie' },
  { id: 'laterite', label: 'Latérite' },
  { id: 'palmier', label: 'Palmier' },
  { id: 'indigo', label: 'Indigo' },
];

export const ACCESSORY_OPTIONS: { id: AvatarConfig['accessory']; label: string }[] = [
  { id: 'aucun', label: 'Aucun' },
  { id: 'lunettes', label: 'Lunettes' },
  { id: 'creoles', label: 'Créoles' },
  { id: 'casquette', label: 'Casquette' },
  { id: 'perles', label: 'Perles' },
];
