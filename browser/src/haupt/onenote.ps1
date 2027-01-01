# Liest aus dem installierten OneNote. Nur lesende Aufrufe (GetHierarchy, GetPageContent, GetBinaryPageContent), nichts wird veraendert.
# Mit -NurBilder: nur die Bilder der Seiten, ohne Handschrift und ohne zu warten.
# Ohne -Ids: Liste aller Notizbuecher. Mit -Ids: je Seite eine XML-Datei, Bilder als eigene Dateien, Handschrift als JSON.
param([Parameter(Mandatory)][string]$Aus, [string]$Ids, [switch]$NurBilder)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false; $utf = New-Object Text.UTF8Encoding $false
function Melde($o) { [Console]::Out.WriteLine((ConvertTo-Json $o -Compress)); [Console]::Out.Flush() }
try { $on = New-Object -ComObject OneNote.Application } catch { Melde @{ fehler = 'kein-onenote'; text = $_.Exception.Message }; exit 2 }
try {
  if (!$Ids) { [string]$x = ''; $on.GetHierarchy('', 4, [ref]$x); [IO.File]::WriteAllText("$Aus\liste.xml", $x, $utf); Melde @{ fertig = 1 }; exit 0 }
  Add-Type -AssemblyName System.Drawing
  Add-Type -ReferencedAssemblies PresentationCore, WindowsBase, System.Xaml -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Globalization; using System.Windows.Ink;
public static class Tinte {
  static string F(double v) { return Math.Round(v, 3).ToString(CultureInfo.InvariantCulture); }
  public static string Lies(string b64) {
    var o = new StringBuilder("["); bool e = true;
    foreach (Stroke s in new StrokeCollection(new MemoryStream(Convert.FromBase64String(b64)))) {
      var a = s.DrawingAttributes; if (!e) o.Append(','); e = false;
      o.Append("{\"f\":\"#" + a.Color.R.ToString("x2") + a.Color.G.ToString("x2") + a.Color.B.ToString("x2") + "\",\"a\":" + a.Color.A + ",\"b\":" + F(Math.Max(a.Width, a.Height)) + ",\"m\":" + (a.IsHighlighter ? 1 : 0) + ",\"g\":" + (a.IgnorePressure ? 1 : 0) + ",\"p\":[");
      bool f = true; foreach (var p in s.StylusPoints) { if (!f) o.Append(','); f = false; o.Append(F(p.X) + "," + F(p.Y) + "," + F(p.PressureFactor)); }
      o.Append("]}");
    }
    return o.Append(']').ToString();
  }
}
'@
  $n = 0
  foreach ($id in [IO.File]::ReadAllLines($Ids)) {
    if (!$id) { continue }
    try {
      # Aufbau und Texterkennung kommen sofort. Handschrift einmal am Stueck: grosse Seiten brauchen dafuer bis zu einer halben Minute.
      [string]$x = ''; $on.GetPageContent($id, [ref]$x, 0); $d = New-Object Xml.XmlDocument; $d.PreserveWhitespace = $true; $d.LoadXml($x); $ink = "//*[local-name()='InkDrawing' or local-name()='InkWord']"
      # Knoten erst sammeln, dann aendern: sonst sucht .NET nach jeder Aenderung von vorn
      $tinte = @($d.SelectNodes($ink)); if ($tinte.Count -and !$NurBilder) {
        [string]$y = ''; $on.GetPageContent($id, [ref]$y, 1); $v = New-Object Xml.XmlDocument; $v.LoadXml($y); $voll = @($v.SelectNodes($ink)); $gleich = $voll.Count -eq $tinte.Count
        for ($i = 0; $i -lt $tinte.Count; $i++) {
          $b = ''; if ($gleich -and $voll[$i].GetAttribute('objectID') -eq $tinte[$i].GetAttribute('objectID')) { $q = $voll[$i].SelectSingleNode("*[local-name()='Data']"); if ($q) { $b = $q.InnerText } }
          if (!$b) { $c = $tinte[$i].SelectSingleNode("*[local-name()='CallbackID']"); if ($c) { try { $on.GetBinaryPageContent($id, $c.GetAttribute('callbackID'), [ref]$b) } catch { $b = '' } } }
          $e = $d.CreateElement('one', 'Data', $d.DocumentElement.NamespaceURI); try { if ($b) { $e.InnerText = [Tinte]::Lies($b) } } catch { }; [void]$tinte[$i].AppendChild($e)
        }
      }
      # Bilder einzeln. Was OneNote noch nicht aus der Cloud geladen hat, fehlt ohne Hinweis: kurz warten, sonst steht es im Bericht.
      $bilder = @($d.SelectNodes("//*[local-name()='Image']")); $soll = $bilder.Count; $offen = 0; $k = 0; $bis = [DateTime]::Now.AddSeconds($(if ($NurBilder) { 0 } else { 6 }))
      foreach ($e in $bilder) {
        $c = $e.SelectSingleNode("*[local-name()='CallbackID']"); [string]$b64 = ''; if ($c) { while ($true) { try { $on.GetBinaryPageContent($id, $c.GetAttribute('callbackID'), [ref]$b64) } catch { $b64 = '' }; if ($b64 -or $NurBilder -or [DateTime]::Now -gt $bis) { break }; Start-Sleep -Milliseconds 500 } }
        if (!$b64) { $offen++; continue }
        $b = [Convert]::FromBase64String($b64); $s = New-Object IO.MemoryStream (, $b); $datei = "$n-$k.bild"; $k++
        try { $i = [Drawing.Image]::FromStream($s); $w = $i.Width; $h = $i.Height; $r = $i.HorizontalResolution
          $kopf = [BitConverter]::ToString($b[0..3]); if ($kopf -notmatch '^(89-50-4E-47|FF-D8-FF|47-49-46-38)') { $z = New-Object IO.MemoryStream; $i.Save($z, [Drawing.Imaging.ImageFormat]::Png); $b = $z.ToArray() }; $i.Dispose()
          [IO.File]::WriteAllBytes("$Aus\$datei", $b); $t = $d.CreateElement('one', 'Data', $d.DocumentElement.NamespaceURI); $t.InnerText = "$datei|$w|$h|" + $r.ToString([Globalization.CultureInfo]::InvariantCulture); [void]$e.AppendChild($t)
        } catch { $offen++ }
      }
      # Anhaenge und Aufnahmen liegen im Zwischenspeicher von OneNote. Hier entsteht nur eine Kopie davon.
      if (!$NurBilder) { foreach ($e in @($d.SelectNodes("//*[local-name()='InsertedFile' or local-name()='MediaFile']"))) {
        foreach ($p in $e.GetAttribute('pathCache'), $e.GetAttribute('pathSource')) { if ($p -and [IO.File]::Exists($p) -and (New-Object IO.FileInfo $p).Length -lt 200MB) { try { $datei = "$n-$k.anhang"; $k++; [IO.File]::Copy($p, "$Aus\$datei"); $t = $d.CreateElement('one', 'Data', $d.DocumentElement.NamespaceURI); $t.InnerText = $datei; [void]$e.AppendChild($t); break } catch { } } }
      } }
      [IO.File]::WriteAllText("$Aus\$n.xml", $d.OuterXml, $utf); Melde @{ seite = $n; id = $id; soll = $soll; offen = $offen }
    } catch { Melde @{ seite = $n; id = $id; fehler = 'seite'; text = $_.Exception.Message } }
    $n++
  }
  Melde @{ fertig = 1 }
} catch { Melde @{ fehler = 'lesen'; text = $_.Exception.Message }; exit 3 }
