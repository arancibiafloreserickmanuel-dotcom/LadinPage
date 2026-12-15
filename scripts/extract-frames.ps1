# extract-frames.ps1 — F1: Pipeline de extracción de frames para scroll-scrubbing
#
# Uso:  .\scripts\extract-frames.ps1
# Re-correr: borra las carpetas de output y vuelve a correr.
#
# Produce:
#   public/frames/intro/desktop/  f_%04d.webp
#   public/frames/intro/mobile/   f_%04d.webp
#   public/frames/hero/desktop/   f_%04d.webp  (clip1→4 con numeración continua)
#   public/frames/hero/mobile/    f_%04d.webp  (ídem)

param(
    [int]$FPS       = 12,
    [int]$QualityD  = 78,
    [int]$QualityM  = 72,
    [int]$WidthD    = 1920,
    [int]$WidthM    = 1080
)

# Reload system PATH so ffmpeg is accessible in fresh shells
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$VIDEOS_DIR  = "D:\Saas\imagenes\Ladinpage"
$PROJECT_DIR = "D:\Saas\LadinPage"
$FRAMES_DIR  = "$PROJECT_DIR\public\frames"
$TEMP_DIR    = "$PROJECT_DIR\_frames_tmp"

# ── Helpers ─────────────────────────────────────────────────────────────────

function Ensure-Dir($path) {
    if (-not (Test-Path $path)) { New-Item -ItemType Directory -Force -Path $path | Out-Null }
}

function Get-SizeMB($path) {
    if (-not (Test-Path $path)) { return 0.0 }
    $bytes = (Get-ChildItem $path -File -Recurse | Measure-Object -Property Length -Sum).Sum
    return [math]::Round($bytes / 1MB, 2)
}

function Extract-Clip($inputFile, $outDir, $width, $quality, $fps, $startNumber) {
    Ensure-Dir $outDir
    # Count existing files BEFORE extraction so we return only new frames
    $before = @(Get-ChildItem $outDir -Filter "f_*.webp" -ErrorAction SilentlyContinue).Count
    $scaleFilter = "fps=${fps},scale=${width}:-2:flags=lanczos"
    $pattern     = "$outDir\f_%04d.webp"
    Write-Host "  ffmpeg: $([System.IO.Path]::GetFileName($inputFile)) → $([System.IO.Path]::GetFileName((Split-Path $outDir -Leaf))) (start=$startNumber)"
    & ffmpeg -hide_banner -loglevel error `
        -i $inputFile `
        -vf $scaleFilter `
        -c:v libwebp `
        -q:v $quality `
        -start_number $startNumber `
        $pattern
    if ($LASTEXITCODE -ne 0) { throw "ffmpeg failed for $inputFile" }
    $after = @(Get-ChildItem $outDir -Filter "f_*.webp" -ErrorAction SilentlyContinue).Count
    return ($after - $before)
}

# ── Dirs ──────────────────────────────────────────────────────────────────────

foreach ($d in @(
    "$FRAMES_DIR\intro\desktop", "$FRAMES_DIR\intro\mobile",
    "$FRAMES_DIR\hero\desktop",  "$FRAMES_DIR\hero\mobile"
)) { Ensure-Dir $d }

# ── INTRO ─────────────────────────────────────────────────────────────────────

Write-Host "`n=== INTRO ==="
$introSrc = "$VIDEOS_DIR\Intro.mp4"

$introDesktopCount = Extract-Clip $introSrc "$FRAMES_DIR\intro\desktop" $WidthD $QualityD $FPS 1
$introMobileCount  = Extract-Clip $introSrc "$FRAMES_DIR\intro\mobile"  $WidthM $QualityM $FPS 1

$introDesktopMB = Get-SizeMB "$FRAMES_DIR\intro\desktop"
$introMobileMB  = Get-SizeMB "$FRAMES_DIR\intro\mobile"

Write-Host "  Intro desktop: $introDesktopCount frames, $introDesktopMB MB"
Write-Host "  Intro mobile:  $introMobileCount frames, $introMobileMB MB"

# ── HERO (clip1→4, numeración continua) ──────────────────────────────────────

Write-Host "`n=== HERO ==="
$clips = @("clip1.mp4","clip2.mp4","clip3.mp4","clip4.mp4")
$globalDesktopStart = 1
$globalMobileStart  = 1
$heroReport = @()

foreach ($clip in $clips) {
    $src  = "$VIDEOS_DIR\$clip"
    $name = [System.IO.Path]::GetFileNameWithoutExtension($clip)

    # Desktop
    $dCount = Extract-Clip $src "$FRAMES_DIR\hero\desktop" $WidthD $QualityD $FPS $globalDesktopStart
    # Mobile
    $mCount = Extract-Clip $src "$FRAMES_DIR\hero\mobile"  $WidthM $QualityM $FPS $globalMobileStart

    $heroReport += [PSCustomObject]@{
        Clip          = $clip
        DesktopFrames = $dCount
        MobileFrames  = $mCount
        DesktopStart  = $globalDesktopStart
        MobileStart   = $globalMobileStart
    }

    $globalDesktopStart += $dCount
    $globalMobileStart  += $mCount
}

$heroDesktopMB = Get-SizeMB "$FRAMES_DIR\hero\desktop"
$heroMobileMB  = Get-SizeMB "$FRAMES_DIR\hero\mobile"
$totalHeroFrames = $globalDesktopStart - 1

Write-Host ""
Write-Host "  Hero desktop: $totalHeroFrames frames total, $heroDesktopMB MB"
Write-Host "  Hero mobile:  $($globalMobileStart - 1) frames total, $heroMobileMB MB"
Write-Host ""
$heroReport | Format-Table -AutoSize

# ── RESUMEN ───────────────────────────────────────────────────────────────────

$grandTotalMB = $introDesktopMB + $introMobileMB + $heroDesktopMB + $heroMobileMB

Write-Host "=== RESUMEN FINAL ==="
Write-Host "  FPS usado:              $FPS"
Write-Host "  Intro desktop:          $introDesktopMB MB  ($introDesktopCount frames)"
Write-Host "  Intro mobile:           $introMobileMB MB  ($introMobileCount frames)"
Write-Host "  Hero desktop:           $heroDesktopMB MB  ($totalHeroFrames frames)"
Write-Host "  Hero mobile:            $heroMobileMB MB  ($($globalMobileStart - 1) frames)"
Write-Host "  TOTAL /public/frames:   $grandTotalMB MB"
Write-Host ""

if ($heroDesktopMB -gt 20) {
    Write-Host "  ⚠️  Hero desktop supera 20 MB — considera re-extraer con FPS menor:" -ForegroundColor Yellow
    Write-Host "     .\scripts\extract-frames.ps1 -FPS 8" -ForegroundColor Yellow
} else {
    Write-Host "  ✓ Peso dentro del objetivo (<20 MB hero desktop)" -ForegroundColor Green
}

# Guarda reporte JSON para usar en media.ts
$report = @{
    generatedAt       = (Get-Date -Format "yyyy-MM-ddTHH:mm:ss")
    fps               = $FPS
    intro = @{
        desktop = @{ frames = $introDesktopCount; sizeMB = $introDesktopMB }
        mobile  = @{ frames = $introMobileCount;  sizeMB = $introMobileMB  }
    }
    hero = @{
        desktop = @{ frames = $totalHeroFrames;          sizeMB = $heroDesktopMB }
        mobile  = @{ frames = ($globalMobileStart - 1);  sizeMB = $heroMobileMB  }
        clips   = $heroReport | ForEach-Object {
            @{ clip=$_.Clip; desktopStart=$_.DesktopStart; desktopFrames=$_.DesktopFrames }
        }
    }
}
$report | ConvertTo-Json -Depth 5 | Set-Content "$PROJECT_DIR\scripts\frames-report.json" -Encoding UTF8
Write-Host "  Reporte guardado en scripts/frames-report.json"
