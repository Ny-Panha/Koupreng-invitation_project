param(
    [Parameter(Mandatory=$true)][ValidateSet('project','telegram')][string]$Mode,
    [ValidateSet('start','stop','check')][string]$Action='start',
    [switch]$Qa
)
$ErrorActionPreference='Stop'
$repoRoot=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location -LiteralPath $repoRoot
$venvPython=Join-Path $repoRoot 'apps/telegram-bot/.venv/Scripts/python.exe'
if (!(Test-Path -LiteralPath $venvPython)) {
    if ($Action -ne 'start') { throw 'The Python environment is missing. Run with start to create it.' }
    $pythonCommand=Get-Command python -ErrorAction SilentlyContinue
    if (!$pythonCommand) { throw 'Python 3 is required. Install Python, then run this file again.' }
    & $pythonCommand.Source -m venv (Join-Path $repoRoot 'apps/telegram-bot/.venv')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
$arguments=@((Join-Path $PSScriptRoot 'run.py'),$Mode,$Action)
if ($Qa) { $arguments+='--qa' }
& $venvPython @arguments
exit $LASTEXITCODE
