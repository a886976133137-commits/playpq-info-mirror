import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { catalog } from "@/lib/info/catalog";
import { DatabaseView } from "./DatabaseView";
import { CraftView, GuideView, HomeView, MechanicsView, PlayersView, RankingsView, UpdatesView } from "./pages";
import { SkillPlanner } from "./SkillPlanner";

const NAV = [
  { id: "", label: "遊戲介紹", href: "/info" },
  { id: "updates", label: "更新紀錄", href: "/info/updates" },
  { id: "guide", label: "新手指南", href: "/info/guide" },
  { id: "mechanics", label: "玩法與公式", href: "/info/mechanics" },
  { id: "database", label: "資料查詢", href: "/info/database" },
  { id: "players", label: "玩家提供區", href: "/info/players" },
  { id: "crafting", label: "頭飾製作", href: "/info/crafting" },
  { id: "rankings", label: "排行榜", href: "/info/rankings" },
  { id: "bans", label: "停權公告", href: "/info/bans" },
] as const;

const TITLES: Record<string, string> = {
  "": "",
  updates: "更新紀錄",
  guide: "新手指南",
  mechanics: "玩法與公式",
  database: "冒險資料庫",
  players: "玩家提供區",
  skills: "技能配點模擬器",
  crafting: "頭飾製作清單",
  rankings: "冒險者排行榜",
  bans: "停權公告",
};

function pageOf(pathname: string) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/" || clean === "/info") return "";
  const seg = clean.split("/")[2] ?? "";
  return seg;
}

export function InfoApp() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });
  const page = pageOf(pathname);
  const navId = page === "skills" ? "players" : page;
  const [night, setNight] = useState(false);

  useEffect(() => {
    setNight(document.documentElement.hasAttribute("data-info-night"));
  }, []);

  useEffect(() => {
    const title = TITLES[page];
    document.title = title ? `${title}｜${catalog.meta.game}` : `${catalog.meta.game}｜官網與遊戲資訊站`;
  }, [page]);

  useEffect(() => {
    const id = decodeURIComponent(hash.replace(/^#/, ""));
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, page]);

  const toggleNight = () => {
    const next = !night;
    setNight(next);
    document.documentElement.toggleAttribute("data-info-night", next);
    try {
      localStorage.setItem("ro-idle:info-night", next ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={`info-site${page === "" ? " is-home" : ""}`}>
      <header className="info-header">
        <a className="info-brand" href="/info">
          {catalog.meta.game}
        </a>
        <nav aria-label="網站導覽">
          {NAV.map((item) => (
            <a key={item.id || "home"} href={item.href} aria-current={item.id === navId ? "page" : undefined}>
              {item.label}
            </a>
          ))}
          <a className="info-play" href="https://playpq.com/" target="_blank" rel="noreferrer">
            登入遊戲 ↗
          </a>
          <button type="button" className="info-night-toggle" aria-pressed={night} onClick={toggleNight} title={night ? "切換到日間模式" : "切換到夜間模式"}>
            {night ? "☀ 日間" : "🌙 夜間"}
          </button>
        </nav>
      </header>
      <main>
        {page === "" && <HomeView />}
        {page === "updates" && <UpdatesView />}
        {page === "guide" && <GuideView />}
        {page === "mechanics" && <MechanicsView />}
        {page === "database" && <DatabaseView />}
        {page === "crafting" && <CraftView />}
        {page === "players" && <PlayersView />}
        {page === "skills" && <SkillPlanner />}
        {page === "rankings" && <RankingsView />}
        {page === "bans" && <BansView />}
        {page !== "" && !(page in TITLES) && (
          <section className="info-section">
            <h2>找不到這個頁面</h2>
            <p>
              <a href="/info">回遊戲介紹</a>
            </p>
          </section>
        )}
      </main>
      <footer>
        {catalog.meta.game} · 懷舊小黑窗風格的放置型掛機遊戲
        <br />
        資料來自作者公開的網頁客戶端內容包 {catalog.meta.revision}（{catalog.meta.license}）·{" "}
        <a href={catalog.meta.source}>原始碼壓縮檔</a>
        <br />
        這是用來核對掉落、轉職、精煉與 MVP 的離線複本，不是正式伺服器。排行榜名次與停權名單不在內容包裡。
      </footer>
    </div>
  );
}

function BansView() {
  return (
    <section className="info-section">
      <h2>停權公告</h2>
      <p>正式服的停權名單由伺服器即時提供，沒有放進 GPL 客戶端內容包，所以這份複本不顯示角色名稱，避免抄到過期或不完整的名單。</p>
      <p>
        要看目前公告，請到 <a href="https://playpq.com/info/bans">playpq.com/info/bans</a>。
      </p>
    </section>
  );
}
