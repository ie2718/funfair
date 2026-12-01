"""Build the local, self-contained texture and botanical assets from Poly Haven CC0 sources."""
import concurrent.futures
import io
import json
import struct
from pathlib import Path

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "assets"
ROOT.mkdir(exist_ok=True)


def fetch(url):
    response = requests.get(url, timeout=45)
    response.raise_for_status()
    return response.content


def catalogue(name):
    return json.loads(fetch("https://api.polyhaven.com/files/" + name))


def photo(data, size=1024):
    image = Image.open(io.BytesIO(data)).convert("RGB")
    image.thumbnail((size, size), Image.Resampling.LANCZOS)
    return image


def surface(name, prefix, size):
    files = catalogue(name)
    for key, suffix in [("Diffuse", "color"), ("nor_gl", "normal")]:
        im = photo(fetch(files[key]["1k"]["jpg"]["url"]), size)
        im.save(ROOT / f"{prefix}-{suffix}.jpg", quality=86, optimize=True)


def panorama():
    uri = catalogue("mossy_forest")["tonemapped"]["url"]
    photo(fetch(uri), 2560).save(ROOT / "woodland-light.jpg", quality=88, optimize=True)


def model(name, stem, size):
    files = catalogue(name)
    variant = files["gltf"]["1k"]["gltf"]
    doc = json.loads(fetch(variant["url"]))
    includes = variant["include"]
    binary = bytearray(fetch(includes[doc["buffers"][0]["uri"]]["url"]))
    mask = None
    if "Alpha" in files:
        mask = Image.open(io.BytesIO(fetch(files["Alpha"]["1k"]["jpg"]["url"]))).convert("L")
    for img in doc["images"]:
        uri = img.pop("uri")
        image = photo(fetch(includes[uri]["url"]), size)
        stream = io.BytesIO()
        if "_diff_" in uri and mask is not None:
            alpha = mask.resize(image.size, Image.Resampling.LANCZOS)
            image.putalpha(alpha)
            image.save(stream, "PNG", optimize=True)
            mime = "image/png"
        else:
            image.save(stream, "JPEG", quality=87, optimize=True)
            mime = "image/jpeg"
        binary.extend(b"\0" * (-len(binary) % 4))
        data = stream.getvalue()
        img["mimeType"] = mime
        img["bufferView"] = len(doc["bufferViews"])
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(data)
    binary.extend(b"\0" * (-len(binary) % 4))
    doc["buffers"] = [{"byteLength": len(binary)}]
    doc["asset"]["copyright"] = "CC0, Poly Haven: https://polyhaven.com/a/" + name
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    output = struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(binary))
    output += struct.pack("<I4s", len(header), b"JSON") + header
    output += struct.pack("<I4s", len(binary), b"BIN\0") + binary
    (ROOT / (stem + ".glb")).write_bytes(output)


if __name__ == "__main__":
    jobs = [(surface, ("rock_face_03", "sandstone", 1024)), (surface, ("mossy_rock", "lichen", 768)),
            (surface, ("forest_leaves_02", "floor", 1024)), (surface, ("forrest_ground_01", "understory", 1024)), (surface, ("tree_bark_03", "bark", 768)),
            (panorama, ()), (model, ("shrub_03", "shrubs", 768)), (model, ("fern_02", "ferns", 768)),
            (model, ("rock_moss_set_01", "boulders", 1024))]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for job in [pool.submit(fn, *args) for fn, args in jobs]:
            job.result()
