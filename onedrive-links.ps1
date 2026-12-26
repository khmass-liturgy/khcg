#Requires -Version 5.1
# Microsoft Graph delegated Files.Read. This program never uploads videos or changes permissions.
[CmdletBinding()]
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$rootName = '교하성당 클래식기타반 연주영상'
$edited = '편집본'
$graph = 'https://graph.microsoft.com/v1.0/me/drive'
$utf8 = [Text.UTF8Encoding]::new($false)

function Get-KhcgGraphPages([string]$Uri) {
    while ($Uri) {
        if (([uri]$Uri).Host -ne 'graph.microsoft.com' -or ([uri]$Uri).Scheme -ne 'https') {
            throw '잘못된 응답 주소입니다.'
        }
        $page = Invoke-MgGraphRequest -Method GET -Uri $Uri -OutputType PSObject
        $page.value
        $Uri = $page.'@odata.nextLink'
    }
}

function Get-KhcgLinkIndex {
    $path = [Uri]::EscapeDataString($rootName) + '/' + [Uri]::EscapeDataString($edited)
    $folder = Invoke-MgGraphRequest -Method GET -Uri ($graph + '/root:/' + $path + '?$select=id,folder,remoteItem') -OutputType PSObject
    if (!$folder.id -or $null -eq $folder.folder -or $folder.remoteItem) { throw '편집본 폴더를 확인해 주세요.' }
    $base = $graph + '/items/' + [Uri]::EscapeDataString($folder.id)
    $permissions = @(Get-KhcgGraphPages ($base + '/permissions?$select=roles,link,grantedToV2,invitation'))
    $state = 'private'
    foreach ($p in $permissions) {
        if ($p.roles -contains 'owner') { continue }
        if ($p.link.scope -eq 'existingAccess') { continue }
        if (($p.link -and $p.link.scope -ne 'users') -or $p.roles -contains 'write' -or $p.roles -notcontains 'read') {
            $state = 'review'
            break
        }
        $state = 'ready'
    }
    $files = @()
    if ($state -eq 'ready') {
        $files = @(foreach ($f in Get-KhcgGraphPages ($base + '/children?$select=id,name,size,file,webUrl,remoteItem')) {
            if ($f.remoteItem -or !$f.file -or $f.name -notmatch '\.(mp4|webm|mov|m4v)$' -or !$f.webUrl -or !$f.id -or $f.size -le 0) { continue }
            $url = [Uri]$f.webUrl
            if ($url.Scheme -ne 'https' -or $url.Host -notmatch '^(onedrive\.live\.com|1drv\.ms|onedrive\.com|[a-z0-9.-]+\.sharepoint\.com)$') { continue }
            [ordered]@{id=$f.id; name=$f.name; size=[long]$f.size; url=$f.webUrl}
        })
    }
    return [ordered]@{version=1; state=$state; files=$files}
}

function Write-KhcgLinkIndex($Index) {
    $Index['checkedAt'] = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $target = Join-Path $root 'khcg-onedrive-links.json'
    $tmp = Join-Path $root ('khcg-links-' + [guid]::NewGuid().ToString('N') + '.tmp')
    [IO.File]::WriteAllText($tmp, ($Index | ConvertTo-Json -Depth 5 -Compress), $utf8)
    Move-Item -LiteralPath $tmp -Destination $target -Force
}

if ($MyInvocation.InvocationName -eq '.') { return }
if (!$env:OneDriveConsumer) { throw '개인 OneDrive 동기화 앱을 먼저 연결해 주세요.' }
$root = Join-Path $env:OneDriveConsumer $rootName
$clipDir = Join-Path $root $edited
if (!(Test-Path -LiteralPath $clipDir -PathType Container)) { throw 'OneDrive에서 교하성당 클래식기타반 연주영상 안의 편집본 폴더를 선택해 주세요.' }
$moduleFile = Join-Path $PSScriptRoot 'Microsoft.Graph.Authentication/2.42.0/Microsoft.Graph.Authentication.psd1'
if (Test-Path -LiteralPath $moduleFile) { Import-Module $moduleFile }
else { Import-Module Microsoft.Graph.Authentication -MinimumVersion 2.42.0 }
if ($CheckOnly) {
    Get-Command Connect-MgGraph, Invoke-MgGraphRequest | Select-Object Name,Version
    return
}
Write-Host '교하성당 연주영상 · OneDrive 링크 연결' -ForegroundColor Cyan
Write-Host 'OneDrive와 동일한 개인 Microsoft 계정으로 로그인하세요. 파일 읽기 권한만 요청합니다.'
Connect-MgGraph -TenantId consumers -Scopes 'Files.Read' -ContextScope Process -NoWelcome
try {
    Write-Host '이 창과 홈페이지 연주 영상 메뉴를 열어 두세요. Ctrl+C를 누르면 종료합니다.'
    $previous = ''
    $next = Get-Date
    $until = (Get-Date).AddHours(4)
    while ((Get-Date) -lt $until) {
        try {
            $index = Get-KhcgLinkIndex
            $data = $index | ConvertTo-Json -Depth 5 -Compress
            if ($data -ne $previous -or (Get-Date) -ge $next) {
                Write-KhcgLinkIndex $index
                $previous = $data
                $next = (Get-Date).AddMinutes(5)
                switch ($index.state) {
                    'private' { Write-Host '편집본 폴더만 특정 단원에게 보기 권한으로 공유해 주세요.' -ForegroundColor Yellow }
                    'review' { Write-Host '편집본의 공유 설정을 확인하세요. 모든 사용자 링크나 편집 권한은 허용되지 않습니다.' -ForegroundColor Yellow }
                    'ready' { Write-Host ('편집본 주소 확인 완료 · ' + $index.files.Count + '개') -ForegroundColor Green }
                }
            }
            Start-Sleep -Seconds 15
        } catch {
            Write-Host '편집본 조회 실패. 계정과 폴더·네트워크를 확인하세요. 1분 뒤 재시도합니다.' -ForegroundColor Yellow
            Start-Sleep -Seconds 60
        }
    }
} finally {
    Disconnect-MgGraph -ErrorAction SilentlyContinue | Out-Null
}
