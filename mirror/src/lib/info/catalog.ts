import data from "@/data/catalog.json";

export interface ItemRec {
  id: number;
  name: string;
  category: string;
  weight: number;
  buy: number;
  sell: number;
  desc: string;
  aliases?: string[];
  key?: string;
  unidentifiedName?: string;
  noSell?: boolean;
  slots?: string[];
  weaponType?: string | null;
  weaponLevel?: number | null;
  atk?: number;
  def?: number;
  equipLevel?: number;
  jobs?: string[] | "all" | null;
  cardSlots?: number;
  refineable?: boolean;
  bonuses?: Record<string, unknown>;
  slotType?: string;
  affix?: string;
  box?: { items: { itemId: number; weight: number }[] };
  bundle?: { itemId: number; qty: number };
  useLevel?: number;
  useJobs?: string[];
  element?: string;
  weaponTypes?: string[];
}

export interface DropRec {
  itemId: number;
  rate: number;
}

export interface MonsterRec {
  id: number;
  name: string;
  lv?: number;
  hp?: number;
  atk?: number | number[];
  def?: number;
  mdef?: number;
  size?: string;
  race?: string;
  element?: string;
  elementLv?: number;
  baseExp?: number;
  jobExp?: number;
  range?: number;
  behavior?: string;
  drops: DropRec[];
  aliases?: string[];
  key?: string;
  boss?: string;
  mvpDrops?: DropRec[];
  card?: { itemId: number; rate: number };
  stats?: Record<string, number>;
}

export interface SpawnRec {
  monsterId: number;
  count: number;
  respawnMs?: number;
  varianceMs?: number;
}

export interface MapRec {
  id: string;
  name: string;
  type?: string;
  spawns: SpawnRec[];
  timed: SpawnRec[];
  connections: string[];
  teleportAllowed: boolean;
  safe: boolean;
  description: string;
}

export interface SkillNeed {
  id: string;
  maxLv: number;
  questJobLv?: number;
  requires?: Record<string, number>;
}

export interface JobRec {
  id: string;
  name: string;
  maxJobLv?: number;
  baseWeight?: number;
  baseHp?: number;
  baseSp?: number;
  skillTree: SkillNeed[];
  jobBonus: { lv: number; stats: Record<string, number> }[];
  jobChange?: {
    from: string;
    minJobLv: number;
    minBaseLv?: number;
    spendAllSkillPoints?: boolean;
    skills: Record<string, number>;
    rebirthOf?: string[];
  } | null;
}

export interface SkillRec {
  id: string;
  name: string;
  maxLv: number;
  kind?: string;
  sp?: number[];
  castMs?: number[];
  delayMs?: number[];
  cooldownMs?: number[];
  durationMs?: number[];
  hp?: number[];
  zeny?: number[];
  weapons?: string[];
  ammo?: number;
  ammoType?: string;
  status?: { kind: string; reason?: string };
  descs?: string[];
  element?: string;
  attackType?: string;
}

export interface PetRec {
  id: number;
  mob: number;
  name: string;
  gen: number;
  tame: number;
  egg: number;
  food: number;
  equip?: number;
  fullness: number;
  hungryDelayMs: number;
  hungerIncrease: number;
  intimacyStart: number;
  intimacyFed: number;
  intimacyOverfed: number;
  intimacyHungry: number;
  intimacyOwnerDie: number;
  captureRate: number;
  loyalText?: string[];
}

export interface ShopRec {
  id: string;
  town?: string | null;
  name: string;
  items: { itemId: number; price: number }[];
}

export interface ProduceRec {
  item: number;
  skill: string;
  skillLv: number;
  mats: { item: number; qty: number }[];
}

export interface ArrowRec {
  source: number;
  make: { itemId: number; qty: number }[];
}

export interface CraftRec {
  id: string;
  town: string;
  from: string;
  out: number;
  mats: { itemId: number; qty: number }[];
  keep?: { itemId: number; qty: number }[];
  zeny: number;
  costume?: number;
}

export interface RefineStep {
  rate: number;
  price: number;
  material: number;
  materialName: string;
  breaks: boolean;
  bonus: number;
  randomBonus: number;
  enriched?: { rate: number; price: number; material: number; materialName: string };
}

export interface UpdateRec {
  date: string;
  version: string;
  release: string;
  title: string;
  changes: string[];
}

export interface TopicRec {
  id: string;
  group: string;
  title: string;
  text: string;
}

export interface Catalog {
  meta: {
    game: string;
    source: string;
    revision: string;
    license: string;
    worldOpened: string;
    stage: number;
    notice: string;
    counts: Record<string, number>;
    names: {
      slot: Record<string, string>;
      cardSlot: Record<string, string>;
      weapon: Record<string, string>;
      element: Record<string, string>;
      race: Record<string, string>;
      size: Record<string, string>;
      category: Record<string, string>;
    };
    upperOf: Record<string, string>;
    rebirth: { minBaseLv: number; minJobLv: number; zeny: number; statPoints: number };
  };
  items: ItemRec[];
  monsters: MonsterRec[];
  maps: MapRec[];
  jobs: JobRec[];
  skills: SkillRec[];
  pets: PetRec[];
  shops: ShopRec[];
  produce: ProduceRec[];
  arrows: ArrowRec[];
  npcCraft: CraftRec[];
  refine: { weapon: Record<string, RefineStep[]>; armor: RefineStep[] };
  updates: UpdateRec[];
  mechanics: TopicRec[];
}

export const catalog = data as unknown as Catalog;

export const CATEGORIES = {
  jobs: "職業",
  skills: "技能",
  monsters: "怪物",
  items: "道具",
  equipment: "裝備",
  maps: "地圖",
  pets: "寵物",
} as const;

export type Category = keyof typeof CATEGORIES;

export const ITEM_GROUPS = [
  { id: "consumable", name: "消耗品" },
  { id: "ammo", name: "箭矢" },
  { id: "card", name: "卡片" },
  ...Object.entries(catalog.meta.names.cardSlot).map(([id, name]) => ({ id: `card:${id}`, name: `卡片：插在${name}` })),
  { id: "material", name: "材料" },
  { id: "etc", name: "其他" },
];

export const EQUIP_GROUPS = [
  { id: "slot:weapon", name: "全部武器" },
  ...Object.entries(catalog.meta.names.weapon)
    .filter(([id]) => id !== "fist")
    .map(([id, name]) => ({ id: `weapon:${id}`, name })),
  { id: "slot:shield", name: "盾牌" },
  { id: "slot:armor", name: "鎧甲" },
  { id: "slot:garment", name: "披肩" },
  { id: "slot:shoes", name: "鞋子" },
  { id: "slot:headTop", name: "頭上" },
  { id: "slot:headMid", name: "頭中" },
  { id: "slot:headLow", name: "頭下" },
  { id: "slot:accessory", name: "飾品" },
  { id: "slot:ammo", name: "彈藥" },
];
