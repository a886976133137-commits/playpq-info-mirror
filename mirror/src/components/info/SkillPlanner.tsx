import { useEffect, useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { jobById, jobLabel, jobs, skillById } from "@/lib/info/model";

const KEY = "pq-info-planner";

export function SkillPlanner() {
  const hash = useRouterState({ select: (s) => s.location.hash });
  const fromHash = decodeURIComponent(hash.replace(/^#/, "")).replace(/^j=/, "");
  const [jobId, setJobId] = useState(jobById.has(fromHash) ? fromHash : "swordman");
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    if (jobById.has(fromHash)) setJobId(fromHash);
  }, [fromHash]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { jobId?: string; levels?: Record<string, number> };
      if (parsed.jobId && jobById.has(parsed.jobId) && !fromHash) setJobId(parsed.jobId);
      if (parsed.levels) setLevels(parsed.levels);
    } catch {
      /* ignore */
    }
  }, [fromHash]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ jobId, levels }));
    } catch {
      /* ignore */
    }
  }, [jobId, levels]);

  const job = jobById.get(jobId)!;
  const tree = job.skillTree;
  const spent = tree.reduce((sum, s) => sum + (s.questJobLv ? 0 : levels[`${jobId}:${s.id}`] ?? 0), 0);

  const blocked = (id: string, requires?: Record<string, number>) => {
    return Object.entries(requires ?? {}).some(([rid, need]) => (levels[`${jobId}:${rid}`] ?? 0) < need);
  };

  const order = useMemo(() => {
    return tree
      .map((s) => ({ s, lv: levels[`${jobId}:${s.id}`] ?? 0 }))
      .filter((x) => x.lv > 0 && !x.s.questJobLv);
  }, [tree, levels, jobId]);

  const setLv = (id: string, maxLv: number, next: number, requires?: Record<string, number>) => {
    if (next > 0 && blocked(id, requires)) {
      setNote("前置技能等級不夠。");
      return;
    }
    setNote("");
    setLevels((prev) => ({ ...prev, [`${jobId}:${id}`]: Math.max(0, Math.min(maxLv, next)) }));
  };

  return (
    <section className="info-section">
      <h2>技能配點模擬器</h2>
      <p className="info-planner-credit">依照內容包的技能樹與前置。任務技能不佔點數，也不能手動加。這份模擬不連正式服，只用來核對「能不能點、點了幾點」。</p>
      <div className="info-planner-controls">
        <label className="info-planner-field">
          職業
          <select
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              setNote("");
            }}
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {jobLabel(j.id)}
              </option>
            ))}
          </select>
        </label>
        <p className="info-planner-points">
          <b>{spent}</b>
          <small>已投入技能點（不含任務技能）· Job 上限 {job.maxJobLv}</small>
        </p>
      </div>
      <div className="info-planner-actions">
        <button
          type="button"
          onClick={() => {
            setLevels((prev) => {
              const next = { ...prev };
              for (const s of tree) delete next[`${jobId}:${s.id}`];
              return next;
            });
            setNote("已清空這個職業的配點。");
          }}
        >
          清空這個職業
        </button>
        {note && <span className="info-planner-message">{note}</span>}
      </div>
      <div className="info-planner-body">
        <div>
          <table className="info-planner-table">
            <tbody>
              {tree.map((s) => {
                const lv = levels[`${jobId}:${s.id}`] ?? 0;
                const name = skillById.get(s.id)?.name ?? s.id;
                const lock = blocked(s.id, s.requires);
                return (
                  <tr key={s.id} className={lv >= s.maxLv ? "is-max" : lock ? "is-blocked" : ""}>
                    <td className="info-planner-name">
                      {name}
                      <small>
                        {s.questJobLv ? `任務技能 · Job Lv${s.questJobLv}` : `最高 ${s.maxLv}`}
                        {Object.entries(s.requires ?? {}).map(([rid, need]) => ` · 前置 ${skillById.get(rid)?.name ?? rid} ${need}`)}
                      </small>
                    </td>
                    <td className="info-planner-lv">
                      <b>
                        {s.questJobLv ? s.maxLv : lv}/{s.maxLv}
                      </b>
                    </td>
                    <td className="info-planner-buttons">
                      {!s.questJobLv && (
                        <>
                          <button type="button" onClick={() => setLv(s.id, s.maxLv, lv - 1, s.requires)} disabled={lv <= 0}>
                            −
                          </button>
                          <button type="button" onClick={() => setLv(s.id, s.maxLv, lv + 1, s.requires)} disabled={lv >= s.maxLv || lock}>
                            ＋
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <aside className="info-planner-order">
          <h3>已點技能</h3>
          {order.length ? (
            <ol>
              {order.map(({ s, lv }) => (
                <li key={s.id}>
                  {skillById.get(s.id)?.name ?? s.id} {lv}
                </li>
              ))}
            </ol>
          ) : (
            <p>還沒點技能。</p>
          )}
        </aside>
      </div>
    </section>
  );
}
