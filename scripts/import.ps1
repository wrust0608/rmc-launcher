param([string]$Source='D:\Downloads\Compressed\沉浸战斗V4.2.9.zip')
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path work/pack-src){throw 'Hãy đổi tên thư mục work/pack-src cũ trước khi nhập.'}
New-Item -ItemType Directory work/pack-src -Force
$z=[IO.Compression.ZipFile]::OpenRead($Source)
$e=$z.Entries | Where-Object FullName -like '*/安装失败多试几次，还是不行这里面下载完整包/沉浸战斗v4.2.9完整包.zip'
[IO.Compression.ZipFileExtensions]::ExtractToFile($e,"$pwd\work\full.zip",$true)
$z.Dispose()
$ErrorActionPreference='Stop';$a=[IO.Compression.ZipFile]::Open("$pwd\work\full.zip",'Read',[Text.Encoding]::GetEncoding(936));$root="$pwd\work\pack-src\";foreach($e in $a.Entries){if($e.FullName -match '/versions/Immersive Fight 4.2.9/((?:hotai|global_packs|resources|minemenu|mods|config|defaultconfigs|resourcepacks|shaderpacks|kubejs)/.+|options.txt)$' -and $e.Name){$dest=[IO.Path]::GetFullPath($root+$Matches[1]);if(!$dest.StartsWith($root)){throw 'path'};[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest));[IO.Compression.ZipFileExtensions]::ExtractToFile($e,$dest)}};$a.Dispose(); Get-ChildItem work/pack-src -Name
