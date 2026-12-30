#!/usr/bin/env python3
"""把这个仓库里的衣服和插件装进本机的 CrossPet。Mac 和 Windows 共用。

用法：sync.py [--no-pull] [--check]
  先从 GitHub 拉最新版（没网或没装 git 就用手上这份），再把有变化的文件装过去。
  只碰 manifest.json 里列的衣服和插件，别的角色、设置、好感度都不动。
  被换掉的旧文件留一份在 CrossPet 数据目录的 xiaoke-backup 里（只留最近一次）。
"""
import hashlib, json, os, shutil, subprocess, sys, time
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
RECORD = "xiaoke-sync.json"   # 记着上次装了哪些文件，删掉的动作才知道该清


def data_dir():
    if os.environ.get("CROSSPET_DATA_DIR"):
        return Path(os.environ["CROSSPET_DATA_DIR"])
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData/Local") / "CrossPet"
    if sys.platform == "darwin":
        return Path.home() / "Library/Application Support/CrossPet"
    return Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share") / "crosspet"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def pull():
    if not (REPO / ".git").exists():
        print("这份不是用 git 下载的，跳过更新，直接装手上这份。")
        return
    git = shutil.which("git")
    if not git:
        print("没找到 git，跳过更新，直接装手上这份。")
        return
    print("正在从 GitHub 拉最新版……", flush=True)
    r = subprocess.run([git, "-C", str(REPO), "pull", "--ff-only"])
    if r.returncode:
        print("没拉到新版（没网、没登录，或者这台电脑上改过仓库里的文件）。先装手上这份。")


def safe(rel):
    """只许写进 characters/claude-xiaoke-* 和 plugins/xiaoke-*，挡掉写错或带 .. 的路径"""
    p = rel.split("/")
    return (len(p) == 3 and not any(x in ("", ".", "..") or "\\" in x or ":" in x for x in p)
            and ((p[0] == "characters" and p[1].startswith("claude-xiaoke-"))
                 or (p[0] == "plugins" and p[1].startswith("xiaoke-"))))


def put(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_name("." + dst.name + ".tmp")
    shutil.copyfile(src, tmp)
    for i in range(10):   # Windows 上桌宠可能正读着这张图，等一下再换
        try:
            os.replace(tmp, dst)
            return
        except PermissionError:
            if i == 9:
                tmp.unlink()
                raise
            time.sleep(.3)


def main():
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")
    check = "--check" in sys.argv
    if not check and "--no-pull" not in sys.argv:
        pull()
    data = data_dir()
    if not data.is_dir():
        print(f"没找到 CrossPet 的数据目录：{data}\n先装好 CrossPet 并打开一次，再来同步。")
        return 1
    m = load(REPO / "manifest.json")
    files = m.get("files") or {}
    bad = [f for f in files if not safe(f)]
    if not files or bad:
        print("清单 manifest.json 有问题，什么都没改。", *bad[:3])
        return 1
    broken = [f for f, h in files.items() if not (REPO / f).is_file() or sha(REPO / f) != h]
    if broken:
        print(f"下载下来的文件和清单对不上（{len(broken)} 个，比如 {broken[0]}），什么都没改。再同步一次试试。")
        return 1
    old = load(data / RECORD)
    change = [f for f, h in files.items() if not (data / f).is_file() or sha(data / f) != h]
    gone = [f for f in old.get("files", []) if safe(f) and f not in files and (data / f).is_file()]
    print(f"仓库版本 {m.get('version', '?')}，这台电脑上次装的是 {old.get('version', '（还没装过）')}。")
    if check:
        print(f"要更新 {len(change)} 个文件，要清掉 {len(gone)} 个。只看不改，到此为止。")
        return 0
    if change or gone:
        backup = data / "xiaoke-backup"
        saved = [f for f in change + gone if (data / f).is_file()]
        if saved:
            shutil.rmtree(backup, ignore_errors=True)
            for f in saved:
                (backup / f).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(data / f, backup / f)
        # character.json 最后写：图齐了再让她认这件衣服
        for f in sorted(change, key=lambda f: f.endswith("character.json")):
            put(REPO / f, data / f)
        for f in gone:
            (data / f).unlink()
            try:
                (data / f).parent.rmdir()   # 空了才删得掉
            except OSError:
                pass
    left = [f for f, h in files.items() if sha(data / f) != h]
    if left:
        print(f"有 {len(left)} 个文件没装对，比如 {left[0]}。再跑一次试试。")
        return 1
    (data / RECORD).write_text(json.dumps({"version": m.get("version"), "at": time.strftime("%Y-%m-%d %H:%M:%S"),
                                           "files": sorted(files)}, ensure_ascii=False, indent=1), encoding="utf-8")
    if not (change or gone):
        print("已经是最新的，没有要改的。")
        return 0
    print(f"装好了：更新 {len(change)} 个文件，清掉 {len(gone)} 个。")
    if any(f.endswith("character.json") or f.endswith(".webp") for f in change + gone):
        print("退出 CrossPet 再打开，新衣服和新动作就都在了。")
    if any(f.startswith("plugins/") for f in change):
        print("插件有更新：打开 设置 → 通用 → 本地插件，看一眼再点「信任并启用」。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
