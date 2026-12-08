import os
import struct
import zlib

def make_png(size, draw_fn):
    """Create an RGBA PNG byte stream of dimensions size x size."""
    rows = []
    for y in range(size):
        row = bytearray([0])  # filter type 0
        for x in range(size):
            r, g, b, a = draw_fn(x, y, size)
            row.extend((r, g, b, a))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack("!IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(raw, 9)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )

def draw_voyage_icon(x, y, size):
    """Draw a rounded dark square with an indigo compass/diamond emblem."""
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    pad = size * 0.06
    radius = size * 0.22

    # Rounded rect SDF
    qx = abs(x - cx) - (size / 2.0 - pad - radius)
    qy = abs(y - cy) - (size / 2.0 - pad - radius)
    dist = (max(qx, 0.0) ** 2 + max(qy, 0.0) ** 2) ** 0.5 + min(max(qx, qy), 0.0) - radius

    if dist > 0.7:
        return (0, 0, 0, 0)

    alpha = 255
    if dist > -0.5:
        alpha = int(max(0, min(255, (0.7 - dist) / 1.2 * 255)))

    # Base warm charcoal surface (#161614) with subtle border (#3b3832)
    r, g, b = 22, 22, 20
    if dist > -max(1.2, size * 0.04):
        r, g, b = 59, 56, 50

    # Inner compass ring
    d_center = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
    ring_r = size * 0.30
    if abs(d_center - ring_r) < max(1.0, size * 0.04):
        r, g, b = 217, 119, 69  # #d97745 terracotta

    # Compass needle (tilted diamond)
    nx = (x - cx) / (size * 0.24)
    ny = (y - cy) / (size * 0.24)
    # Rotate 45 deg
    rx = (nx + ny) * 0.7071
    ry = (-nx + ny) * 0.7071
    if abs(rx) * 2.1 + abs(ry) * 0.95 < 1.0:
        if ry < 0:
            r, g, b = 217, 119, 69  # terracotta north needle
        else:
            r, g, b = 244, 241, 234  # warm paper south needle

    return (r, g, b, alpha)

def build_ico(out_path):
    sizes = [16, 32, 48, 256]
    pngs = [make_png(s, draw_voyage_icon) for s in sizes]
    header = struct.pack("<HHH", 0, 1, len(sizes))
    offset = 6 + 16 * len(sizes)
    entries = []
    for s, data in zip(sizes, pngs):
        w = 0 if s == 256 else s
        h = 0 if s == 256 else s
        entries.append(struct.pack("<BBBBHHII", w, h, 0, 0, 1, 32, len(data), offset))
        offset += len(data)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(header + b"".join(entries) + b"".join(pngs))

if __name__ == "__main__":
    target = os.path.join(os.path.dirname(__file__), "voyage.ico")
    build_ico(target)
    print(f"Created {target}")
