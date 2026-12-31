#!/usr/bin/env python3
"""Build a slim public catalog from the GPL client pack published by playpq.com."""
import json
import re
from pathlib import Path

ROOT = Path("/tmp/pqsrc/ro-idle-client-src-8338bdade")
PACK_PATH = ROOT / "src/game/data/pack.json"
OUT = Path("/workspace/src/data/catalog.json")

ALWAYS_OPEN = {
    1750, 1751, 501, 502, 503, 504, 645, 656, 657, 601, 602, 715, 716, 717, 713,
    1201, 2301,
    6240, 6241, 7619, 7620, 12208, 12210, 12900, 12902, 12920, 12921, 16393, 16394, 16395, 16396,
}
HD_PACK = {6240, 6241, 16393, 16394, 16395, 16396}
# 官網不列：贊助商城原版道具與高濃縮包（customItems.ts PACK_REWARD_ITEMS）
PACK_REWARD = HD_PACK | {12208, 12900, 12210, 12902, 7619, 12920, 7620, 12921}
CUSTOM_MIN = 900000

UPPER_OF = {
    "novice": "novice_high",
    "swordman": "swordman_high", "mage": "mage_high", "archer": "archer_high",
    "acolyte": "acolyte_high", "thief": "thief_high", "merchant": "merchant_high",
    "knight": "lord_knight", "wizard": "high_wizard", "hunter": "sniper",
    "assassin": "assassin_cross", "priest": "high_priest", "blacksmith": "whitesmith",
    "crusader": "paladin", "monk": "champion", "rogue": "stalker", "sage": "professor",
    "bard": "clown", "dancer": "gypsy", "alchemist": "creator",
}
BASE_OF = {u: b for b, u in UPPER_OF.items()}

SLOT_NAMES = {
    "weapon": "武器", "shield": "盾牌", "armor": "鎧甲", "garment": "披肩", "shoes": "鞋子",
    "headTop": "頭上", "headMid": "頭中", "headLow": "頭下", "accessory1": "飾品", "accessory2": "飾品", "ammo": "彈藥",
}
CARD_SLOTS = {
    "weapon": "武器", "shield": "盾牌", "armor": "鎧甲", "garment": "披肩",
    "shoes": "鞋子", "headgear": "頭飾", "accessory": "飾品",
}
WEAPON_NAMES = {
    "fist": "空手", "dagger": "短劍", "1hSword": "單手劍", "2hSword": "雙手劍",
    "1hSpear": "單手矛", "2hSpear": "雙手矛", "1hAxe": "單手斧", "2hAxe": "雙手斧",
    "mace": "鈍器", "2hMace": "雙手鈍器", "staff": "手杖", "2hStaff": "雙手杖",
    "bow": "弓", "knuckle": "拳套", "instrument": "樂器", "whip": "鞭子", "book": "書", "katar": "拳刃",
}
ELEMENT_NAMES = {
    "neutral": "無", "water": "水", "earth": "地", "fire": "火", "wind": "風",
    "poison": "毒", "holy": "聖", "dark": "暗", "ghost": "念", "undead": "不死",
}
RACE_NAMES = {
    "formless": "無形", "undead": "不死", "brute": "動物", "plant": "植物", "insect": "昆蟲",
    "fish": "魚貝", "demon": "惡魔", "demihuman": "人形", "angel": "天使", "dragon": "龍族",
}
SIZE_NAMES = {"small": "小型", "medium": "中型", "large": "大型"}
CATEGORY_NAMES = {
    "consumable": "消耗品", "ammo": "箭矢", "card": "卡片", "material": "材料", "etc": "其他", "equipment": "裝備",
}
LAYOUT_NOTICE = "原訂 12 月 28 日凌晨的介面切換已取消，保留「舊版」、「新版」、「測試版」。新版預設畫面不變。想調整畫面，可在齒輪的「自訂上方按鈕」逐項勾選。"


def num(v):
    return v if isinstance(v, int) else None


def reachable_monsters(pack):
    mobs = set()
    for m in pack["maps"]:
        for s in list(m.get("spawns") or []) + list(m.get("timed") or []):
            mid = num(s.get("monsterId"))
            if mid is not None:
                mobs.add(mid)
    by_id = {m["id"]: m for m in pack["monsters"]}
    changed = True
    while changed:
        changed = False
        for mid in list(mobs):
            for sk in by_id.get(mid, {}).get("skills") or []:
                if sk.get("skill") not in ("NPC_SUMMONSLAVE", "NPC_METAMORPHOSIS", "NPC_SUMMONMONSTER"):
                    continue
                for v in sk.get("vals") or []:
                    n = num(v)
                    if n is not None and n in by_id and n not in mobs:
                        mobs.add(n)
                        changed = True
    return mobs


def stage_closed(pack, mobs):
    open_ids = set(ALWAYS_OPEN)
    for it in pack["items"]:
        if it["id"] >= CUSTOM_MIN:
            open_ids.add(it["id"])

    def add(raw):
        n = num(raw)
        if n is None or n in open_ids:
            return False
        open_ids.add(n)
        return True

    by_id = {m["id"]: m for m in pack["monsters"]}
    for mid in mobs:
        m = by_id.get(mid)
        if not m:
            continue
        for d in list(m.get("drops") or []) + list(m.get("mvpDrops") or []):
            add(d.get("itemId"))
        card = m.get("card") or {}
        add(card.get("itemId"))
    for s in pack["shops"]:
        for x in s.get("items") or []:
            add(x.get("itemId"))
    for p in pack.get("pets") or []:
        if num(p.get("mob")) in mobs:
            add(p.get("egg"))
            add(p.get("food"))
            add(p.get("equip"))
            add(p.get("tame"))
    skills = set()
    for j in pack["jobs"]:
        for s in j.get("skillTree") or []:
            skills.add(str(s.get("id") if isinstance(s, dict) else s))
    items = {i["id"]: i for i in pack["items"]}

    def walk_bonus(x, gained):
        if isinstance(x, list):
            for v in x:
                walk_bonus(v, gained)
            return
        if not isinstance(x, dict):
            return
        for k, v in x.items():
            if k == "itemId" and add(v):
                gained[0] = True
            else:
                walk_bonus(v, gained)

    changed = True
    while changed:
        changed = False
        for r in pack.get("produce") or []:
            if num(r.get("item")) in open_ids or str(r.get("skill")) not in skills:
                continue
            if all(num(m.get("item") if "item" in m else m.get("itemId")) in open_ids for m in r.get("mats") or []):
                if add(r.get("item")):
                    changed = True
        for r in pack.get("npcCraft") or []:
            if num(r.get("out")) in open_ids:
                continue
            mats = list(r.get("mats") or []) + list(r.get("keep") or [])
            if all(num(m.get("itemId")) in open_ids for m in mats) and add(r.get("out")):
                changed = True
        for r in pack.get("arrows") or []:
            if num(r.get("source")) in open_ids:
                for m in r.get("make") or []:
                    if add(m.get("itemId")):
                        changed = True
        for iid in list(open_ids):
            it = items.get(iid)
            if not it:
                continue
            bundle = (it.get("effect") or {}).get("bundle") if isinstance(it.get("effect"), dict) else None
            if bundle and add(bundle.get("itemId")):
                changed = True
            gained = [False]
            walk_bonus(it.get("bonuses"), gained)
            if gained[0]:
                changed = True
        for it in pack["items"]:
            bundle = (it.get("effect") or {}).get("bundle") if isinstance(it.get("effect"), dict) else None
            if bundle and num(bundle.get("itemId")) in open_ids and add(it["id"]):
                changed = True
    return {i["id"] for i in pack["items"] if i["id"] not in open_ids}


def slim_item(it, affix):
    cat = it["category"]
    out = {
        "id": it["id"],
        "name": it["name"],
        "category": cat,
        "weight": it.get("weight", 0),
        "buy": it.get("buy", 0),
        "sell": it.get("sell", 0),
        "desc": it.get("desc") or "",
    }
    if it.get("aliases"):
        out["aliases"] = it["aliases"]
    if it.get("key"):
        out["key"] = it["key"]
    if it.get("unidentifiedName"):
        out["unidentifiedName"] = it["unidentifiedName"]
    if it.get("noSell"):
        out["noSell"] = True
    if cat == "equipment":
        out.update({
            "slots": it.get("slots") or [],
            "weaponType": it.get("weaponType"),
            "weaponLevel": it.get("weaponLevel"),
            "atk": it.get("atk") or 0,
            "def": it.get("def") or 0,
            "equipLevel": it.get("equipLevel") or 0,
            "jobs": it.get("jobs"),
            "cardSlots": it.get("cardSlots") or 0,
            "refineable": bool(it.get("refineable")),
        })
        if it.get("bonuses"):
            out["bonuses"] = it["bonuses"]
    elif cat == "card":
        out["slotType"] = it.get("slotType")
        aff = affix.get(str(it["id"]))
        if aff:
            out["affix"] = aff.get("text") or ""
        if it.get("bonuses"):
            out["bonuses"] = it["bonuses"]
    elif cat == "consumable":
        effect = it.get("effect") if isinstance(it.get("effect"), dict) else {}
        if effect.get("box"):
            out["box"] = effect["box"]
        if effect.get("bundle"):
            out["bundle"] = effect["bundle"]
        if it.get("useLevel"):
            out["useLevel"] = it["useLevel"]
        if it.get("useJobs"):
            out["useJobs"] = it["useJobs"]
    elif cat == "ammo":
        out["atk"] = it.get("atk") or 0
        out["element"] = it.get("element")
        out["weaponTypes"] = it.get("weaponTypes") or []
    return out


def slim_monster(m):
    out = {
        "id": m["id"], "name": m["name"], "lv": m.get("lv"), "hp": m.get("hp"),
        "atk": m.get("atk"), "def": m.get("def"), "mdef": m.get("mdef"),
        "size": m.get("size"), "race": m.get("race"), "element": m.get("element"),
        "elementLv": m.get("elementLv"), "baseExp": m.get("baseExp"), "jobExp": m.get("jobExp"),
        "range": m.get("range"), "behavior": m.get("behavior"),
        "drops": m.get("drops") or [],
    }
    if m.get("aliases"):
        out["aliases"] = m["aliases"]
    if m.get("key"):
        out["key"] = m["key"]
    if m.get("boss"):
        out["boss"] = m["boss"]
    if m.get("mvpDrops"):
        out["mvpDrops"] = m["mvpDrops"]
    if m.get("card"):
        out["card"] = m["card"]
    if m.get("stats"):
        out["stats"] = m["stats"]
    return out


def slim_map(m):
    return {
        "id": m["id"], "name": m["name"], "type": m.get("type"),
        "spawns": m.get("spawns") or [], "timed": m.get("timed") or [],
        "connections": m.get("connections") or [],
        "teleportAllowed": bool(m.get("teleportAllowed")),
        "safe": bool(m.get("safe")),
        "description": m.get("description") or "",
    }


def slim_job(j):
    return {
        "id": j["id"], "name": j["name"], "maxJobLv": j.get("maxJobLv"),
        "baseWeight": j.get("baseWeight"), "baseHp": j.get("baseHp"), "baseSp": j.get("baseSp"),
        "skillTree": j.get("skillTree") or [], "jobBonus": j.get("jobBonus") or [],
        "jobChange": j.get("jobChange"),
    }


def slim_skill(s):
    keys = ["id", "name", "maxLv", "kind", "sp", "castMs", "delayMs", "cooldownMs", "durationMs", "hp", "zeny", "weapons", "ammo", "ammoType", "status", "descs", "element", "attackType"]
    return {k: s.get(k) for k in keys if s.get(k) not in (None, [], {})}


def extract_updates():
    updates = []
    for name in ("2026-12.ts", "2026-11.ts", "2026-10.ts"):
        text = (ROOT / "src/ui/updateLogData" / name).read_text()
        text = text.replace("LAYOUT_CHANGE_NOTICE", json.dumps(LAYOUT_NOTICE, ensure_ascii=False))
        for m in re.finditer(
            r"date:\s*'(\d{4}-\d{2}-\d{2})'[\s\S]*?version:\s*'([^']*)'[\s\S]*?(?:release:\s*'([^']*)'[\s\S]*?)?title:\s*'([^']*)'[\s\S]*?changes:\s*\[([\s\S]*?)\]\s*,?\s*\}",
            text,
        ):
            date, version, release, title, body = m.groups()
            changes = re.findall(r"'((?:\\'|[^'])*)'|\"((?:\\\"|[^\"])*)\"", body)
            lines = []
            for a, b in changes:
                raw = a or b
                raw = raw.replace("\\'", "'").replace('\\"', '"').replace("\\n", " ")
                if raw.strip():
                    lines.append(raw)
            updates.append({
                "date": date,
                "version": version,
                "release": release or "",
                "title": title,
                "changes": lines,
            })
    updates = [u for u in updates if u["date"] >= "2026-12-16"]
    updates.sort(key=lambda u: u["date"], reverse=True)
    return updates


def extract_topics():
    text = (ROOT / "src/ui/MechanicsGuide.tsx").read_text()
    start = text.find("export const mechanicsTopics")
    if start < 0:
        return []
    body = text[start:]
    topics = []
    for m in re.finditer(
        r"\{\s*id:\s*'([^']+)',\s*group:\s*'([^']+)',\s*title:\s*'([^']+)',\s*text:\s*(?:'((?:\\'|[^'])*)'|`([^`]*)`)",
        body,
    ):
        tid, group, title, plain, templ = m.groups()
        raw = plain if plain is not None else templ
        raw = raw.replace("\\'", "'").replace("\\n", "\n")
        raw = re.sub(r"\$\{[^}]*\}", "", raw)
        topics.append({"id": tid, "group": group, "title": title, "text": raw.strip()})
    return topics


def main():
    pack = json.loads(PACK_PATH.read_text())
    mobs = reachable_monsters(pack)
    closed = stage_closed(pack, mobs)
    hidden = {i["id"] for i in pack["items"] if i["id"] >= CUSTOM_MIN or i["id"] in PACK_REWARD}
    public_ids = {i["id"] for i in pack["items"] if i["id"] not in hidden and i["id"] not in closed}
    affix = pack.get("cardAffix") or {}
    items = [slim_item(i, affix) for i in pack["items"] if i["id"] in public_ids]
    items.sort(key=lambda i: i["id"])
    monsters = [slim_monster(m) for m in pack["monsters"] if m["id"] in mobs]
    monsters.sort(key=lambda m: m["id"])
    maps = [slim_map(m) for m in pack["maps"]]
    jobs = [slim_job(j) for j in pack["jobs"]]
    skills = [slim_skill(s) for s in pack["skills"]]
    pets = []
    for p in pack.get("pets") or []:
        if p.get("mob") in mobs:
            pets.append({**p, "id": p["mob"]})
    non_eq = [i for i in items if i["category"] != "equipment"]
    eq = [i for i in items if i["category"] == "equipment"]
    catalog = {
        "meta": {
            "game": "P文字冒險Q",
            "source": "https://playpq.com/source/ro-idle-client-src-8338bdade.tar.gz",
            "revision": "8338bdade",
            "license": "GPL-3.0-only",
            "worldOpened": "2026-12-16",
            "stage": 18,
            "notice": LAYOUT_NOTICE,
            "counts": {
                "jobs": len(jobs),
                "skills": len(skills),
                "monsters": len(monsters),
                "items": len(non_eq),
                "equipment": len(eq),
                "maps": len(maps),
                "pets": len(pets),
            },
            "names": {
                "slot": SLOT_NAMES,
                "cardSlot": CARD_SLOTS,
                "weapon": WEAPON_NAMES,
                "element": ELEMENT_NAMES,
                "race": RACE_NAMES,
                "size": SIZE_NAMES,
                "category": CATEGORY_NAMES,
            },
            "upperOf": UPPER_OF,
            "rebirth": {"minBaseLv": 99, "minJobLv": 50, "zeny": 1285000, "statPoints": 100},
        },
        "items": items,
        "monsters": monsters,
        "maps": maps,
        "jobs": jobs,
        "skills": skills,
        "pets": pets,
        "shops": [
            {"id": s["id"], "town": s.get("town"), "name": s["name"], "items": s.get("items") or []}
            for s in pack["shops"]
        ],
        "produce": pack.get("produce") or [],
        "arrows": pack.get("arrows") or [],
        "npcCraft": pack.get("npcCraft") or [],
        "refine": pack.get("refine") or {},
        "updates": extract_updates(),
        "mechanics": extract_topics(),
    }
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")))
    print("wrote", OUT, "bytes", OUT.stat().st_size)
    print("counts", catalog["meta"]["counts"])
    print("updates", len(catalog["updates"]), "mechanics", len(catalog["mechanics"]))
    print("closed", len(closed), "hidden custom", len(hidden))


if __name__ == "__main__":
    main()
