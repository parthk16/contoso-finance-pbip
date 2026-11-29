<#
.SYNOPSIS
  Runs a DAX test query against a published semantic model over the XMLA endpoint
  and fails if any row's Result column is not PASS.

.DESCRIPTION
  Expects an Azure CLI session (azure/login with OIDC in CI). Gets a short-lived
  Power BI access token, so no password or client secret is used anywhere.
  The test query must return the columns Test, Expected, Actual and Result, as
  ContosoFinance.SemanticModel/DAXQueries/Tests.dax does.

  Environment:
    TEST_WORKSPACE_NAME  Fabric/Power BI workspace name (Premium/Fabric capacity, XMLA read enabled)
    TEST_MODEL_NAME      Semantic model name in that workspace
    ADOMD_VERSION        Exact NuGet version of Microsoft.AnalysisServices.AdomdClient to use
#>
param(
  [Parameter(Mandatory)] [string] $QueryFile
)
$ErrorActionPreference = 'Stop'

foreach ($name in 'TEST_WORKSPACE_NAME', 'TEST_MODEL_NAME', 'ADOMD_VERSION') {
  if (-not [Environment]::GetEnvironmentVariable($name)) {
    Write-Output "::error::Set the $name repository variable."
    exit 1
  }
}

# --- ADOMD.NET client from NuGet (pinned version) -----------------------------
$pkgDir = Join-Path $env:RUNNER_TEMP 'adomd'
$nupkg  = Join-Path $env:RUNNER_TEMP 'adomd.zip'
Invoke-WebRequest -Uri "https://www.nuget.org/api/v2/package/Microsoft.AnalysisServices.AdomdClient/$env:ADOMD_VERSION" -OutFile $nupkg
Expand-Archive $nupkg -DestinationPath $pkgDir -Force
$dll = Get-ChildItem $pkgDir -Recurse -Filter 'Microsoft.AnalysisServices.AdomdClient.dll' |
       Where-Object { $_.FullName -match '[\\/]lib[\\/]net\d' } | Sort-Object FullName -Descending | Select-Object -First 1
if (-not $dll) { Write-Output '::error::AdomdClient.dll not found in the NuGet package.'; exit 1 }
Add-Type -Path $dll.FullName

# --- Short-lived token from the OIDC session; masked in logs -----------------
$token = az account get-access-token --resource 'https://analysis.windows.net/powerbi/api' --query accessToken -o tsv
if (-not $token) { Write-Output '::error::Could not get a Power BI access token.'; exit 1 }
Write-Output "::add-mask::$token"

# --- Run the query ------------------------------------------------------------
$query = Get-Content $QueryFile -Raw
$conn  = New-Object Microsoft.AnalysisServices.AdomdClient.AdomdConnection
$conn.ConnectionString = "Data Source=powerbi://api.powerbi.com/v1.0/myorg/$($env:TEST_WORKSPACE_NAME);Initial Catalog=$($env:TEST_MODEL_NAME)"
$conn.AccessToken = New-Object Microsoft.AnalysisServices.AdomdClient.AccessToken($token, [DateTimeOffset]::UtcNow.AddMinutes(50))

$rows = @()
try {
  $conn.Open()
  $cmd = $conn.CreateCommand()
  $cmd.CommandText = $query
  $reader = $cmd.ExecuteReader()
  while ($reader.Read()) {
    $row = [ordered]@{}
    for ($i = 0; $i -lt $reader.FieldCount; $i++) {
      # Query columns come back as [Test], [Result], ... - strip the brackets.
      $row[($reader.GetName($i) -replace '^.*\[|\]$', '')] = $reader.GetValue($i)
    }
    $rows += [pscustomobject]$row
  }
  $reader.Close()
} finally {
  $conn.Close()
}

# --- Report and judge ---------------------------------------------------------
$rows | Format-Table -AutoSize | Out-String -Width 200 | Write-Output
if ($rows.Count -eq 0) { Write-Output '::error::Test query returned no rows.'; exit 1 }

$failed = @($rows | Where-Object { $_.Result -ne 'PASS' })
foreach ($f in $failed) {
  Write-Output "::error title=DAX test failed::$($f.Test) - expected $($f.Expected), got $($f.Actual)"
}
Write-Output "$($rows.Count - $failed.Count)/$($rows.Count) DAX tests passed."
if ($failed.Count -gt 0) { exit 1 }
