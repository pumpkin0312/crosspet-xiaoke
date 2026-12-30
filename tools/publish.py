#!/usr/bin/env python3
"""重算 manifest.json 并定版本号（日期.当天第几版）。改了衣服或插件后先跑它，再提交、推送。"""
import hashlib, json, re, sys, time
from pathlib import Path
R = Path(__file__).resolve().parent.parent
files = {}
for top, pre in (("characters", "claude-xiaoke-"), ("plugins", "xiaoke-")):
    for d in sorted((R / top).iterdir()):
        if d.name.startswith("."): continue
        if not d.is_dir() or not d.name.startswith(pre): sys.exit(f"{d} 的名字不对，要以 {pre} 开头")
        for f in sorted(d.iterdir()):
            if f.name.startswith("."): continue
            if f.is_dir(): sys.exit(f"{f}：不支持子文件夹")
            files[f"{top}/{d.name}/{f.name}"] = hashlib.sha256(f.read_bytes()).hexdigest()
p = R / "manifest.json"
old = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
if old.get("files") == files: sys.exit("没有变化，版本不动：" + old["version"])
day = time.strftime("%Y.%m.%d")
m = re.fullmatch(re.escape(day) + r"-(\d+)", old.get("version", ""))
v = f"{day}-{int(m[1]) + 1 if m else 1}"
p.write_text(json.dumps({"version": v, "files": files}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("新版本", v, "，共", len(files), "个文件")
