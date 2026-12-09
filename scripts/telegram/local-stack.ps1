param([ValidateSet('Start','Stop','Status')][string]$Action='Status')
$ErrorActionPreference='Stop'
# Compatibility entry point: ownership checks and webhook restoration are shared.
$launcher=Join-Path $PSScriptRoot '../launchers/run.ps1'
if ($Action -eq 'Start') {
    & $launcher -Mode telegram -Action start -Qa
} elseif ($Action -eq 'Stop') {
    & $launcher -Mode project -Action stop -Qa
} else {
    & $launcher -Mode telegram -Action check -Qa
}
exit $LASTEXITCODE
