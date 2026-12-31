import {
  CATEGORIES,
  type Category,
  type ItemRec,
  type MonsterRec,
  catalog,
} from "./catalog";

const { meta } = catalog;

export const items = catalog.items.filter((i) => i.category !== "equipment");
export const equipment = catalog.items.filter((i) => i.category === "equipment");
export const monsters = catalog.monsters;
export const maps = catalog.maps;
export const jobs = catalog.jobs;
export const skills = catalog.skills;
export const pets = catalog.pets;

export const itemById = new Map(catalog.items.map((i) => [i.id, i]));
export const monsterById = new Map(monsters.map((m) => [m.id, m]));
export const mapById = new Map(maps.map((m) => [m.id, m]));
export const jobById = new Map(jobs.map((j) => [j.id, j]));
export const skillById = new Map(skills.map((s) => [s.id, s]));
export const petById = new Map(pets.map((p) => [p.id, p]));

const BASE_OF: Record<string, string> = Object.fromEntries(
  Object.entries(meta.upperOf).map(([base, upper]) => [upper, base]),
);

export function isUpper(id: string) {
  return BASE_OF[id] !== undefined;
}

export function jobLabel(id: string) {
  const job = jobById.get(id);
  if (!job) return id;
  const base = BASE_OF[id];
  if (base && meta.upperOf[base] === id && jobById.get(base)?.name === job.name) return `${job.name}（轉生）`;
  return job.name;
}

export function n(v: number) {
  return v.toLocaleString("zh-TW");
}

export function pct(rate: number) {
  const v = rate / 100;
  const text = Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${text}%`;
}

export function secs(ms: number) {
  if (ms % 60000 === 0) return `${ms / 60000} 分`;
  if (ms % 1000 === 0) return `${ms / 1000} 秒`;
  return `${(ms / 1000).toFixed(1)} 秒`;
}

export function atLv<T>(list: T[] | undefined, lv: number): T | undefined {
  if (!list?.length) return undefined;
  return list[Math.min(lv, list.length) - 1];
}

export function nameOf(kind: "weapon" | "element" | "race" | "size" | "slot" | "category", id?: string | null) {
  if (!id) return "";
  return meta.names[kind][id] ?? id;
}

type Placed = { mapId: string; count: number; respawnMs?: number; varianceMs?: number; timed: boolean };

const mapsOfMonster = new Map<number, Placed[]>();

function pushSpawn(id: number, entry: Placed) {
  const list = mapsOfMonster.get(id) ?? [];
  const same = list.find((x) => x.mapId === entry.mapId && x.timed === entry.timed);
  if (same) {
    same.count += entry.count;
    if (entry.respawnMs !== undefined) same.respawnMs = Math.min(same.respawnMs ?? entry.respawnMs, entry.respawnMs);
  } else list.push({ ...entry });
  mapsOfMonster.set(id, list);
}

for (const map of maps) {
  for (const s of map.spawns) pushSpawn(s.monsterId, { mapId: map.id, count: s.count, timed: false });
  for (const s of map.timed) {
    pushSpawn(s.monsterId, {
      mapId: map.id,
      count: s.count,
      respawnMs: s.respawnMs,
      varianceMs: s.varianceMs,
      timed: true,
    });
  }
}

export function monsterPlaces(id: number) {
  return mapsOfMonster.get(id) ?? [];
}

export interface MonsterSource {
  monsterId: number;
  kind: "drop" | "card" | "mvp";
  rate: number;
  places: Placed[];
}

const monsterSources = new Map<number, MonsterSource[]>();

function addSource(itemId: number, source: MonsterSource) {
  const list = monsterSources.get(itemId) ?? [];
  list.push(source);
  monsterSources.set(itemId, list);
}

for (const m of monsters) {
  for (const d of m.drops) addSource(d.itemId, { monsterId: m.id, kind: "drop", rate: d.rate, places: monsterPlaces(m.id) });
  if (m.card) addSource(m.card.itemId, { monsterId: m.id, kind: "card", rate: m.card.rate, places: monsterPlaces(m.id) });
  for (const d of m.mvpDrops ?? []) addSource(d.itemId, { monsterId: m.id, kind: "mvp", rate: d.rate, places: monsterPlaces(m.id) });
}

for (const list of monsterSources.values()) {
  list.sort((a, b) => Number(b.places.length > 0) - Number(a.places.length > 0) || b.rate - a.rate);
}

const shopsOf = new Map<number, { town: string | null; shop: string; price: number }[]>();
for (const shop of catalog.shops) {
  for (const it of shop.items) {
    const list = shopsOf.get(it.itemId) ?? [];
    list.push({ town: shop.town ?? null, shop: shop.name, price: it.price });
    shopsOf.set(it.itemId, list);
  }
}

const produceOf = new Map<number, (typeof catalog.produce)[number][]>();
for (const r of catalog.produce) {
  const list = produceOf.get(r.item) ?? [];
  list.push(r);
  produceOf.set(r.item, list);
}

const arrowsOf = new Map<number, { source: number; qty: number }[]>();
for (const r of catalog.arrows) {
  for (const m of r.make) {
    const list = arrowsOf.get(m.itemId) ?? [];
    list.push({ source: r.source, qty: m.qty });
    arrowsOf.set(m.itemId, list);
  }
}

const craftOf = new Map<number, (typeof catalog.npcCraft)[number][]>();
for (const r of catalog.npcCraft) {
  if (r.costume !== undefined) continue;
  const list = craftOf.get(r.out) ?? [];
  list.push(r);
  craftOf.set(r.out, list);
}

const boxOf = new Map<number, { boxId: number; weight: number; total: number; qty?: number }[]>();
for (const item of catalog.items) {
  if (item.bundle) {
    const list = boxOf.get(item.bundle.itemId) ?? [];
    list.push({ boxId: item.id, weight: 1, total: 1, qty: item.bundle.qty });
    boxOf.set(item.bundle.itemId, list);
  }
  if (item.box?.items?.length) {
    const total = item.box.items.reduce((s, x) => s + x.weight, 0);
    for (const hit of item.box.items) {
      const list = boxOf.get(hit.itemId) ?? [];
      list.push({ boxId: item.id, weight: hit.weight, total });
      boxOf.set(hit.itemId, list);
    }
  }
}

export function itemSources(id: number) {
  const item = itemById.get(id);
  const special: string[] = [];
  if (item?.category === "card") {
    const base = item.name.replace(/卡片$/, "");
    const namesake = monsters.find((m) => m.name === base && m.card?.itemId !== id);
    const droppers = monsters.filter((m) => m.card?.itemId === id);
    if (namesake && droppers.length) {
      special.push(
        `注意：這張卡片由${droppers.map((m) => `${m.name}（Lv${m.lv}）`).join("、")}掉落，不是名叫「${namesake.name}」（Lv${namesake.lv}）的怪物；台版名稱如此。`,
      );
    }
  }
  for (const r of craftOf.get(id) ?? []) {
    const mats = r.mats.map((m) => `${itemById.get(m.itemId)?.name ?? m.itemId}×${n(m.qty)}`).join("、");
    special.push(`${mapById.get(r.town)?.name ?? r.town}的工匠：用 ${mats}${r.zeny ? `與 ${n(r.zeny)} Zeny` : ""}做成。`);
  }
  for (const p of pets) {
    if (p.egg === id) {
      special.push(
        `捕捉${p.name}得到。捕捉率 ${pct(p.captureRate)}（滿血）；怪物 HP 越低越高，快死時接近兩倍。`,
      );
    }
  }
  return {
    special,
    monsters: monsterSources.get(id) ?? [],
    shops: shopsOf.get(id) ?? [],
    produce: produceOf.get(id) ?? [],
    boxes: boxOf.get(id) ?? [],
    arrows: arrowsOf.get(id) ?? [],
  };
}

export function matchesGroup(item: ItemRec, group: string) {
  if (!group) return true;
  if (group.startsWith("weapon:")) return item.category === "equipment" && !!item.slots?.includes("weapon") && item.weaponType === group.slice(7);
  if (group.startsWith("card:")) return item.category === "card" && item.slotType === group.slice(5);
  if (group.startsWith("slot:")) {
    const slot = group.slice(5);
    return (
      item.category === "equipment" &&
      !!item.slots?.some((s) => s === slot || (slot === "accessory" && (s === "accessory1" || s === "accessory2")))
    );
  }
  return item.category === group;
}

export type ListRow = { id: string | number; name: string; key?: string; aliases?: string[] };

export function listOf(category: Category, boss = ""): ListRow[] {
  if (category === "items") return items;
  if (category === "equipment") return equipment;
  if (category === "monsters") {
    return monsters.filter((m) => !boss || m.boss === boss);
  }
  if (category === "maps") return maps;
  if (category === "jobs") return jobs.map((j) => ({ id: j.id, name: jobLabel(j.id), key: j.id }));
  if (category === "skills") return skills;
  return pets;
}

export function rowName(category: Category, row: ListRow) {
  return category === "jobs" ? jobLabel(String(row.id)) : row.name;
}

export function searchRows(category: Category, query: string, group: string, boss: string) {
  const q = query.trim().toLowerCase();
  return listOf(category, boss).filter((row) => {
    if (group && (category === "items" || category === "equipment")) {
      const item = itemById.get(Number(row.id));
      if (!item || !matchesGroup(item, group)) return false;
    }
    if (!q) return true;
    const item = itemById.get(Number(row.id));
    const bag = [row.name, row.id, row.key ?? "", ...(row.aliases ?? []), item?.unidentifiedName ?? ""];
    return bag.some((v) => String(v).toLowerCase().includes(q));
  });
}

export function dbHref(o: {
  type?: Category;
  id?: string | number | null;
  q?: string;
  group?: string;
  page?: number;
  boss?: string;
}) {
  const p = new URLSearchParams();
  p.set("type", o.type ?? "items");
  if (o.id != null && o.id !== "") p.set("id", String(o.id));
  if (o.q) p.set("q", o.q);
  if (o.group) p.set("group", o.group);
  if (o.boss) p.set("boss", o.boss);
  if (o.page && o.page > 1) p.set("page", String(o.page));
  return `/info/database?${p}`;
}

export function refineSteps(item: ItemRec) {
  if (item.category !== "equipment" || !item.refineable) return null;
  if (item.slots?.includes("weapon")) {
    const lv = String(Math.min(4, Math.max(1, item.weaponLevel ?? 1)));
    return catalog.refine.weapon[lv] ?? null;
  }
  return catalog.refine.armor?.length ? catalog.refine.armor : null;
}

export function safeRefine(item: ItemRec) {
  const steps = refineSteps(item);
  if (!steps) return 0;
  const i = steps.findIndex((x) => x.rate < 100);
  return i < 0 ? steps.length : i;
}

export function jobNext(id: string) {
  const out = jobs.filter((j) => j.jobChange?.from === id).map((j) => ({ job: j.id, rebirth: false }));
  const job = jobById.get(id);
  if (job && !isUpper(id) && meta.upperOf[id] && job.jobChange && job.jobChange.from !== "novice" && jobById.has("novice_high")) {
    out.push({ job: "novice_high", rebirth: true });
  }
  return out;
}

export function rebirthSources() {
  return Object.keys(meta.upperOf).filter((base) => {
    const job = jobById.get(base);
    const upper = meta.upperOf[base];
    return !!job?.jobChange && job.jobChange.from !== "novice" && !!upper && jobById.has(upper);
  });
}

export const FIRST_JOBS = ["swordman", "mage", "archer", "acolyte", "merchant", "thief"];

export function mapDrops(mapId: string) {
  const map = mapById.get(mapId);
  if (!map) return [];
  const bag = new Map<number, { item: ItemRec; lines: string[] }>();
  const consider = (monsterId: number, label: string, drops: { itemId: number; rate: number }[]) => {
    for (const d of drops) {
      const item = itemById.get(d.itemId);
      if (!item) continue;
      const row = bag.get(item.id) ?? { item, lines: [] };
      row.lines.push(`${monsterById.get(monsterId)?.name ?? monsterId}（${label}）${pct(d.rate)}`);
      bag.set(item.id, row);
    }
  };
  for (const s of map.spawns) {
    const m = monsterById.get(s.monsterId);
    if (!m) continue;
    consider(m.id, "常駐", m.drops);
    if (m.card) consider(m.id, "卡片", [m.card]);
    if (m.mvpDrops) consider(m.id, "MVP", m.mvpDrops);
  }
  for (const s of map.timed) {
    const m = monsterById.get(s.monsterId);
    if (!m) continue;
    const tag = m.boss === "mvp" ? "限時重生・MVP" : "限時重生";
    consider(m.id, tag, m.drops);
    if (m.card) consider(m.id, `${tag}・卡片`, [m.card]);
    if (m.mvpDrops) consider(m.id, tag, m.mvpDrops);
  }
  return [...bag.values()].sort((a, b) => b.lines.length - a.lines.length || a.item.id - b.item.id);
}

export function mvpRows() {
  return monsters
    .filter((m) => m.boss === "mvp")
    .map((m) => ({ monster: m, places: monsterPlaces(m.id).filter((p) => p.timed || p.respawnMs) }))
    .sort((a, b) => (a.places[0]?.respawnMs ?? 9e15) - (b.places[0]?.respawnMs ?? 9e15) || (a.monster.lv ?? 0) - (b.monster.lv ?? 0));
}

export function statLine(b?: Record<string, unknown>) {
  const stats = b?.stats;
  if (!stats || typeof stats !== "object") return "";
  return Object.entries(stats as Record<string, number>)
    .map(([k, v]) => `${k.toUpperCase()} ${v > 0 ? "+" : ""}${v}`)
    .join("、");
}

export const counts = meta.counts;
export const categoryName = (c: string) => CATEGORIES[c as Category] ?? c;

export function kindLabel(m: MonsterRec) {
  if (m.boss === "mvp") return "MVP";
  if (m.boss) return "Boss";
  return "";
}
