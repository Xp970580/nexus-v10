import concurrent.futures
import json
import re
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "v8" / "assets" / "resources-data.js"
REPORT = ROOT / "scripts" / "reports" / "link-check-report.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"

text = DATA.read_text(encoding="utf-8")
rows = re.findall(r"id:\s*'([^']+)'[\s\S]*?url:\s*'([^']+)'", text)
# JSON-style fallback for newly appended entries
rows += re.findall(r'"id":\s*"([^"]+)"[\s\S]*?"url":\s*"([^"]+)"', text)
seen = {}
for rid, url in rows:
    seen.setdefault(rid, url)

def check(item):
    rid, url = item
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return {"id": rid, "url": url, "status": r.status, "ok": 200 <= r.status < 400}
    except urllib.error.HTTPError as e:
        return {"id": rid, "url": url, "status": e.code, "ok": 200 <= e.code < 400, "error": "HTTP"}
    except Exception as e:
        return {"id": rid, "url": url, "status": None, "ok": False, "error": type(e).__name__}

with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    results = list(pool.map(check, sorted(seen.items())))

ok = [r for r in results if r["ok"]]
bad = [r for r in results if not r["ok"]]
REPORT.parent.mkdir(parents=True, exist_ok=True)
REPORT.write_text(json.dumps({"checkedAt": date.today().isoformat(), "total": len(results), "ok": len(ok), "bad": len(bad), "results": results}, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"total={len(results)} ok={len(ok)} bad={len(bad)} report={REPORT}")
for r in bad:
    print(f"BAD {r['id']} {r['status']} {r.get('error','')} {r['url']}")
