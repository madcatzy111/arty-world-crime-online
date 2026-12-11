#!/usr/bin/env python3
"""Read-only audit of embedded GLB images used by the Android 10 startup path."""
import json
import struct
from pathlib import Path

ROOT = Path("source/public/assets/models/mint")
TARGETS = ["supermarket.glb", "storefront-row.glb", "apartment.glb", "pedestrian.glb"]

def image_info(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        w, h = struct.unpack_from(">II", data, 16)
        return "png", w, h
    if data.startswith(b"\xff\xd8"):
        i = 2
        while i + 4 <= len(data):
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            i += 2
            if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
                continue
            if i + 2 > len(data):
                break
            size = int.from_bytes(data[i:i+2], "big")
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF) and i + 7 <= len(data):
                h, w = struct.unpack_from(">HH", data, i + 3)
                return "jpeg", w, h
            if size < 2:
                break
            i += size
        return "jpeg", None, None
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return "webp", None, None
    if data.startswith(b"GIF8"):
        return "gif", None, None
    return data[:16].hex(), None, None

for name in TARGETS:
    path = ROOT / name
    if not path.exists():
        print(f"[GLB-TEXTURE-AUDIT] {name}: MISSING")
        continue
    raw = path.read_bytes()
    if raw[:4] != b"glTF" or len(raw) < 20:
        print(f"[GLB-TEXTURE-AUDIT] {name}: INVALID GLB HEADER")
        continue
    version, total = struct.unpack_from("<II", raw, 4)
    json_len, chunk_type = struct.unpack_from("<I4s", raw, 12)
    if version != 2 or chunk_type != b"JSON" or 20 + json_len > len(raw):
        print(f"[GLB-TEXTURE-AUDIT] {name}: INVALID GLB JSON CHUNK")
        continue
    doc = json.loads(raw[20:20+json_len].decode("utf-8").rstrip("\x00 "))
    binary_start = 20 + json_len
    binary = b""
    if binary_start + 8 <= len(raw):
        bin_len, bin_type = struct.unpack_from("<I4s", raw, binary_start)
        if bin_type == b"BIN\x00":
            binary = raw[binary_start+8:binary_start+8+bin_len]
    views = doc.get("bufferViews", [])
    images = doc.get("images", [])
    print(f"[GLB-TEXTURE-AUDIT] {name}: bytes={len(raw)} images={len(images)} textures={len(doc.get('textures', []))} materials={len(doc.get('materials', []))}")
    for index, image in enumerate(images):
        mime = image.get("mimeType", "unspecified")
        view_index = image.get("bufferView")
        if view_index is None or view_index >= len(views):
            print(f"  image[{index}] mime={mime} uri={image.get('uri', 'none')} bufferView=none")
            continue
        view = views[view_index]
        offset = int(view.get("byteOffset", 0))
        length = int(view.get("byteLength", 0))
        payload = binary[offset:offset+length]
        kind, width, height = image_info(payload)
        expected = {"image/png": "png", "image/jpeg": "jpeg", "image/webp": "webp"}.get(mime)
        match = "ok" if expected is None or expected == kind else "MIME-MAGIC-MISMATCH"
        print(f"  image[{index}] mime={mime} actual={kind} size={width}x{height} bytes={len(payload)} {match}")
