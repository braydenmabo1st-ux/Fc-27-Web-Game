param([string]$Screenshots = "$env:USERPROFILE\Pictures\Screenshots")
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$refs = @((Get-ChildItem "$PSHOME\ref\*.dll").FullName) + @([Drawing.Bitmap].Assembly.Location)
Add-Type -ReferencedAssemblies $refs -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class CardExport {
  public static Bitmap FadeMargins(Bitmap image, int left, int top, int right, int bottom) {
    var rect = new Rectangle(0,0,image.Width,image.Height);
    var data = image.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    try {
      int stride = data.Stride;
      byte[] bytes = new byte[stride * image.Height];
      Marshal.Copy(data.Scan0, bytes, 0, bytes.Length);
      for (int y=0;y<image.Height;y++) for(int x=0;x<image.Width;x++) {
        double a = Math.Min(Math.Min((double)x/Math.Max(1,left), (double)(image.Width-1-x)/Math.Max(1,right)),
          Math.Min((double)y/Math.Max(1,top), (double)(image.Height-1-y)/Math.Max(1,bottom)));
        a=Math.Max(0,Math.Min(1,a)); a=a*a*(3-2*a);
        int i=y*stride+x*4+3; bytes[i]=(byte)Math.Round(bytes[i]*a);
      }
      Marshal.Copy(bytes,0,data.Scan0,bytes.Length);
    } finally { image.UnlockBits(data); }
    return image;
  }
  public static bool EdgeClear(Bitmap image) {
    for(int x=0;x<image.Width;x++) if(image.GetPixel(x,0).A!=0 || image.GetPixel(x,image.Height-1).A!=0)return false;
    for(int y=0;y<image.Height;y++) if(image.GetPixel(0,y).A!=0 || image.GetPixel(image.Width-1,y).A!=0)return false;
    return true;
  }
}
'@
$boxes = Get-Content -Raw (Join-Path $PSScriptRoot 'thunder-crop-boxes.json') | ConvertFrom-Json
$outDir = Join-Path $PSScriptRoot '..\assets\cards\thunder-players'
$white = @(0,1,2,4,5,7,8,9,10,11,13,14,17,18,23,24,26,27,28,31,33,36,42)
foreach($b in $boxes) {
  $source = Join-Path $Screenshots ("Screenshot 2026-12-21 {0}.png" -f $b.shot)
  $src = [Drawing.Bitmap]::FromFile($source)
  try {
    # Include the protruding position badges and the complete lower metadata pill.
    $x=[int]$b.x-13; $y=[int]$b.y-18
    $w=[int]$b.w+31
    $h=if($b.id -in $white){244}else{258}
    $mx=[int][Math]::Ceiling($w*.14); $my=[int][Math]::Ceiling($h*.16)
    $l=[Math]::Max(0,$x); $t=[Math]::Max(0,$y)
    $r=[Math]::Min($src.Width,$x+$w); $bottom=[Math]::Min($src.Height,$y+$h)
    if($r -le $l -or $bottom -le $t){throw "Invalid crop $($b.id)"}
    if($y -lt 0 -or $y+$h -gt $src.Height){Write-Warning "Source boundary touches card $($b.id); review original"}
    $cw=($r-$l)*2; $ch=($bottom-$t)*2; $px=$mx*2; $py=$my*2
    $canvas=[Drawing.Bitmap]::new(($cw+2*$px),($ch+2*$py),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g=[Drawing.Graphics]::FromImage($canvas)
    try {
      $g.InterpolationMode='HighQualityBicubic'
      $g.DrawImage($src,[Drawing.Rectangle]::new($px,$py,$cw,$ch),[Drawing.Rectangle]::new($l,$t,($r-$l),($bottom-$t)),[Drawing.GraphicsUnit]::Pixel)
    } finally { $g.Dispose() }
    try {
      # Fade only the extra margin. No shield mask is applied to card content.
      [CardExport]::FadeMargins($canvas,($px+4),($py+4),($px+4),($py+4)) | Out-Null
      $file=Join-Path $outDir ('{0:D2}.png' -f [int]$b.id)
      $canvas.Save($file,[Drawing.Imaging.ImageFormat]::Png)
      $check=[Drawing.Bitmap]::FromFile($file)
      try {if(![CardExport]::EdgeClear($check)){throw "Opaque export edge: $file"}} finally {$check.Dispose()}
    } finally {$canvas.Dispose()}
  } finally {$src.Dispose()}
}
Write-Output "Exported and checked $($boxes.Count) Thunderstruck cards."
