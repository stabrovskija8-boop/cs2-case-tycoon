param([int]$X = 750, [int]$Y = 475, [int]$Times = 15, [int]$Delta = 120)

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WM3 {
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int m);
  [DllImport("user32.dll")] public static extern IntPtr PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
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

$p = Get-Process -Name "CS2 Case Tycoon" | Select-Object -First 1
$child = [WM3]::FindChild($p.MainWindowHandle, "Chrome_RenderWidgetHostHWND")
for ($i = 0; $i -lt $Times; $i++) {
  [WM3]::PostMessage($child, 0x020A, [IntPtr]($Delta -shl 16), [IntPtr](($Y -shl 16) -bor $X)) | Out-Null
  Start-Sleep -Milliseconds 55
}
Start-Sleep -Milliseconds 600
Write-Output "scrolled $Times x $Delta"
