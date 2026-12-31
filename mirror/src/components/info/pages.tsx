import { useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { catalog } from "@/lib/info/catalog";
import { counts, dbHref, FIRST_JOBS, itemById, jobLabel, mapById, n } from "@/lib/info/model";
import { useGo } from "./nav";

const CATS = [
  ["jobs", "職業"],
  ["skills", "技能"],
  ["monsters", "怪物"],
  ["items", "道具"],
  ["equipment", "裝備"],
  ["maps", "地圖"],
  ["pets", "寵物"],
] as const;

export function HomeView() {
  const go = useGo();
  return (
    <>
      <aside className="home-layout-notice" aria-label="介面更新公告">
        <strong>介面更新公告</strong>
        <div>
          <p>{catalog.meta.notice}</p>
          <p>
            仍開著 v2.0.6 的玩家，請先儲存設定並在午夜前重新整理網頁，避免分頁執行先前的排程。 <a href="/info/updates">查看操作說明</a>
          </p>
        </div>
      </aside>
      <section className="home-hero" id="about">
        <div className="home-gate" aria-hidden="true" />
        <div className="home-hero-copy">
          <h1>
            熟悉的冒險，
            <br />
            自己的節奏。
          </h1>
          <p>從初心者出發，選擇職業、探索地圖、收集裝備。把補給與技能安排好，讓冒險在離線時繼續。</p>
          <div className="home-actions">
            <a className="info-play home-cta" href="https://playpq.com/" target="_blank" rel="noreferrer">
              開始冒險
            </a>
            <a className="home-link" href="/info/guide">
              第一次玩？先看指南
            </a>
          </div>
        </div>
      </section>
      <section className="home-search">
        <div className="home-inner">
          <h2>想查掉落、出沒地圖、轉職條件？</h2>
          <form
            action="/info/database"
            method="get"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              go(dbHref({ type: String(f.get("type") ?? "items") as "items", q: String(f.get("q") ?? "").trim() }));
            }}
          >
            <label className="home-type">
              <span className="sr-only">分類</span>
              <select name="type" defaultValue="items">
                {CATS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="home-q">
              <span className="sr-only">關鍵字</span>
              <input name="q" type="search" placeholder="輸入名稱、別名、英文名稱或 ID" />
            </label>
            <button type="submit">查詢</button>
          </form>
          <ul className="home-cats">
            {CATS.map(([id, label]) => (
              <li key={id}>
                <a href={dbHref({ type: id })}>
                  {label}
                  <b>{n(counts[id] ?? 0)}</b>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="home-jobs">
        <div className="home-inner">
          <h2>從初心者出發，選擇你的道路。</h2>
          <ul>
            {FIRST_JOBS.map((id) => (
              <li key={id}>
                <a href={dbHref({ type: "jobs", id })}>
                  <span className="job-stand" aria-hidden="true">
                    {jobLabel(id).slice(0, 1)}
                  </span>
                  <span>{jobLabel(id)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="home-news">
        <div className="home-inner">
          <h2>最近更新</h2>
          <ol>
            {catalog.updates.slice(0, 4).map((u) => (
              <li key={`${u.date}${u.title}`}>
                <time dateTime={u.date}>{u.date}</time>
                <a href="/info/updates">{u.title}</a>
              </li>
            ))}
          </ol>
          <a className="home-all" href="/info/updates">
            看全部更新紀錄
          </a>
          <p>
            <a className="home-all" href="/info/rankings">
              核對 MVP 重生時間
            </a>
          </p>
        </div>
      </section>
    </>
  );
}

export function UpdatesView() {
  return (
    <section className="info-section">
      <h2>更新紀錄</h2>
      <p className="info-note">只列這個世界開服（{catalog.meta.worldOpened}）之後、寫在客戶端原始碼裡的紀錄。</p>
      {catalog.updates.map((u) => (
        <article className="info-update" key={`${u.date}${u.title}`}>
          <p className="info-eyebrow">
            {u.date}
            {u.version ? ` · ${u.version}` : ""}
            {u.release ? ` · ${u.release}` : ""}
          </p>
          <h3>{u.title}</h3>
          <ul>
            {u.changes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}

export function GuideView() {
  const steps = [
    ["01", "建立你的角色", "登入頁按「用 Discord 登入」，第一次登入會自動建立帳號，再建立角色。Discord 帳號要先完成信箱驗證。"],
    ["02", "選擇職業與地圖", "先查職業的轉職條件和技能前置，再挑選能穩定打倒怪物的地圖。掉落目標可從道具頁反查出沒地圖；地圖頁的「這張地圖會掉什麼」列出整張地圖的掉落。"],
    ["03", "安排技能與補給", "在掛機設定配置攻擊、回復與增益技能，並在「道具設定」設好要帶的藥水與「回城購買」的數量。道具仍受等級與職業限制，請留意 SP 和負重。"],
    ["04", "配點由你決定", "新角色的自動配點預設關閉；可手動分配或自行開啟。離線後回來時伺服器會補算進度，長時間離線回來也不必久等。"],
  ];
  return (
    <section className="info-section" id="guide">
      <h2>先設定好，再放心掛機。</h2>
      <div className="info-guide-grid">
        {steps.map(([step, title, text]) => (
          <article key={step}>
            <span>{step}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <details>
        <summary>常見問題：怎麼用 Discord 登入？</summary>
        <p>在登入頁按「用 Discord 登入」，到 Discord 按「授權」就會回到遊戲；第一次登入會自動建立帳號，不用另外註冊。</p>
      </details>
      <details>
        <summary>常見問題：技能怎麼只放一次？</summary>
        <p>先檢查自動施放條件、技能等級與 SP；增益尚未到補放條件時不會一直重放。負重達 50% 時無法自然回復 SP。治癒術可分別設定回復自己／隊友與對不死系攻擊。</p>
      </details>
      <p className="info-note">這是個人製作的放置遊戲，部分玩法採抽象遭遇模型；查詢以本遊戲內容為準。掉落率為基準值；資料列出不代表每個角色都已符合使用條件。</p>
    </section>
  );
}

export function MechanicsView() {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const hits = catalog.mechanics.filter((t) => !query || `${t.title} ${t.text} ${t.group}`.toLowerCase().includes(query));
    const order = ["能力與戰鬥", "裝備與成長", "掛機與補給", "連線與系統"];
    return order
      .map((group) => ({ group, topics: hits.filter((t) => t.group === group) }))
      .filter((g) => g.topics.length);
  }, [query]);
  return (
    <section className="info-section info-faqs">
      <h2>玩法與公式</h2>
      <label className="info-search">
        搜尋說明
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="例如：詠唱、轉生、寵物、精煉" type="search" />
      </label>
      <RefineLab />
      {groups.map((g) => (
        <div key={g.group}>
          <h3>{g.group}</h3>
          {g.topics.map((t) => (
            <details key={t.id} id={t.id.startsWith("mechanics-") ? t.id : `mechanics-${t.id}`}>
              <summary>
                {t.title}
                <small>{t.group}</small>
              </summary>
              <p>{t.text}</p>
            </details>
          ))}
        </div>
      ))}
      {!groups.length && <p>找不到符合的說明。</p>}
    </section>
  );
}

function RefineLab() {
  const [kind, setKind] = useState("weapon-1");
  const steps = kind === "armor" ? catalog.refine.armor : catalog.refine.weapon[kind.slice(-1)] ?? [];
  let chance = 1;
  let zeny = 0;
  const mats = new Map<string, number>();
  return (
    <div className="info-calculator" id="refine-lab">
      <h3>精煉試算 +0 → +10</h3>
      <p>成功率、費用與材料照內容包的 pre-re 精煉表。下面的累積機率是「每一步都成功、失敗不重來」的連乘，不是期望花費。</p>
      <div className="info-calculator-fields">
        <label>
          精煉表
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="weapon-1">武器等級 1</option>
            <option value="weapon-2">武器等級 2</option>
            <option value="weapon-3">武器等級 3</option>
            <option value="weapon-4">武器等級 4</option>
            <option value="armor">防具</option>
          </select>
        </label>
      </div>
      <div className="info-table-scroll">
        <table className="info-table">
          <thead>
            <tr>
              <th>目標</th>
              <th>成功率</th>
              <th>費用</th>
              <th>材料</th>
              <th>失敗</th>
              <th>一路成功到這裡</th>
              <th>累積費用</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              chance *= s.rate / 100;
              zeny += s.price;
              mats.set(s.materialName, (mats.get(s.materialName) ?? 0) + 1);
              return (
                <tr key={i}>
                  <td>+{i + 1}</td>
                  <td>{s.rate}%</td>
                  <td>{n(s.price)} Z</td>
                  <td>{s.materialName}</td>
                  <td>{s.breaks ? "損壞" : "不損壞"}</td>
                  <td>{(chance * 100).toFixed(2)}%</td>
                  <td>{n(zeny)} Z</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>
        原石合成：神之金屬原石或鋁原石 5 個換成 1 個成品，不收費，背包、倉庫、手推車都可以做。安全精煉是成功率還有 100% 的最高那一級。
      </p>
    </div>
  );
}

export function CraftView() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const initial = new URLSearchParams(searchStr).get("q") ?? "";
  const [q, setQ] = useState(initial);
  const go = useGo();
  const query = q.trim().toLowerCase();
  const nameOfId = (id: number) => itemById.get(id)?.name ?? `#${id}`;
  const recipes = catalog.npcCraft.filter((r) => {
    if (!query) return true;
    const names = [mapById.get(r.town)?.name ?? r.town, nameOfId(r.out), ...r.mats.map((m) => nameOfId(m.itemId)), r.from];
    return names.some((v) => v.toLowerCase().includes(query));
  });
  const towns = [...new Set(catalog.npcCraft.map((r) => r.town))];
  return (
    <section className="info-section" id="crafting">
      <h2>頭飾製作清單</h2>
      <p>每個城鎮的工匠把材料與 Zeny 帶來就能做。標示在配方裡的成品與材料可點進資料庫。只列出內容包裡材料來源可查的配方。</p>
      <label className="info-search">
        搜尋城鎮或道具 ID
        <input
          value={q}
          onChange={(e) => {
            const value = e.target.value;
            setQ(value);
            go(value ? `/info/crafting?q=${encodeURIComponent(value)}` : "/info/crafting", true);
          }}
          placeholder="例如：吉芬，或道具 ID"
          type="search"
        />
      </label>
      <p>{recipes.length} 個配方</p>
      {towns.map((town) => {
        const list = recipes.filter((r) => r.town === town);
        if (!list.length) return null;
        return (
          <div key={town} className="info-craft-town">
            <h3>
              <a href={dbHref({ type: "maps", id: town })}>{mapById.get(town)?.name ?? town}</a>
              <small>{list.length} 個配方</small>
            </h3>
            <div className="info-table-scroll">
              <table className="info-table info-craft-table">
                <thead>
                  <tr>
                    <th>成品</th>
                    <th>材料</th>
                    <th>Zeny</th>
                    <th>原版來源</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <a href={dbHref({ type: "items", id: r.out })}>{nameOfId(r.out)}</a>
                        {r.costume !== undefined && <span className="info-craft-tag">時裝</span>}
                      </td>
                      <td>
                        <ul className="info-craft-mats">
                          {r.mats.map((m) => (
                            <li key={m.itemId}>
                              <a href={dbHref({ type: "items", id: m.itemId })}>{nameOfId(m.itemId)}</a> ×{n(m.qty)}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td>{r.zeny > 0 ? `${n(r.zeny)} Z` : "免費"}</td>
                      <td className="info-craft-from">{r.from}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function PlayersView() {
  return (
    <section className="info-section">
      <h2>玩家提供區</h2>
      <p>這裡放可以用內容包自己驗算的工具，不需要登入正式服。</p>
      <ul>
        <li>
          <a href="/info/skills">技能配點模擬器</a>：依職業技能樹與前置試點，任務技能不扣點。
        </li>
        <li>
          <a href="/info/mechanics#refine-lab">精煉試算 +0 到 +10</a>：武器等級 1–4 與防具的成功率、損壞與累積費用。
        </li>
        <li>
          <a href="/info/rankings">MVP 出沒與重生</a>：從地圖的限時重生換算等待時間。
        </li>
        <li>
          <a href={dbHref({ type: "items", q: "卡片" })}>掉落反查</a>：從道具看是哪隻怪、哪張圖。
        </li>
      </ul>
    </section>
  );
}

export function RankingsView() {
  return (
    <section className="info-section" id="rankings">
      <h2>冒險者排行榜</h2>
      <p>正式服的等級與贊助排名要連線才有，內容包裡沒有玩家資料，這裡不顯示假名次。</p>
      <h3>MVP 出沒與重生（可離線核對）</h3>
      <MvpTable />
    </section>
  );
}

export function MvpTable() {
  const rows = useMemo(() => {
    const list = catalog.monsters.filter((m) => m.boss === "mvp");
    return list
      .map((m) => {
        const places = catalog.maps.flatMap((map) =>
          map.timed
            .filter((s) => s.monsterId === m.id)
            .map((s) => ({ map, ...s })),
        );
        return { m, places };
      })
      .sort((a, b) => (a.places[0]?.respawnMs ?? 9e15) - (b.places[0]?.respawnMs ?? 9e15));
  }, []);
  return (
    <div className="info-table-scroll">
      <table className="info-table">
        <thead>
          <tr>
            <th>MVP</th>
            <th>Lv</th>
            <th>HP</th>
            <th>地圖</th>
            <th>重生</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ m, places }) => (
            <tr key={m.id}>
              <td>
                <a href={dbHref({ type: "monsters", id: m.id, boss: "mvp" })}>{m.name}</a>
              </td>
              <td>{m.lv}</td>
              <td>{n(m.hp ?? 0)}</td>
              <td>
                {places.length
                  ? places.map((p) => (
                      <div key={p.map.id}>
                        <a href={dbHref({ type: "maps", id: p.map.id })}>{p.map.name}</a>
                      </div>
                    ))
                  : "目前無開放出沒地圖"}
              </td>
              <td>
                {places.length
                  ? places.map((p) => (
                      <div key={`${p.map.id}-t`}>
                        {p.respawnMs ? `${Math.round(p.respawnMs / 60000)} 分` : "—"}
                        {p.varianceMs ? ` ＋0～${Math.round(p.varianceMs / 60000)} 分` : ""}
                      </div>
                    ))
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
