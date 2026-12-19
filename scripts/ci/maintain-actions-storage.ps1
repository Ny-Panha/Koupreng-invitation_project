# Requires an authenticated GitHub CLI. Dry run writes a JSON manifest.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$ManifestPath,
    [switch]$Apply,
    [ValidateRange(7, 365)][int]$ArtifactAgeDays = 7,
    [ValidateRange(7, 365)][int]$CacheAgeDays = 7,
    [ValidateRange(0, [long]::MaxValue)][long]$TargetArtifactBytes = 1800000000
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$repo = 'KoeurngVireakk/Koupreng-invitation_project'
$api = "repos/$repo"
$ciWorkflow = 431500235
$bundleNames = @('frontend-user-dist', 'frontend-admin-dist')

function Get-GitHubJson {
    param([string]$Endpoint, [switch]$Paginated)
    $arguments = @('api', "$api/$Endpoint")
    if ($Paginated) { $arguments += @('--paginate', '--slurp') }
    $result = & gh @arguments
    if ($LASTEXITCODE -ne 0) { throw "Failed to read GitHub metadata from $Endpoint." }
    $parsed = $result -join [Environment]::NewLine | ConvertFrom-Json
    Write-Output -NoEnumerate $parsed
}

function Get-Storage {
    $artifactPages = Get-GitHubJson 'actions/artifacts?per_page=100' -Paginated
    $cachePages = Get-GitHubJson 'actions/caches?per_page=100' -Paginated
    $artifacts = @(foreach ($page in $artifactPages) { $page.artifacts })
    $caches = @(foreach ($page in $cachePages) { $page.actions_caches })
    [pscustomobject]@{
        Artifacts = $artifacts
        Caches = $caches
        Metrics = [pscustomobject]@{
            ArtifactCount = $artifacts.Count
            ArtifactBytes = [long]($artifacts | Measure-Object -Property size_in_bytes -Sum).Sum
            CacheCount = $caches.Count
            CacheBytes = [long]($caches | Measure-Object -Property size_in_bytes -Sum).Sum
        }
    }
}

$repoMetadata = & gh api $api
if ($LASTEXITCODE -ne 0) { throw 'Repository identity could not be verified.' }
$repoMetadata = ($repoMetadata -join [Environment]::NewLine | ConvertFrom-Json)
if ($repoMetadata.full_name -cne $repo -or $repoMetadata.default_branch -cne 'main') {
    throw 'Repository identity or default branch changed. Reaudit before applying this policy.'
}
$repoId = $repoMetadata.id
$before = Get-Storage
$prs = @(foreach ($page in (Get-GitHubJson 'pulls?state=all&per_page=100' -Paginated)) { $page })
$tags = @(foreach ($page in (Get-GitHubJson 'tags?per_page=100' -Paginated)) { $page })
$releases = @(foreach ($page in (Get-GitHubJson 'releases?per_page=100' -Paginated)) { $page })
$branches = @(foreach ($page in (Get-GitHubJson 'branches?per_page=100' -Paginated)) { $page })
$closedPrs = @{}
$prsByBranch = @{}
foreach ($pr in $prs) {
    if ($pr.state -eq 'closed') { $closedPrs[[string]$pr.number] = $pr }
    if ($pr.head.repo -and $pr.head.repo.id -eq $repoId) {
        $prsByBranch[$pr.head.ref] = @($prsByBranch[$pr.head.ref] | Where-Object { $_ }) + @($pr)
    }
}
$existingBranches = @($branches | ForEach-Object name)
$activeBranches = @(
    foreach ($state in @('in_progress', 'queued', 'waiting', 'pending', 'requested')) {
        foreach ($page in (Get-GitHubJson "actions/runs?status=$state&per_page=100" -Paginated)) {
            foreach ($run in $page.workflow_runs) { $run.head_branch }
        }
    }
)
$releaseHeads = @($tags | ForEach-Object { $_.commit.sha }) + @($releases | ForEach-Object target_commitish)
$unresolvedReleaseTags = @($releases | Where-Object { $_.tag_name -cnotin @($tags | ForEach-Object name) })
if ($unresolvedReleaseTags.Count) {
    throw 'A release tag could not be resolved. Resolve release commits before cleanup.'
}
$mainKeep = @(
    foreach ($name in $bundleNames) {
        $before.Artifacts | Where-Object { $_.name -ceq $name -and $_.workflow_run.head_branch -ceq 'main' } |
            Sort-Object created_at -Descending | Select-Object -First 2 -ExpandProperty id
    }
)
$now = [DateTimeOffset]::UtcNow
$artifactCutoff = $now.AddDays(-$ArtifactAgeDays)
$cacheCutoff = $now.AddDays(-$CacheAgeDays)

$artifactInventory = @(
    foreach ($artifact in $before.Artifacts) {
        $run = $artifact.workflow_run
        $branch = if ($run) { $run.head_branch } else { $null }
        $protectedRelease = $run -and ($run.head_sha -in $releaseHeads -or $branch -in $releaseHeads)
        $reason = 'Protected evidence, release, or unclassified artifact'
        $eligible = $false
        if (!$protectedRelease -and $run -and $branch -cnotin $activeBranches -and $run.repository_id -eq $repoId -and $run.head_repository_id -eq $repoId -and
            $artifact.name -cin $bundleNames -and [DateTimeOffset]$artifact.created_at -lt $artifactCutoff) {
            if ($branch -ceq 'main' -and $artifact.id -notin $mainKeep) {
                $reason = 'Superseded, reproducible main CI frontend bundle'
                $eligible = $true
            } elseif ($branch -and $branch -cnotin $existingBranches -and
                $prsByBranch.ContainsKey($branch) -and @($prsByBranch[$branch] | Where-Object state -ne 'closed').Count -eq 0) {
                $reason = 'Reproducible CI frontend bundle from a closed PR and removed branch'
                $eligible = $true
            }
        }
        [pscustomobject]@{
            Id = $artifact.id
            Name = $artifact.name
            Bytes = $artifact.size_in_bytes
            Created = $artifact.created_at
            Expires = $artifact.expires_at
            RunId = if ($run) { $run.id } else { $null }
            HeadSha = if ($run) { $run.head_sha } else { $null }
            Branch = $branch
            ReleaseRelevant = [bool]$protectedRelease
            Eligible = $eligible
            Reason = $reason
        }
    }
)
$cacheInventory = @(
    foreach ($cache in $before.Caches) {
        $prNumber = if ($cache.ref -cmatch '^refs/pull/([0-9]+)/merge$') { $Matches[1] } else { '' }
        $eligible = $closedPrs.ContainsKey($prNumber) -and $closedPrs[$prNumber].head.ref -cnotin $activeBranches -and
            [DateTimeOffset]$cache.last_accessed_at -lt $cacheCutoff -and
            $cache.key -cmatch '^(node-cache-|setup-java-|setup-python-)'
        [pscustomobject]@{
            Id = $cache.id
            Key = $cache.key
            Ref = $cache.ref
            Bytes = $cache.size_in_bytes
            LastAccessed = $cache.last_accessed_at
            Eligible = $eligible
            Reason = if ($eligible) { 'Unused dependency cache scoped to a closed PR' } else { 'Protected by cache policy' }
        }
    }
)

if (!$Apply) {
    if (Test-Path -LiteralPath $ManifestPath) { throw 'Choose a new manifest path for this dry run.' }
    $projected = $before.Metrics.ArtifactBytes
    $selected = @(
        foreach ($item in ($artifactInventory | Where-Object Eligible | Sort-Object Created)) {
            if ($projected -le $TargetArtifactBytes) { break }
            $item
            $projected -= $item.Bytes
        }
    )
    [pscustomobject]@{
        Repository = $repo
        RepositoryId = $repoId
        CreatedUtc = $now.ToString('o')
        Policy = @{ ArtifactAgeDays = $ArtifactAgeDays; CacheAgeDays = $CacheAgeDays; TargetArtifactBytes = $TargetArtifactBytes }
        Before = $before.Metrics
        ProjectedArtifactBytes = $projected
        ArtifactInventory = $artifactInventory
        CacheInventory = $cacheInventory
        DeleteArtifacts = $selected
        DeleteCaches = @($cacheInventory | Where-Object Eligible)
    } | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $ManifestPath -Encoding UTF8
    $before.Metrics | Format-List
    Write-Output "Dry run selected $($selected.Count) artifacts and $(@($cacheInventory | Where-Object Eligible).Count) caches. Manifest: $ManifestPath"
    return
}

$plan = Get-Content -Raw -LiteralPath $ManifestPath | ConvertFrom-Json
if ($plan.Repository -cne $repo -or $plan.RepositoryId -ne $repoId -or $plan.Policy.ArtifactAgeDays -ne $ArtifactAgeDays -or
    $plan.Policy.CacheAgeDays -ne $CacheAgeDays -or $plan.Policy.TargetArtifactBytes -ne $TargetArtifactBytes) {
    throw 'Manifest repository or policy differs from the current invocation.'
}
$receiptPath = "$ManifestPath.apply.jsonl"
$receipt = [System.IO.Path]::GetFullPath($receiptPath)
$receiptHeader = [pscustomobject]@{ Phase = 'before'; AtUtc = $now.ToString('o'); Metrics = $before.Metrics }
$receiptHeader | ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath $receipt -Encoding UTF8
$remainingArtifactBytes = $before.Metrics.ArtifactBytes
$artifactById = @{}
$cacheById = @{}
$verifiedRuns = @{}
foreach ($item in $artifactInventory) { $artifactById[[string]$item.Id] = $item }
foreach ($item in $cacheInventory) { $cacheById[[string]$item.Id] = $item }

function Remove-ApprovedItem {
    param([string]$Kind, [long]$Id, [long]$Bytes)
    & gh api -X DELETE "$api/actions/$Kind/$Id" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "GitHub did not confirm deletion of $Kind ID $Id." }
    [pscustomobject]@{ Phase = 'deleted'; Kind = $Kind; Id = $Id; Bytes = $Bytes } |
        ConvertTo-Json -Compress | Add-Content -LiteralPath $receipt -Encoding UTF8
}

try {
    foreach ($approved in $plan.DeleteArtifacts) {
        if ($remainingArtifactBytes -le $TargetArtifactBytes) { break }
        $current = $artifactById[[string]$approved.Id]
        if (!$current) { continue }
        if (!$current.Eligible -or $approved.Name -cne $current.Name -or $approved.RunId -ne $current.RunId -or
            $approved.Branch -cne $current.Branch -or $approved.HeadSha -cne $current.HeadSha -or $approved.Bytes -ne $current.Bytes) {
            Write-Warning "Skipping artifact $($approved.Id) because its eligibility or metadata changed."
            continue
        }
        if (!$verifiedRuns.ContainsKey([string]$current.RunId)) {
            $sourceRun = Get-GitHubJson "actions/runs/$($current.RunId)"
            $verifiedRuns[[string]$current.RunId] = $sourceRun.status -ceq 'completed' -and
                $sourceRun.workflow_id -eq $ciWorkflow -and $sourceRun.head_sha -ceq $current.HeadSha -and
                $sourceRun.head_branch -ceq $current.Branch -and $sourceRun.event -cin @('push', 'pull_request')
        }
        if (!$verifiedRuns[[string]$current.RunId]) {
            Write-Warning "Preserving artifact $($current.Id) because the source is not a completed routine CI run."
            continue
        }
        Remove-ApprovedItem artifacts $current.Id $current.Bytes
        $remainingArtifactBytes -= $current.Bytes
    }
    foreach ($approved in $plan.DeleteCaches) {
        $current = $cacheById[[string]$approved.Id]
        if (!$current) { continue }
        if (!$current.Eligible -or $approved.Key -cne $current.Key -or $approved.Ref -cne $current.Ref -or
            $approved.LastAccessed -ne $current.LastAccessed -or $approved.Bytes -ne $current.Bytes) {
            Write-Warning "Skipping cache $($approved.Id) because its eligibility or metadata changed."
            continue
        }
        Remove-ApprovedItem caches $current.Id $current.Bytes
    }
} finally {
    $after = Get-Storage
    [pscustomobject]@{ Phase = 'after'; AtUtc = [DateTimeOffset]::UtcNow.ToString('o'); Metrics = $after.Metrics } |
        ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath $receipt -Encoding UTF8
    $after.Metrics | Format-List
    Write-Output "Deletion receipt: $receipt"
}
