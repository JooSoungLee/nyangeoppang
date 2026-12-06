# AI로 뽑은 고양이 그림(흰 바탕)에서 바탕을 지우고 한 마리씩 잘라 PNG로 저장해요.
# 쓰는 법: powershell -File tools\cutout.ps1
# 바탕 지우기: 그림 가장자리에서 시작해 이어진 흰색만 지워요. 고양이 안쪽 흰색(모찌 몸)은 외곽선에 막혀서 남아요.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'assets\src'
$out = Join-Path $root 'assets\cats'
New-Item -ItemType Directory -Force $out | Out-Null

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class Cutout {
    // 흰 바탕을 투명하게 만든 픽셀 배열을 돌려줘요 (BGRA 순서).
    public static byte[] RemoveBackground(Bitmap bmp, int threshold, out int w, out int h) {
        w = bmp.Width; h = bmp.Height;
        var rect = new Rectangle(0, 0, w, h);
        var data = bmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var px = new byte[w * h * 4];
        Marshal.Copy(data.Scan0, px, 0, px.Length);
        bmp.UnlockBits(data);

        var bg = new bool[w * h];
        var q = new Queue<int>();
        Func<int, bool> light = i => Math.Min(px[i * 4], Math.Min(px[i * 4 + 1], px[i * 4 + 2])) >= threshold;
        for (int x = 0; x < w; x++) { q.Enqueue(x); q.Enqueue((h - 1) * w + x); }
        for (int y = 0; y < h; y++) { q.Enqueue(y * w); q.Enqueue(y * w + w - 1); }
        while (q.Count > 0) {
            int i = q.Dequeue();
            if (bg[i] || !light(i)) continue;
            bg[i] = true;
            int x = i % w, y = i / w;
            if (x > 0) q.Enqueue(i - 1);
            if (x < w - 1) q.Enqueue(i + 1);
            if (y > 0) q.Enqueue(i - w);
            if (y < h - 1) q.Enqueue(i + w);
        }
        for (int i = 0; i < w * h; i++) {
            if (bg[i]) { px[i * 4 + 3] = 0; continue; }
            // 바탕과 맞닿은 밝은 테두리는 반투명하게 해서 흰 테가 덜 보이게 해요.
            int x = i % w, y = i / w;
            bool edge = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (y > 0 && bg[i - w]) || (y < h - 1 && bg[i + w]);
            if (edge) {
                int m = Math.Min(px[i * 4], Math.Min(px[i * 4 + 1], px[i * 4 + 2]));
                if (m > 170) px[i * 4 + 3] = (byte)Math.Max(0, Math.Min(255, (255 - m) * 3));
            }
        }
        return px;
    }

    // x 범위 안에서 보이는 픽셀만 감싸는 상자로 잘라 저장해요.
    public static string Save(byte[] px, int w, int h, int x0, int x1, string path, int pad) {
        int top = h, bot = -1, left = w, right = -1;
        for (int y = 0; y < h; y++)
            for (int x = x0; x <= x1; x++)
                if (px[(y * w + x) * 4 + 3] > 20) {
                    if (y < top) top = y; if (y > bot) bot = y;
                    if (x < left) left = x; if (x > right) right = x;
                }
        left = Math.Max(0, left - pad); top = Math.Max(0, top - pad);
        right = Math.Min(w - 1, right + pad); bot = Math.Min(h - 1, bot + pad);
        int cw = right - left + 1, ch = bot - top + 1;
        var outBmp = new Bitmap(cw, ch, PixelFormat.Format32bppArgb);
        var d = outBmp.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        var row = new byte[cw * 4];
        for (int y = 0; y < ch; y++) {
            Array.Copy(px, ((top + y) * w + left) * 4, row, 0, cw * 4);
            Marshal.Copy(row, 0, d.Scan0 + y * d.Stride, cw * 4);
        }
        outBmp.UnlockBits(d);
        outBmp.Save(path, ImageFormat.Png);
        outBmp.Dispose();
        return cw + "x" + ch;
    }

    // 세로로 비어 있는 줄을 기준으로 그림 덩어리의 x 범위를 찾아요.
    public static string Runs(byte[] px, int w, int h) {
        var parts = new List<string>();
        int start = -1;
        for (int x = 0; x < w; x++) {
            bool any = false;
            for (int y = 0; y < h; y++) if (px[(y * w + x) * 4 + 3] > 20) { any = true; break; }
            if (any && start < 0) start = x;
            if (!any && start >= 0) { parts.Add(start + "-" + (x - 1)); start = -1; }
        }
        if (start >= 0) parts.Add(start + "-" + (w - 1));
        return string.Join(", ", parts);
    }
}
'@

# 그림마다 잘라 낼 x 범위와 저장할 이름
$jobs = @(
  @{ file = 'kongi-poses.png';   cuts = @(@(110, 485, 'kongi-scared'), @(590, 884, 'kongi-peek'), @(1075, 1490, 'kongi-hooray')) },
  @{ file = 'lineup-awake.png';  cuts = @(,@(0, 560, 'mochi-awake')) },
  @{ file = 'lineup-sleepy.png'; cuts = @(@(0, 560, 'mochi-sleepy'), @(600, 1010, 'kongi-idle'), @(1030, 1583, 'cheese')) }
)

foreach ($job in $jobs) {
  $bmp = New-Object System.Drawing.Bitmap (Join-Path $src $job.file)
  $w = 0; $h = 0
  $px = [Cutout]::RemoveBackground($bmp, 228, [ref]$w, [ref]$h)
  $bmp.Dispose()
  "$($job.file) x runs: $([Cutout]::Runs($px, $w, $h))"
  foreach ($c in $job.cuts) {
    $size = [Cutout]::Save($px, $w, $h, $c[0], $c[1], (Join-Path $out "$($c[2]).png"), 4)
    "  $($c[2]).png $size"
  }
}
