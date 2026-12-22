param([string]$RepositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path)

Add-Type -AssemblyName System.Drawing
$sets = @(
  @{ File='Screenshot 2026-12-22 141347.png'; X=@(162,476,791,1107,1422,1736); Y=159; Ids=@('acrobatic','chip_shot','dead_ball','finesse_shot','gamechanger','low_driven_shot') },
  @{ File='Screenshot 2026-12-22 141347.png'; X=@(162,476); Y=356; Ids=@('power_shot','precision_header') },
  @{ File='Screenshot 2026-12-22 141356.png'; X=@(162,477,792,1106,1421,1735); Y=162; Ids=@('incisive_pass','inventive','long_ball_pass','pinged_pass','tiki_taka','whipped_pass') },
  @{ File='Screenshot 2026-12-22 141356.png'; X=@(162,477,792,1106,1421); Y=468; Ids=@('first_touch','press_proven','rapid','technical','trickster') },
  @{ File='Screenshot 2026-12-22 141406.png'; X=@(152,466,781,1096,1411,1725); Y=151; Ids=@('aerial_fortress','anticipate','block','intercept','jockey','slide_tackle') },
  @{ File='Screenshot 2026-12-22 141406.png'; X=@(152,466,781,1096,1411); Y=458; Ids=@('bruiser','enforcer','long_throw','quick_step','relentless') },
  @{ File='Screenshot 2026-12-22 141416.png'; X=@(158,472,787,1102,1417,1732); Y=156; Ids=@('one_v_one_close_down','cross_claimer','deflector','far_reach','far_throw','footwork') }
)
$screenshots = 'C:\Users\brayd\OneDrive\Pictures\Screenshots'
$out = Join-Path $RepositoryRoot 'assets\playstyles'
[void][IO.Directory]::CreateDirectory($out)
foreach ($set in $sets) {
  $source = [System.Drawing.Bitmap]::FromFile((Join-Path $screenshots $set.File))
  try {
    for ($i=0; $i -lt $set.Ids.Count; $i++) {
      $id = $set.Ids[$i]; $cx = [int]$set.X[$i]; $cy = [int]$set.Y
      $normal = [System.Drawing.Bitmap]::new(96,96,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gold = [System.Drawing.Bitmap]::new(96,96,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        for ($y=0; $y -lt 96; $y++) { for ($x=0; $x -lt 96; $x++) {
          $sourceX = $cx - 48 + $x; $sourceY = $cy - 48 + $y
          $inside = [Math]::Abs($x - 47.5) + [Math]::Abs($y - 47.5) -le 47.5
          if (!$inside -or $sourceX -lt 0 -or $sourceY -lt 0 -or $sourceX -ge $source.Width -or $sourceY -ge $source.Height) {
            $normal.SetPixel($x,$y,[Drawing.Color]::FromArgb(0,0,0,0)); $gold.SetPixel($x,$y,[Drawing.Color]::FromArgb(0,0,0,0)); continue
          }
          $c = $source.GetPixel($sourceX,$sourceY)
          $normal.SetPixel($x,$y,[Drawing.Color]::FromArgb(255,$c.R,$c.G,$c.B))
          $l = [Math]::Max(0,[Math]::Min(255,[int][Math]::Round(.299*$c.R + .587*$c.G + .114*$c.B)))
          $gold.SetPixel($x,$y,[Drawing.Color]::FromArgb(255,[int](232*$l/255),[int](187*$l/255),[int](78*$l/255)))
        }}
        $normal.Save((Join-Path $out ($id+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
        $gold.Save((Join-Path $out ($id+'-plus.png')),[System.Drawing.Imaging.ImageFormat]::Png)
      } finally { $normal.Dispose(); $gold.Dispose() }
    }
  } finally { $source.Dispose() }
}
Write-Output "Cropped $($sets.Ids.Count) PlayStyle icon entries to $out"
