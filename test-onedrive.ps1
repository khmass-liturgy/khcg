# Local Graph fixtures only. Does not sign in or access OneDrive.
. "$PSScriptRoot/onedrive-links.ps1"
$script:access = 'private'
function Invoke-MgGraphRequest($Method,$Uri,$OutputType){
    if ($Method -ne 'GET' -or $Uri -notlike 'https://graph.microsoft.com/v1.0/me/drive/*') { throw 'Unexpected request' }
    if ($Uri.Contains('/root:/')) {
        if (![uri]::UnescapeDataString($Uri).Contains('/교하성당 클래식기타반 연주영상/편집본?')) { throw 'Wrong folder' }
        return @{ id='abc'; folder=@{childCount=2} }
    }
    if ($Uri.Contains('/permissions?')) {
        $list=@(@{roles=@('owner')})
        if ($script:access -ne 'private') { $list+=@{roles=@('read');link=@{scope=$script:access}} }
        return @{value=$list}
    }
    if (!$Uri.Contains('/children?') -or $script:access -ne 'users') { throw 'Unexpected enumeration' }
    return @{value=@(
        @{name='test.mp4';id='a!1';size=75;file=@{mimeType='video/mp4'};webUrl='https://onedrive.live.com/?id=a!1'},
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
        if ($data.files.Count -ne [int]($scope -eq 'users')) {throw 'Unexpected file count'}
    }
    Write-Output 'OneDrive metadata and sharing checks passed'
} finally {
    [IO.File]::Delete($target)
    [IO.Directory]::Delete($root)
}
