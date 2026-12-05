#!/usr/bin/env python3
"""Download the CC0 assets the film scenes use.

    python3 chronos-journey-blender/film/fetch_assets.py

Reads assets.json (beside this file) and downloads into .cache/film/assets
(or $CHRONOS_FILM_ASSETS). Files that are already there are skipped, so it is
safe to run again. Sources:

- Poly Haven (https://polyhaven.com): HDRIs, PBR textures and scanned models.
- MakeHuman system assets (https://files.makehumancommunity.org): clothes, hair
  and skins for the MPFB add-on. Unpacked into the Blender profile that
  render.py uses (.cache/film/blender-user), never into your own Blender.

Everything is CC0. Nothing downloaded is committed: only the rendered frames.
"""
import concurrent.futures
import json
import os
import sys
import time
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
CACHE = os.path.join(REPO, ".cache", "film")
ASSETS = os.environ.get("CHRONOS_FILM_ASSETS", os.path.join(CACHE, "assets"))
API = "https://api.polyhaven.com"
AGENT = {"User-Agent": "asset-fetch-script/1.0"}
MAKEHUMAN = (
    "https://files.makehumancommunity.org/asset_packs/"
    "makehuman_system_assets/makehuman_system_assets_cc0.zip"
)
TEXTURE_MAPS = ("Diffuse", "nor_gl", "arm", "Rough", "Displacement")


def fetch(url, handle, tries=4):
    """Open url and pass the response to handle; retry on a stalled or failed connection."""
    for attempt in range(tries):
        try:
            request = urllib.request.Request(url, headers=AGENT)
            with urllib.request.urlopen(request, timeout=60) as r:
                return handle(r)
        except OSError:
            if attempt == tries - 1:
                raise
            time.sleep(2 * (attempt + 1))


def get_json(url):
    return fetch(url, json.load)


def download(job):
    url, path, size = job
    if os.path.isfile(path) and (not size or os.path.getsize(path) == size):
        return 0
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".part"

    def save(r):
        with open(tmp, "wb") as f:
            while chunk := r.read(1 << 20):
                f.write(chunk)

    fetch(url, save)
    os.replace(tmp, path)
    return os.path.getsize(path)


def jobs_for(kind, asset, res):
    files = get_json(f"{API}/files/{asset}")
    root = os.path.join(ASSETS, "polyhaven", kind, asset)
    out = []
    if kind == "hdris":
        f = files["hdri"][res]["hdr"]
        out.append((f["url"], os.path.join(root, f"{asset}_{res}.hdr"), f["size"]))
    elif kind == "textures":
        for name in TEXTURE_MAPS:
            f = files.get(name, {}).get(res, {}).get("jpg")
            if f:
                out.append((f["url"], os.path.join(root, f"{name}.jpg"), f["size"]))
    else:
        f = files["gltf"][res]["gltf"]
        out.append((f["url"], os.path.join(root, f"{asset}.gltf"), f["size"]))
        for rel, inc in f.get("include", {}).items():
            if ".." in rel or rel.startswith("/"):
                raise ValueError(f"unsafe path in {asset}: {rel}")
            out.append((inc["url"], os.path.join(root, rel), inc["size"]))
    return out


def makehuman():
    data = os.path.join(
        CACHE, "blender-user", "extensions", ".user", "blender_org", "mpfb", "data"
    )
    if os.path.isdir(os.path.join(data, "clothes")):
        return
    archive = os.path.join(ASSETS, "makehuman", "system_assets.zip")
    print("MakeHuman system assets (about 280 MB)...")
    download((MAKEHUMAN, archive, 0))
    with zipfile.ZipFile(archive) as z:
        for name in z.namelist():
            if ".." in name or name.startswith("/"):
                raise ValueError(f"unsafe path in archive: {name}")
        z.extractall(data)


def main():
    manifest = json.load(open(os.path.join(HERE, "assets.json")))
    wanted = [
        (kind, asset, res)
        for kind in ("hdris", "textures", "models")
        for asset, res in manifest[kind].items()
    ]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        lists = list(pool.map(lambda w: jobs_for(*w), wanted))
        jobs = [j for group in lists for j in group]
        done = sum(pool.map(download, jobs))
    # Each texture's real-world size, so materials map it at true scale.
    catalogue = get_json(f"{API}/assets?t=textures")
    for asset in manifest["textures"]:
        metres = catalogue[asset]["dimensions"][0] / 1000
        path = os.path.join(ASSETS, "polyhaven", "textures", asset, "size.json")
        with open(path, "w") as f:
            json.dump({"metres": round(metres, 3)}, f)
    print(f"Poly Haven: {len(wanted)} assets, {len(jobs)} files, {done / 1e6:.0f} MB new")
    if "--no-makehuman" not in sys.argv:
        makehuman()
    print("Assets are in", ASSETS)


if __name__ == "__main__":
    main()
