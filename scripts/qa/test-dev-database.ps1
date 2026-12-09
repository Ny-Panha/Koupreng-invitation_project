$ErrorActionPreference = 'Stop'
$runnerPath = Join-Path $PSScriptRoot '..\maintenance\dev\dev.ps1'
$source = Get-Content $runnerPath -Raw
$tokens = $null
$parseErrors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile(
    (Resolve-Path $runnerPath), [ref]$tokens, [ref]$parseErrors)
if ($parseErrors.Count) { throw ($parseErrors | Out-String) }
$start = $source.IndexOf('# 1. Database Check & Start')
$end = $source.IndexOf('function Cleanup', $start)
$databaseCheck = [scriptblock]::Create($source.Substring($start, $end - $start))

foreach ($scenario in @('already-ready', 'start-success', 'start-denied', 'running-not-ready', 'no-service')) {
    & {
        param($Scenario, $DatabaseCheck)
        $script:StartCalls = 0
        $script:WaitCalls = 0
        function Test-DatabasePort { return $Scenario -eq 'already-ready' }
        function Wait-DatabaseReady { $script:WaitCalls++; return $Scenario -eq 'start-success' }
        function Get-Service {
            if ($Scenario -eq 'no-service') { return }
            $status = if ($Scenario -eq 'running-not-ready') { 'Running' } else { 'Stopped' }
            [pscustomobject]@{ Name = 'MySQL80'; DisplayName = 'MySQL80'; Status = $status }
        }
        function Start-Service {
            $script:StartCalls++
            if ($Scenario -eq 'start-denied') { throw 'Access is denied' }
        }
        function Get-ChildItem { return }
        function Test-Path { return $false }
        $failure = $null
        try { & $DatabaseCheck } catch { $failure = $_.Exception.Message }
        switch ($Scenario) {
            'already-ready' {
                if ($failure -or $script:StartCalls -or $script:WaitCalls) { throw 'Ready database was not reused.' }
            }
            'start-success' {
                if ($failure -or $script:StartCalls -ne 1 -or $script:WaitCalls -ne 1) { throw 'Database start did not await readiness.' }
            }
            'start-denied' {
                if ($failure -notmatch 'PowerShell as Administrator' -or $script:WaitCalls) { throw 'Service failure did not stop startup with actionable guidance.' }
            }
            default {
                if ($failure -notmatch 'not accepting connections' -or $script:StartCalls) { throw 'Unavailable database did not stop startup.' }
            }
        }
        Write-Output "PASS: $Scenario"
    } $scenario $databaseCheck
}

& {
    $waitFunction = $ast.Find({ param($node)
        $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Wait-DatabaseReady'
    }, $true)
    . ([scriptblock]::Create($waitFunction.Extent.Text))
    function Test-DatabasePort { return $false }
    if (Wait-DatabaseReady -TimeoutSeconds 0) { throw 'Closed port was accepted.' }
    function Test-DatabasePort { return $true }
    if (-not (Wait-DatabaseReady -TimeoutSeconds 0)) { throw 'Open port was rejected.' }
    Write-Output 'PASS: readiness probes and timeout'
}
