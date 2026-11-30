$ErrorActionPreference = 'Stop'
foreach ($file in @('patientApi.test.js', 'patientAgenda.test.js')) {
    node (Join-Path $PSScriptRoot "../tests/$file")
    if ($LASTEXITCODE -ne 0) { throw "Node test: $file" }
}
