# Kobi desktop · la finestra attiva.
# Ogni 300 ms legge la finestra in primo piano (titolo, programma, posizione) e, se è cambiata, scrive una riga JSON.
# Non salva niente e non manda niente fuori dal PC: le righe le legge solo main.js.
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class KobiW {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
}
"@
$nomi = @{}
$prima = ''
while ($true) {
  $h = [KobiW]::GetForegroundWindow()
  if ($h -ne [IntPtr]::Zero) {
    $sb = New-Object System.Text.StringBuilder 512
    [void][KobiW]::GetWindowText($h, $sb, 512)
    [uint32]$proc = 0
    [void][KobiW]::GetWindowThreadProcessId($h, [ref]$proc)
    if (-not $nomi.ContainsKey($proc)) { $nomi[$proc] = (Get-Process -Id $proc).ProcessName }
    $r = New-Object KobiW+RECT
    # 9 = DWMWA_EXTENDED_FRAME_BOUNDS: il bordo vero, senza l'ombra invisibile di Windows 10/11
    if ([KobiW]::DwmGetWindowAttribute($h, 9, [ref]$r, 16) -ne 0) { [void][KobiW]::GetWindowRect($h, [ref]$r) }
    $riga = [ordered]@{
      hwnd = $h.ToInt64(); titolo = $sb.ToString(); app = $nomi[$proc]
      x = $r.Left; y = $r.Top; w = $r.Right - $r.Left; h = $r.Bottom - $r.Top
      max = [KobiW]::IsZoomed($h); min = [KobiW]::IsIconic($h)
    } | ConvertTo-Json -Compress
    if ($riga -ne $prima) { [Console]::Out.WriteLine($riga); [Console]::Out.Flush(); $prima = $riga }
  }
  Start-Sleep -Milliseconds 300
}
