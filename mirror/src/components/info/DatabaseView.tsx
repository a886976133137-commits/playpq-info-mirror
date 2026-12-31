import { useEffect, useMemo, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  CATEGORIES,
  EQUIP_GROUPS,
  ITEM_GROUPS,
  type Category,
  type ItemRec,
} from "@/lib/info/catalog";
import {
  atLv,
  dbHref,
  itemById,
  itemSources,
  jobById,
  jobLabel,
  jobNext,
  kindLabel,
  mapById,
  mapDrops,
  monsterById,
  monsterPlaces,
  n,
  nameOf,
  pct,
  petById,
  rebirthSources,
  refineSteps,
  rowName,
  safeRefine,
  searchRows,
  secs,
  skillById,
  statLine,
  type ListRow,
} from "@/lib/info/model";
import { useGo } from "./nav";

const PAGE_SIZE = 30;

function readRoute(searchStr: string) {
  const p = new URLSearchParams(searchStr);
  const raw = p.get("type");
  let category: Category = raw && raw in CATEGORIES ? (raw as Category) : "items";
  const id = p.get("id");
  if (category === "items" && id && itemById.get(Number(id))?.category === "equipment") category = "equipment";
  const group = p.get("group") ?? "";
  const boss = p.get("boss") ?? "";
  const page = Math.max(1, Math.floor(Number(p.get("page"))) || 1);
  return { category, id, query: p.get("q") ?? "", group, boss, page };
}

export function DatabaseView() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const route = readRoute(searchStr);
  const go = useGo();
  const detailRef = useRef<HTMLElement | null>(null);
  const groups = route.category === "items" ? ITEM_GROUPS : route.category === "equipment" ? EQUIP_GROUPS : [];
  const group = groups.some((g) => g.id === route.group) ? route.group : "";
  const results = useMemo(
    () => searchRows(route.category, route.query, group, route.category === "monsters" ? route.boss : ""),
    [route.category, route.query, route.boss, group],
  );
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(route.page, pages);
  const slice = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = results.find((row) => String(row.id) === route.id) ?? (route.id ? results.find(() => false) : undefined);
  const picked = route.id ? findAny(route.category, route.id) : undefined;

  useEffect(() => {
    if (route.id && window.innerWidth < 900) detailRef.current?.scrollIntoView({ block: "start" });
  }, [route.id, route.category]);

  const replace = (next: Partial<typeof route> & { category?: Category }) => {
    go(
      dbHref({
        type: next.category ?? route.category,
        id: "id" in next ? next.id : route.id,
        q: next.query ?? route.query,
        group: next.group ?? group,
        boss: next.boss ?? route.boss,
        page: next.page ?? route.page,
      }),
      true,
    );
  };

  return (
    <section id="database" className="info-section">
      <h2>冒險資料庫</h2>
      <div className="info-tabs" aria-label="查詢分類">
        {(Object.keys(CATEGORIES) as Category[]).map((c) => (
          <a key={c} aria-current={c === route.category ? "page" : undefined} href={dbHref({ type: c })}>
            {CATEGORIES[c]} <small>{countOf(c)}</small>
          </a>
        ))}
      </div>
      {!!groups.length && (
        <label className="info-group">
          {route.category === "equipment" ? "裝備種類" : "道具種類"}{" "}
          <select value={group} onChange={(e) => replace({ group: e.target.value, id: null, page: 1 })}>
            <option value="">全部{CATEGORIES[route.category]}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {route.category === "monsters" && (
        <label className="info-group">
          怪物種類{" "}
          <select value={route.boss} onChange={(e) => replace({ boss: e.target.value, id: null, page: 1 })}>
            <option value="">全部怪物</option>
            <option value="mvp">MVP</option>
            <option value="boss">Boss</option>
          </select>
        </label>
      )}
      <label className="info-search">
        搜尋{CATEGORIES[route.category]}
        <input
          value={route.query}
          onChange={(e) => replace({ query: e.target.value, id: null, page: 1 })}
          placeholder="輸入名稱、別名、英文名稱或 ID"
          type="search"
        />
      </label>
      <div className="info-database">
        <div>
          <p>{results.length} 筆結果</p>
          <div className="info-results">
            {slice.map((row) => (
              <a
                key={String(row.id)}
                aria-current={String(row.id) === route.id ? "page" : undefined}
                href={dbHref({
                  type: route.category,
                  id: row.id,
                  q: route.query,
                  group,
                  boss: route.boss,
                  page,
                })}
              >
                <strong>{rowName(route.category, row)}</strong>
                <small>#{row.id}</small>
              </a>
            ))}
          </div>
          {!results.length && <p>找不到符合條件的資料，試試別名或 ID。</p>}
          <Pager
            page={page}
            pages={pages}
            onPage={(npage) => replace({ page: npage })}
          />
        </div>
        <article className="info-detail" ref={detailRef} aria-live="polite">
          {picked ? (
            <>
              <p className="info-eyebrow">
                {CATEGORIES[route.category]} / #{String(picked.id)}
              </p>
              <h3>{heading(route.category, picked)}</h3>
              <Detail category={route.category} id={picked.id} />
            </>
          ) : (
            <>
              <h3>從清單選擇一筆資料</h3>
              <p>查看詳細數值與相關資料；每筆資料都能直接複製網址分享。</p>
            </>
          )}
        </article>
      </div>
    </section>
  );
}

function countOf(c: Category) {
  if (c === "items") return searchRows("items", "", "", "").length;
  if (c === "equipment") return searchRows("equipment", "", "", "").length;
  return searchRows(c, "", "", "").length;
}

function findAny(category: Category, id: string): ListRow | undefined {
  return searchRows(category, "", "", "").find((row) => String(row.id) === id);
}

function heading(category: Category, row: { id: string | number; name?: string }) {
  if (category === "jobs") return jobLabel(String(row.id));
  if (category === "items" || category === "equipment") return itemById.get(Number(row.id))?.name ?? String(row.id);
  if (category === "monsters") return monsterById.get(Number(row.id))?.name ?? "";
  if (category === "maps") return mapById.get(String(row.id))?.name ?? "";
  if (category === "skills") return skillById.get(String(row.id))?.name ?? "";
  return petById.get(Number(row.id))?.name ?? "";
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  const [draft, setDraft] = useState(String(page));
  useEffect(() => setDraft(String(page)), [page]);
  const jump = () => {
    const v = Math.min(pages, Math.max(1, Math.floor(Number(draft)) || page));
    setDraft(String(v));
    if (v !== page) onPage(v);
  };
  return (
    <div className="info-pagination">
      <button disabled={page <= 1} onClick={() => onPage(1)} aria-label="第一頁" title="第一頁">
        «
      </button>
      <button disabled={page <= 1} onClick={() => onPage(page - 1)}>
        上一頁
      </button>
      <span>
        <input
          aria-label="跳到第幾頁"
          inputMode="numeric"
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onBlur={jump}
          onKeyDown={(e) => {
            if (e.key === "Enter") jump();
          }}
        />{" "}
        / {pages}
      </span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)}>
        下一頁
      </button>
      <button disabled={page >= pages} onClick={() => onPage(pages)} aria-label="最後一頁" title="最後一頁">
        »
      </button>
    </div>
  );
}

function Ref({ category, id }: { category: Category; id: string | number }) {
  const name =
    category === "jobs"
      ? jobLabel(String(id))
      : category === "items" || category === "equipment"
        ? itemById.get(Number(id))?.name ?? String(id)
        : category === "monsters"
          ? monsterById.get(Number(id))?.name ?? String(id)
          : category === "maps"
            ? mapById.get(String(id))?.name ?? String(id)
            : category === "skills"
              ? skillById.get(String(id))?.name ?? String(id)
              : petById.get(Number(id))?.name ?? String(id);
  const type = category === "items" && itemById.get(Number(id))?.category === "equipment" ? "equipment" : category;
  return <a href={dbHref({ type, id })}>{name}</a>;
}

function Detail({ category, id }: { category: Category; id: string | number }) {
  if (category === "items" || category === "equipment") {
    const item = itemById.get(Number(id));
    return item ? <ItemDetail item={item} /> : <p>找不到這筆資料。</p>;
  }
  if (category === "monsters") {
    const m = monsterById.get(Number(id));
    if (!m) return <p>找不到這筆資料。</p>;
    const pet = petById.get(m.id);
    return (
      <>
        {pet && (
          <p>
            可以捕捉成寵物：<Ref category="pets" id={m.id} />
          </p>
        )}
        <p>
          Lv{m.lv} · HP {n(m.hp ?? 0)} · ATK {Array.isArray(m.atk) ? `${n(m.atk[0] ?? 0)}–${n(m.atk[1] ?? 0)}` : n(m.atk ?? 0)} · DEF {m.def} · MDEF {m.mdef}
          <br />
          {nameOf("size", m.size)} · {nameOf("race", m.race)} · {nameOf("element", m.element)} {m.elementLv}
          {kindLabel(m) ? ` · ${kindLabel(m)}` : ""}
          <br />
          Base EXP {n(m.baseExp ?? 0)} · Job EXP {n(m.jobExp ?? 0)}
        </p>
        <h4>掉落</h4>
        <ul>
          {m.drops.map((d, i) => (
            <li key={`d${i}`}>
              <Ref category="items" id={d.itemId} /> · 基準掉落率 {pct(d.rate)}
            </li>
          ))}
          {m.card && (
            <li>
              <Ref category="items" id={m.card.itemId} /> · 卡片 {pct(m.card.rate)}
            </li>
          )}
          {(m.mvpDrops ?? []).map((d, i) => (
            <li key={`m${i}`}>
              <Ref category="items" id={d.itemId} /> · MVP 獎勵判定率 {pct(d.rate)}
            </li>
          ))}
        </ul>
        <h4>出沒地圖</h4>
        <ul>
          {monsterPlaces(m.id).map((p) => (
            <li key={`${p.mapId}${p.timed}`}>
              <Ref category="maps" id={p.mapId} /> ×{p.count}
              {p.timed ? ` · 限時重生 ${secs(p.respawnMs ?? 0)}${p.varianceMs ? `＋0～${secs(p.varianceMs)}` : ""}` : " · 常駐"}
            </li>
          ))}
          {!monsterPlaces(m.id).length && <li>目前無開放出沒地圖</li>}
        </ul>
      </>
    );
  }
  if (category === "maps") {
    const m = mapById.get(String(id));
    if (!m) return <p>找不到這筆資料。</p>;
    const drops = mapDrops(m.id);
    return (
      <>
        <p>
          {m.type === "town" ? "城鎮" : m.type === "field" ? "原野" : "地下城"} · {m.safe ? "安全區域" : "戰鬥區域"} ·{" "}
          {m.teleportAllowed ? "可瞬移" : "禁止瞬移"}
        </p>
        {m.description && <p>{m.description}</p>}
        <h4>相連地圖</h4>
        <ul>
          {m.connections.map((cid) => (
            <li key={cid}>
              <Ref category="maps" id={cid} />
            </li>
          ))}
        </ul>
        <h4>常駐怪物（數量亦為遭遇權重）</h4>
        <ul>
          {m.spawns.map((s, i) => (
            <li key={i}>
              <Ref category="monsters" id={s.monsterId} /> ×{s.count}
            </li>
          ))}
        </ul>
        {!!m.timed.length && (
          <>
            <h4>限時重生</h4>
            <ul>
              {m.timed.map((s, i) => (
                <li key={i}>
                  <Ref category="monsters" id={s.monsterId} /> ×{s.count} · {secs(s.respawnMs ?? 0)}＋0～{secs(s.varianceMs ?? 0)}
                </li>
              ))}
            </ul>
          </>
        )}
        <h4>這張地圖會掉什麼</h4>
        <p>{drops.length} 樣道具</p>
        <ul>
          {drops.map((d) => (
            <li key={d.item.id}>
              <Ref category="items" id={d.item.id} />
              <small> {d.item.noSell ? "不能賣給商店" : `賣給商店 ${n(d.item.sell)} z`}</small>
              <div>{d.lines.join("、")}</div>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (category === "jobs") return <JobDetail id={String(id)} />;
  if (category === "skills") return <SkillDetail id={String(id)} />;
  const pet = petById.get(Number(id));
  if (!pet) return <p>找不到這筆資料。</p>;
  return (
    <>
      <p>
        第 {pet.gen} 代寵物 · 怪物：<Ref category="monsters" id={pet.mob} /> · 寵物蛋：<Ref category="items" id={pet.egg} />
      </p>
      <h4>捕捉</h4>
      <p>
        捕捉道具：<Ref category="items" id={pet.tame} />（用了就消耗，成功失敗都一樣）
        {pet.gen === 2 ? `；原版沒有取得管道，本遊戲改由本身掉落（1%）` : ""}
      </p>
      <p>捕捉率 {pct(pet.captureRate)}（滿血時）；怪物 HP 越低越容易。</p>
      <h4>飼養</h4>
      <p>
        食物：<Ref category="items" id={pet.food} />
        {pet.equip !== undefined && (
          <>
            {" "}
            · 寵物裝飾：<Ref category="items" id={pet.equip} />
          </>
        )}
      </p>
      <p>飽食度每 {Math.round(pet.hungryDelayMs / 1000)} 秒 −{pet.fullness}，餵一次 +{pet.hungerIncrease}。</p>
      <h4>忠誠加成</h4>
      <p>{pet.loyalText?.length ? pet.loyalText.join("、") : "原版沒有加成。"}</p>
    </>
  );
}

function ItemDetail({ item }: { item: ItemRec }) {
  const sources = itemSources(item.id);
  const steps = refineSteps(item);
  const safe = safeRefine(item);
  const jobs = item.jobs === "all" ? "全部職業" : (item.jobs ?? []).map((id) => jobLabel(id)).join("、");
  const empty = !sources.special.length && !sources.monsters.length && !sources.shops.length && !sources.produce.length && !sources.boxes.length && !sources.arrows.length;
  return (
    <>
      <p>
        {nameOf("category", item.category)} · 重量 {item.weight} · 基準買價 {n(item.buy)} Z · {item.noSell ? "不可販售" : `賣價 ${n(item.sell)} Z`}
      </p>
      {item.desc && <p className="info-description">{item.desc}</p>}
      {item.affix && <p>{item.affix}</p>}
      {statLine(item.bonuses) && <p>{statLine(item.bonuses)}</p>}
      {item.category === "equipment" && (
        <>
          <p>
            裝備等級 {item.equipLevel} · 卡槽 {item.cardSlots} · ATK {item.atk ?? 0} · DEF {item.def ?? 0}
            <br />
            {item.weaponType ? `${nameOf("weapon", item.weaponType)} · ` : ""}可裝備職業：{jobs || "—"}
          </p>
          <p>
            部位：{[...new Set((item.slots ?? []).map((s) => nameOf("slot", s)))].join("、")}
            {item.weaponType ? ` · 武器等級 ${item.weaponLevel ?? 1}` : ""}
          </p>
          {steps ? (
            <details>
              <summary>精煉表 · 安全至 +{safe}</summary>
              <div className="info-table-scroll">
                <table className="info-table">
                  <thead>
                    <tr>
                      <th>目標</th>
                      <th>成功率</th>
                      <th>費用</th>
                      <th>材料</th>
                      <th>失敗</th>
                    </tr>
                  </thead>
                  <tbody>
                    {steps.map((s, i) => (
                      <tr key={i}>
                        <td>+{i + 1}</td>
                        <td>{s.rate}%</td>
                        <td>{n(s.price)} Z</td>
                        <td>{s.materialName}</td>
                        <td>{s.breaks ? "損壞" : "不損壞"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ) : (
            <p>不可精煉。</p>
          )}
        </>
      )}
      {item.category === "ammo" && (
        <p>
          箭矢 ATK {item.atk} · 屬性 {nameOf("element", item.element)} · 適用武器：{(item.weaponTypes ?? []).map((w) => nameOf("weapon", w)).join("、")}
        </p>
      )}
      <h4>取得途徑</h4>
      {sources.special.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <ul>
        {sources.monsters.map((s, i) => (
          <li key={`${s.monsterId}${s.kind}${i}`}>
            <Ref category="monsters" id={s.monsterId} /> Lv{monsterById.get(s.monsterId)?.lv} · {s.kind === "mvp" ? "MVP 獎勵判定率" : s.kind === "card" ? "卡片" : "基準掉落率"} {pct(s.rate)}
            {s.places.length ? ` · ${s.places.slice(0, 4).map((p) => mapById.get(p.mapId)?.name ?? p.mapId).join("、")}${s.places.length > 4 ? "…" : ""}` : "（目前無開放出沒地圖）"}
          </li>
        ))}
        {sources.shops.map((s, i) => (
          <li key={`shop${i}`}>
            {s.town ? <Ref category="maps" id={s.town} /> : "任何城鎮"} · {s.shop} · {n(s.price)} Z
          </li>
        ))}
        {sources.produce.map((r, i) => (
          <li key={`p${i}`}>
            <Ref category="skills" id={r.skill} /> Lv{r.skillLv}：
            {r.mats.map((m, k) => (
              <span key={k}>
                <Ref category="items" id={m.item} /> ×{m.qty}
                {k < r.mats.length - 1 ? "、" : ""}
              </span>
            ))}
          </li>
        ))}
        {sources.boxes.map((b) => (
          <li key={`box${b.boxId}${b.weight}`}>
            <Ref category="items" id={b.boxId} /> · {b.qty !== undefined ? `固定得到 ${b.qty} 個` : `抽取權重 ${b.weight}/${b.total}`}
          </li>
        ))}
        {sources.arrows.map((a) => (
          <li key={`arrow${a.source}`}>
            <Ref category="items" id={a.source} /> 製作箭矢，產出 {a.qty} 支
          </li>
        ))}
      </ul>
      {empty && <p>目前內容包沒有列出取得途徑。轉蛋與部分兌換若只寫在程式表、沒有進這份索引，就不會出現在這裡。</p>}
    </>
  );
}

function JobDetail({ id }: { id: string }) {
  const job = jobById.get(id);
  if (!job) return <p>找不到這筆資料。</p>;
  const next = jobNext(id);
  const change = job.jobChange;
  return (
    <>
      <p>
        最高 Job Lv{job.maxJobLv} · 基礎負重 {n(job.baseWeight ?? 0)}
      </p>
      <h4>轉職條件</h4>
      {id === "novice_high" ? (
        <p>
          由二轉職業轉生：
          {rebirthSources().map((b, i) => (
            <span key={b}>
              {i > 0 && "、"}
              <Ref category="jobs" id={b} />
            </span>
          ))}
          {" · "}Base Lv99 · Job Lv50 · 技能點必須用完 · 1,285,000 Zeny
        </p>
      ) : change ? (
        <p>
          由 <Ref category="jobs" id={change.from} /> 轉職 · Job Lv{change.minJobLv}
          {change.minBaseLv ? ` · Base Lv${change.minBaseLv}` : ""}
          {change.spendAllSkillPoints ? " · 技能點必須用完" : ""}
          {Object.entries(change.skills).map(([sid, lv]) => (
            <span key={sid}>
              {" "}
              · <Ref category="skills" id={sid} /> Lv{lv}
            </span>
          ))}
        </p>
      ) : (
        <p>初始職業。</p>
      )}
      {!!next.length && (
        <p>
          可轉成：
          {next.map((x, i) => (
            <span key={x.job}>
              {i > 0 && "、"}
              <Ref category="jobs" id={x.job} />
              {x.rebirth && !jobLabel(x.job).includes("轉生") ? "（轉生）" : ""}
            </span>
          ))}
        </p>
      )}
      <p>
        <a href={`/info/skills#j=${id}`}>用技能配點模擬器試點 →</a>
      </p>
      <h4>技能樹（含繼承技能）</h4>
      <ul>
        {job.skillTree.map((s) => (
          <li key={s.id}>
            <Ref category="skills" id={s.id} /> · 最高 Lv{s.maxLv}
            {s.questJobLv ? ` · 任務技能 Job Lv${s.questJobLv}` : ""}
            {Object.entries(s.requires ?? {}).map(([rid, lv]) => (
              <span key={rid}>
                {" "}
                · 前置 <Ref category="skills" id={rid} /> Lv{lv}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

function SkillDetail({ id }: { id: string }) {
  const skill = skillById.get(id);
  const [lv, setLv] = useState(1);
  if (!skill) return <p>找不到這筆資料。</p>;
  const kinds: Record<string, string> = { passive: "被動", attack: "攻擊", support: "輔助", self: "自身", ground: "地面" };
  const status = skill.status?.kind === "ready" ? "已實作" : skill.status?.kind === "disabled" ? `已停用：${skill.status.reason ?? ""}` : `待實作：${skill.status?.reason ?? ""}`;
  const owners = [...jobById.values()].filter((j) => j.skillTree.some((e) => e.id === id));
  return (
    <>
      <p>
        {kinds[skill.kind ?? ""] ?? skill.kind} · {status}
      </p>
      <label>
        技能等級{" "}
        <select value={lv} onChange={(e) => setLv(Number(e.target.value))}>
          {Array.from({ length: skill.maxLv }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      <p className="info-description">{atLv(skill.descs, lv) ?? "尚無效果說明"}</p>
      <p>
        SP {atLv(skill.sp, lv) ?? 0} · HP {atLv(skill.hp, lv) ?? 0} · Zeny {atLv(skill.zeny, lv) ?? 0}
        <br />
        基礎詠唱 {secs(atLv(skill.castMs, lv) ?? 0)} · 施放延遲 {secs(atLv(skill.delayMs, lv) ?? 0)} · 冷卻 {secs(atLv(skill.cooldownMs, lv) ?? 0)}
      </p>
      <p className="info-note">
        一般施法：詠唱毫秒 = floor(基礎詠唱 × max(0, 150 − 總 DEX) ÷ 150)。DEX 150 以上一般詠唱為 0。
      </p>
      <h4>可學職業</h4>
      <ul>
        {owners.map((j) => (
          <li key={j.id}>
            <Ref category="jobs" id={j.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
