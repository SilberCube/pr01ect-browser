# Kurze Auftraege fuer das Notizbuch: Office-Datei als PDF, Handschrift und Text in Bildern lesen. Alles bleibt auf diesem Rechner.
param([Parameter(Mandatory)][string]$Art, [Parameter(Mandatory)][string]$Ort)
$ErrorActionPreference = 'Stop'; $ein = Get-Content -Raw -Encoding UTF8 "$Ort\ein.json" | ConvertFrom-Json; $utf = New-Object Text.UTF8Encoding $false
function Schreib($o) { [IO.File]::WriteAllText("$Ort\aus.json", (ConvertTo-Json $o -Compress -Depth 5), $utf) }
if ($Art -eq 'office') {
  $aus = "$Ort\aus.pdf"   # Makros bleiben aus (3 = immer sperren)
  if ($ein.art -eq 'word') { $a = New-Object -ComObject Word.Application; try { $a.Visible = $false; $a.DisplayAlerts = 0; $a.AutomationSecurity = 3; $d = $a.Documents.Open($ein.datei, $false, $true, $false); $d.ExportAsFixedFormat($aus, 17); $d.Close(0) } finally { $a.Quit() } }
  elseif ($ein.art -eq 'folien') { $a = New-Object -ComObject PowerPoint.Application; $schon = $a.Presentations.Count; try { $a.AutomationSecurity = 3; $d = $a.Presentations.Open($ein.datei, -1, 0, 0); $d.SaveAs($aus, 32); $d.Close() } finally { if (!$schon) { $a.Quit() } } }
  else { $a = New-Object -ComObject Excel.Application; try { $a.Visible = $false; $a.DisplayAlerts = $false; $a.AutomationSecurity = 3; $d = $a.Workbooks.Open($ein.datei, 0, $true); $d.ExportAsFixedFormat(0, $aus); $d.Close($false) } finally { $a.Quit() } }
  exit 0
}
Add-Type -AssemblyName System.Runtime.WindowsRuntime; $als = [WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Warte($o, $t) { $x = $als.MakeGenericMethod($t).Invoke($null, @($o)); [void]$x.Wait(50000); $x.Result }
if ($Art -eq 'hand') {
  [void][Windows.UI.Input.Inking.InkStrokeBuilder, Windows.UI.Input.Inking, ContentType = WindowsRuntime]; [void][Windows.UI.Input.Inking.InkRecognizerContainer, Windows.UI.Input.Inking, ContentType = WindowsRuntime]; [void][Windows.UI.Input.Inking.InkStrokeContainer, Windows.UI.Input.Inking, ContentType = WindowsRuntime]
  $b = New-Object Windows.UI.Input.Inking.InkStrokeBuilder; $c = New-Object Windows.UI.Input.Inking.InkStrokeContainer
  foreach ($s in $ein.striche) { $l = New-Object 'Collections.Generic.List[Windows.Foundation.Point]'; for ($i = 0; $i + 1 -lt $s.Count; $i += 2) { $l.Add((New-Object Windows.Foundation.Point $s[$i], $s[$i + 1])) }; $c.AddStroke($b.CreateStroke($l)) }
  $r = New-Object Windows.UI.Input.Inking.InkRecognizerContainer; $wahl = $r.GetRecognizers() | Where-Object { $_.Name -match $(if ($ein.sprache -eq 'en') { 'English \(US\)' } else { 'Deutsch$|German' }) } | Select-Object -First 1; if ($wahl) { $r.SetDefaultRecognizer($wahl) }
  $e = Warte ($r.RecognizeAsync($c, [Windows.UI.Input.Inking.InkRecognitionTarget]::All)) ([Collections.Generic.IReadOnlyList[Windows.UI.Input.Inking.InkRecognitionResult]])
  Schreib @{ worte = @($e | ForEach-Object { $k = $_.BoundingRect; @{ t = [string]($_.GetTextCandidates() | ForEach-Object { $_ } | Select-Object -First 1); x = $k.X; y = $k.Y; b = $k.Width; h = $k.Height } }) }; exit 0
}
if ($Art -eq 'bild') {
  [void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]; [void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]; [void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]; [void][Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics, ContentType = WindowsRuntime]; [void][Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
  $f = Warte ([Windows.Storage.StorageFile]::GetFileFromPathAsync($ein.datei)) ([Windows.Storage.StorageFile]); $s = Warte ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream]); $d = Warte ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder]); $m = Warte ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $o = Warte ([Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages().RecognizeAsync($m)) ([Windows.Media.Ocr.OcrResult]); $s.Dispose(); Schreib @{ worte = @($o.Lines | ForEach-Object { $_.Words } | ForEach-Object { $k = $_.BoundingRect; @{ t = $_.Text; x = $k.X; y = $k.Y; b = $k.Width; h = $k.Height } }) }; exit 0
}
exit 3
