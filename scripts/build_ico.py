import os
import struct

def png_to_ico_entry_bmp_or_png(png_path, size):
    with open(png_path, 'rb') as f:
        return f.read()

# Note: Windows Vista+, Electron nativeImage, and electron-builder/makensis/rcedit support PNG-encoded ICO images,
# OR we can write raw BGRA DIB for <=64px if needed. Let's inspect pixels via PowerShell or write PNG frames in ICO.
# Actually let's build BMP-DIB for 16, 32, 48, 64 from a raw BGRA dump or write PNGs (Windows 10/11 & NSIS 3+ & rcedit 2+ support PNG ICOs!).
# Even safer: let's read raw BGRA passed from PowerShell or generate ICO using pure BMP DIB for <= 64 and PNG for 256!
raw_sizes = [16, 32, 48, 64]
entries = []

for s in raw_sizes:
    raw_path = f'build/icon_{s}.bgra'
    with open(raw_path, 'rb') as f:
        bgra = f.read()
    # ICO BMP DIB stores rows bottom-up, with BITMAPINFOHEADER (40 bytes) where biHeight = s * 2 (color + AND mask)
    row_bytes = s * 4
    flipped = bytearray()
    for y in range(s - 1, -1, -1):
        start = y * row_bytes
        flipped.extend(bgra[start:start + row_bytes])
    # AND mask (1 bit per pixel, padded to 4-byte boundary per row)
    mask_row_bytes = ((s + 31) // 32) * 4
    and_mask = bytes(mask_row_bytes * s)
    header = struct.pack(
        '<IIIHHIIIIII',
        40,         # biSize
        s,          # biWidth
        s * 2,      # biHeight (includes XOR + AND masks)
        1,          # biPlanes
        32,         # biBitCount
        0,          # biCompression (BI_RGB)
        len(flipped) + len(and_mask),
        0, 0, 0, 0
    )
    dib_data = header + bytes(flipped) + and_mask
    entries.append((s, 32, dib_data))

# 256x256 as PNG inside ICO (standard Windows ICO format for 256x256)
with open('build/icon_256.png', 'rb') as f:
    png256 = f.read()
entries.append((256, 32, png256))

# Write ICO file
ico_header = struct.pack('<HHH', 0, 1, len(entries))
offset = 6 + 16 * len(entries)
dir_entries = bytearray()
payload = bytearray()

for s, bpp, data in entries:
    w_byte = 0 if s >= 256 else s
    h_byte = 0 if s >= 256 else s
    dir_entries.extend(struct.pack(
        '<BBBBHHII',
        w_byte,
        h_byte,
        0,      # bColorCount
        0,      # bReserved
        1,      # wPlanes
        bpp,    # wBitCount
        len(data),
        offset
    ))
    offset += len(data)
    payload.extend(data)

with open('build/icon.ico', 'wb') as f:
    f.write(ico_header + bytes(dir_entries) + bytes(payload))

print(f'Generated build/icon.ico ({os.path.getsize("build/icon.ico")} bytes) with {len(entries)} sizes.')
