#Requires -Version 5.1
# Microsoft Graph delegated Files.Read. This program never uploads videos or changes permissions.
[CmdletBinding()]
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$rootName = '교하성당 클래식기타반 연주영상'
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

function Get-KhcgFolderState([string]$Base) {
    $state = 'private'
    foreach ($p in Get-KhcgGraphPages ($Base + '/permissions?$select=roles,link')) {
        if ($p.roles -contains 'owner' -or $p.link.scope -eq 'existingAccess') { continue }
        if (($p.link -and $p.link.scope -ne 'users') -or $p.roles -contains 'write' -or $p.roles -notcontains 'read') {
            return 'review'
        }
        $state = 'ready'
    }
    return $state
}

function Get-KhcgLinkIndex {
    $path = [Uri]::EscapeDataString($rootName)
    $rootItem = Invoke-MgGraphRequest -Method GET -Uri ($graph + '/root:/' + $path + '?$select=id,folder,remoteItem') -OutputType PSObject
    if (!$rootItem.id -or $null -eq $rootItem.folder -or $rootItem.remoteItem) { throw '연주영상 상위 폴더를 확인해 주세요.' }
    $queue = [Collections.Generic.Queue[object]]::new()
    $queue.Enqueue(@{id=$rootItem.id; path=''})
    $folders = [Collections.Generic.List[object]]::new()
    $files = [Collections.Generic.List[object]]::new()
    $seen = @{}
    while ($queue.Count) {
        $current = $queue.Dequeue()
        if ($seen[$current.id]) { continue }
        $seen[$current.id] = $true
        $base = $graph + '/items/' + [Uri]::EscapeDataString($current.id)
        $state = 'root'
        if ($current.path) {
            $state = Get-KhcgFolderState $base
            $folders.Add([ordered]@{path=$current.path; state=$state})
        }
        # Check each subfolder independently, including events inside a private year folder.
        foreach ($f in Get-KhcgGraphPages ($base + '/children?$select=id,name,size,file,folder,webUrl,remoteItem,package')) {
            if (!$f.id -or !$f.name -or $f.remoteItem -or $f.package -or $f.name -match '[/\\]') { continue }
            if ($null -ne $f.folder) {
                if ($f.name -match '(?:^[.~]|원본|비공개|백업|(?:^|[\s_.-])(?:originals?|private|backups?|raw)(?:$|[\s_.-]))') { continue }
                $child = if ($current.path) { $current.path + '/' + $f.name } else { $f.name }
                $queue.Enqueue(@{id=$f.id; path=$child})
                continue
            }
            if ($state -ne 'ready' -or !$f.file -or $f.name -notmatch '\.(mp4|webm|mov|m4v|mkv|avi|wmv|mts|m2ts)$' -or !$f.webUrl -or $f.size -le 0) { continue }
            $url = [Uri]$f.webUrl
            if ($url.Scheme -ne 'https' -or $url.UserInfo -or $url.Host -notmatch '^(onedrive\.live\.com|1drv\.ms|onedrive\.com|[a-z0-9.-]+\.sharepoint\.com)$') { continue }
            if ([Uri]::UnescapeDataString($url.Query) -match '[?&](authkey|access_token|tempauth|sig)=') { continue }
            $files.Add([ordered]@{id=$f.id; folder=$current.path; name=$f.name; size=[long]$f.size; url=$f.webUrl})
        }
    }
    $overall = if ($folders.state -contains 'ready') {'ready'} elseif ($folders.state -contains 'review') {'review'} else {'private'}
    return [ordered]@{version=2; state=$overall; folders=$folders.ToArray(); files=$files.ToArray()}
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
if (!(Test-Path -LiteralPath $root -PathType Container)) { throw '교하성당 클래식기타반 연주영상 폴더를 확인해 주세요.' }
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
                    'private' { Write-Host '게시할 폴더만 특정 단원에게 보기 권한으로 공유해 주세요.' -ForegroundColor Yellow }
                    'review' { Write-Host '공개 링크나 편집 권한이 있는 폴더는 자동 등록하지 않습니다.' -ForegroundColor Yellow }
                    'ready' { Write-Host ('영상 주소 확인 완료 · ' + $index.files.Count + '개') -ForegroundColor Green }
                }
                foreach ($folder in $index.folders) { Write-Host ($folder.path + ' · ' + $folder.state) }
            }
            Start-Sleep -Seconds 60
        } catch {
            Write-Host '연주영상 조회 실패. 계정과 폴더·네트워크를 확인하세요. 1분 뒤 재시도합니다.' -ForegroundColor Yellow
            Start-Sleep -Seconds 60
        }
    }
} finally {
    Disconnect-MgGraph -ErrorAction SilentlyContinue | Out-Null
}
