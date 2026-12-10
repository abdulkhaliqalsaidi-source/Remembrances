Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path "build" | Out-Null

function Draw-AthkarBitmap {
    param([int]$Size)
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = $Size * 0.06
    $w = $Size - (2 * $pad)
    $rad = $Size * 0.22

    # Rounded square path
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $rad * 2
    $path.AddArc($pad, $pad, $d, $d, 180, 90)
    $path.AddArc($pad + $w - $d, $pad, $d, $d, 270, 90)
    $path.AddArc($pad + $w - $d, $pad + $w - $d, $d, $d, 0, 90)
    $path.AddArc($pad, $pad + $w - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    # Emerald gradient background
    $rect = New-Object System.Drawing.RectangleF($pad, $pad, $w, $w)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(255, 34, 120, 48),
        [System.Drawing.Color]::FromArgb(255, 16, 66, 26),
        45
    )
    $g.FillPath($bgBrush, $path)

    # Subtle gold border
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 224, 184, 76), [Math]::Max(1.2, $Size * 0.03))
    $g.DrawPath($borderPen, $path)

    # Crescent using Region/Path difference
    $cx = $Size * 0.48
    $cy = $Size * 0.50
    $rOuter = $Size * 0.27
    $rInner = $Size * 0.22
    $offsetX = $Size * 0.10
    $offsetY = -$Size * 0.04

    $outerPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $outerPath.AddEllipse(($cx - $rOuter), ($cy - $rOuter), ($rOuter * 2), ($rOuter * 2))

    $innerPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $innerPath.AddEllipse(($cx + $offsetX - $rInner), ($cy + $offsetY - $rInner), ($rInner * 2), ($rInner * 2))

    $crescentRegion = New-Object System.Drawing.Region($outerPath)
    $crescentRegion.Exclude($innerPath)

    $goldBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(255, 245, 214, 117),
        [System.Drawing.Color]::FromArgb(255, 201, 152, 38),
        90
    )
    $g.FillRegion($goldBrush, $crescentRegion)

    # Small 4-point star inside crescent opening
    $sx = $Size * 0.63
    $sy = $Size * 0.41
    $srOuter = $Size * 0.085
    $srInner = $Size * 0.032
    $starPts = New-Object 'System.Drawing.PointF[]' 8
    for ($i = 0; $i -lt 8; $i++) {
        $angle = ($i * [Math]::PI / 4.0) - ([Math]::PI / 2.0)
        $r = if ($i % 2 -eq 0) { $srOuter } else { $srInner }
        $starPts[$i] = New-Object System.Drawing.PointF(($sx + $r * [Math]::Cos($angle)), ($sy + $r * [Math]::Sin($angle)))
    }
    $g.FillPolygon($goldBrush, $starPts)

    $g.Dispose()
    return $bmp
}

$sizes = @(16, 32, 48, 64, 256, 512)
foreach ($s in $sizes) {
    $bmp = Draw-AthkarBitmap -Size $s
    $bmp.Save("build/icon_${s}.png", [System.Drawing.Imaging.ImageFormat]::Png)
    if ($s -le 64) {
        $rectLock = New-Object System.Drawing.Rectangle(0, 0, $s, $s)
        $bmpData = $bmp.LockBits($rectLock, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $byteCount = $bmpData.Stride * $s
        $bytes = New-Object byte[] $byteCount
        [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $bytes, 0, $byteCount)
        $bmp.UnlockBits($bmpData)
        [System.IO.File]::WriteAllBytes("build/icon_${s}.bgra", $bytes)
    }
    $bmp.Dispose()
}
Copy-Item "build/icon_512.png" "build/icon.png" -Force
Copy-Item "build/icon_32.png" "build/tray-icon.png" -Force

python scripts/build_ico.py

# Clean temporary helper intermediates
foreach ($s in $sizes) {
    Remove-Item "build/icon_${s}.png" -Force -ErrorAction SilentlyContinue
    Remove-Item "build/icon_${s}.bgra" -Force -ErrorAction SilentlyContinue
}
Write-Output "Icons ready in build/."
