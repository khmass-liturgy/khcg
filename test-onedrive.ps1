# Local Graph fixtures only. Does not sign in or access OneDrive.
. "$PSScriptRoot/onedrive-links.ps1"
$script:access = 'private'
function Invoke-MgGraphRequest($Method,$Uri,$OutputType){
    if ($Method -ne 'GET' -or $Uri -notlike 'https://graph.microsoft.com/v1.0/me/drive/*') { throw 'Unexpected request' }
    if ($Uri.Contains('/root:/')) {
        if (![uri]::UnescapeDataString($Uri).Contains('/교하성당 클래식기타반 연주영상?')) { throw 'Wrong folder' }
        return @{ id='root'; folder=@{childCount=3} }
    }
    if ($Uri.Contains('/items/root/children?')) {
        return @{value=@(
            @{id='abc'; name='편집본';folder=@{}},
            @{id='year'; name='2026';folder=@{}},
            @{id='skip'; name='원본';folder=@{}},
            @{id='skip2'; name='백업';folder=@{}},
            @{id='skip3'; name='외부';folder=@{};remoteItem=@{id='remote'}}
        )}
    }
    if ($Uri.Contains('/items/skip')) {throw 'Private folder queried'}
    if ($Uri.Contains('/items/year/children?')) {
        return @{value=@(@{id='event'; name='20261022-제30회 월례발표회';folder=@{}})}
    }
    if ($Uri.Contains('/permissions?')) {
        $list=@(@{roles=@('owner')})
        if ($Uri.Contains('/items/year/')) {return @{value=$list}}
        if ($script:access -ne 'private') { $list+=@{roles=@('read');link=@{scope=$script:access}} }
        return @{value=$list}
    }
    if (!$Uri.Contains('/children?')) { throw 'Unexpected enumeration' }
    $id=if ($Uri.Contains('/items/event/')){'b!2'}else{'a!1'}
    return @{value=@(
        @{name='test.mp4';id=$id;size=75;file=@{mimeType='video/mp4'};webUrl=('https://onedrive.live.com/?id='+$id)},
        @{name='test.txt';id='a!2';size=35;file=@{mimeType='text/plain'};webUrl='https://onedrive.live.com/?id=a!2'}
    )}
}
$root=Join-Path ([IO.Path]::GetTempPath()) ('khcg-test-'+[guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($root)
$target=Join-Path $root 'khcg-onedrive-links.json'
try {
    foreach ($scope in 'private','anonymous','organization','users') {
        $script:access=$scope
        $index=Get-KhcgLinkIndex
        Write-KhcgLinkIndex $index
        $data=[IO.File]::ReadAllText($target) | ConvertFrom-Json
        $expected=if ($scope -eq 'users') {'ready'} elseif ($scope -eq 'private') {'private'} else {'review'}
        if ($data.state -ne $expected -or !$data.checkedAt) {throw 'Sharing check failed'}
        if ($data.files.Count -ne (2*[int]($scope -eq 'users'))) {throw 'Unexpected file count'}
        if ($data.version -ne 2 -or $data.folders.Count -ne 3) {throw 'Folder enumeration failed'}
        if ($scope -eq 'users' -and $data.files[1].folder -ne '2026/20261022-제30회 월례발표회') {throw 'Relative path missing'}
    }
    Write-Output 'OneDrive metadata and sharing checks passed'
} finally {
    [IO.File]::Delete($target)
    [IO.Directory]::Delete($root)
}
