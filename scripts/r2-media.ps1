param([switch]$Setup, [switch]$Upload)
$ErrorActionPreference = 'Stop'
$path = Join-Path $env:LOCALAPPDATA 'pavelzosim-media.xml'
if ($Setup) {
    $account = (Read-Host 'Cloudflare Account ID or S3 API URL').Trim()
    if ($account -match '^https://([a-f0-9]{32})\.r2\.cloudflarestorage\.com(?:/pavelzosim-media)?/?$') {
        $account = $Matches[1]
    }
    if ($account -notmatch '^[a-f0-9]{32}$') { throw 'Paste the 32-character Account ID or the S3 API URL from pavelzosim-media > Settings > General.' }
    [pscustomobject]@{
        Account = $account
        Access = Read-Host 'Access Key ID' -AsSecureString
        Secret = Read-Host 'Secret Access Key' -AsSecureString
    } | Export-Clixml -LiteralPath $path
    Write-Output 'Saved locally'
    return
}
$script = Join-Path $PSScriptRoot 'r2_media.py'
if ($Upload) {
    $keys = Import-Clixml -LiteralPath $path
    $credential = [pscredential]::new('access', $keys.Access)
    $secret = [pscredential]::new('secret', $keys.Secret)
    @($keys.Account, $credential.GetNetworkCredential().Password, $secret.GetNetworkCredential().Password) |
        uv run $script --upload
} else {
    uv run $script
}
exit $LASTEXITCODE
