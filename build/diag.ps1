Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class D {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int m);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  public static string Dump(IntPtr parent) {
    var sb2 = new System.Text.StringBuilder();
    EnumChildWindows(parent, (h,l) => {
      var sb = new System.Text.StringBuilder(256);
      GetClassName(h, sb, 256);
      RECT r; GetWindowRect(h, out r);
      sb2.AppendLine(sb.ToString() + " => " + (r.R-r.L) + "x" + (r.B-r.T) + " @ " + r.L + "," + r.T);
      return true;
    }, IntPtr.Zero);
    return sb2.ToString();
  }
}
"@

$p = Get-Process -Name "CS2 Case Tycoon" | Select-Object -First 1
$hwnd = $p.MainWindowHandle
$r = New-Object D+RECT
[D]::GetWindowRect($hwnd, [ref]$r) | Out-Null
Write-Output "MAIN: $($r.R-$r.L)x$($r.B-$r.T) @ $($r.L),$($r.T)"
$c = New-Object D+RECT
[D]::GetClientRect($hwnd, [ref]$c) | Out-Null
Write-Output "CLIENT: $($c.R-$c.L)x$($c.B-$c.T)"
[D]::Dump($hwnd)
Add-Type -AssemblyName System.Windows.Forms
Write-Output "SCREEN: $([System.Windows.Forms.Screen]::PrimaryScreen.Bounds)"
