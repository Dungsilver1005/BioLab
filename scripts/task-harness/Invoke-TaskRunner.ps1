# PowerShell 5.1+ entry point. No profile, service, module or dependency installation.
[CmdletBinding()]
param(
    [string]$Config = 'scripts/task-harness/phase2.json',
    [string]$TaskId,
    [switch]$DryRun,
    [switch]$Run,
    [switch]$Resume,
    [switch]$VerifyExisting,
    [string]$Python,
    [string]$Codex = 'codex'
)
$ErrorActionPreference = 'Stop'
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if (-not $Python) {
    $localPython = Join-Path $repoRoot '.venv/Scripts/python.exe'
    if (Test-Path -LiteralPath $localPython) { $Python = $localPython }
    elseif (Test-Path -LiteralPath (Join-Path $repoRoot '.venv/bin/python')) {
        $Python = Join-Path $repoRoot '.venv/bin/python'
    }
    else { $Python = 'python' }
}
if ($DryRun -and $Run) { throw 'Choose -DryRun or -Run.' }
$runnerArgs = @((Join-Path $PSScriptRoot 'runner.py'), '--root', $repoRoot, '--config', $Config, '--codex', $Codex)
if ($TaskId) { $runnerArgs += @('--task', $TaskId) }
if ($Run) { $runnerArgs += '--run' } else { $runnerArgs += '--dry-run' }
if ($Resume) { $runnerArgs += '--resume' }
if ($VerifyExisting) { $runnerArgs += '--verify-existing' }
& $Python @runnerArgs
exit $LASTEXITCODE
