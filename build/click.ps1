param([string]$Out = "shot.png", [int]$X = -1, [int]$Y = -1, [switch]$NoFocus)

Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W2 {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int m);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  public static IntPtr FindChild(IntPtr parent, string cls) {
    IntPtr found = IntPtr.Zero;
    EnumChildWindows(parent, (h,l) => {
      var sb = new System.Text.StringBuilder(256);
      GetClassName(h, sb, 256);
      if (sb.ToString() == cls) { found = h; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@

$p = Get-Process -Name "CS2 Case Tycoon" -ErrorAction Stop | Select-Object -First 1
$hwnd = $p.MainWindowHandle
if (-not $NoFocus) { [W2]::SetForegroundWindow($hwnd) | Out-Null }
Start-Sleep -Milliseconds 600

$child = [W2]::FindChild($hwnd, "Chrome_RenderWidgetHostHWND")
$target = if ($child -ne [IntPtr]::Zero) { $child } else { $hwnd }

if ($X -ge 0 -and $Y -ge 0) {
  $lp = [IntPtr](($Y -shl 16) -bor $X)
  [W2]::PostMessage($target, 0x0200, [IntPtr]0, $lp) | Out-Null
  [W2]::PostMessage($target, 0x0201, [IntPtr]1, $lp) | Out-Null
  Start-Sleep -Milliseconds 90
  [W2]::PostMessage($target, 0x0202, [IntPtr]0, $lp) | Out-Null
  Start-Sleep -Milliseconds 1600
}

$rect = New-Object W2+RECT
[W2]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
$w = $rect.R - $rect.L; $h = $rect.B - $rect.T
Write-Output "window $w x $h"

$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
[W2]::PrintWindow($hwnd, $hdc, 2) | Out-Null
$g.ReleaseHdc($hdc)
$g.Dispose()
$path = Join-Path (Get-Location) $Out
$bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Output "saved $path"
