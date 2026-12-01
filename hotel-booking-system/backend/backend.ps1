$ErrorActionPreference = 'Stop'
$projectPath = $PSScriptRoot
$toolsPath = Join-Path $projectPath 'target\tools'
$mavenVersion = '3.9.11'
$mavenPath = Join-Path $toolsPath "apache-maven-$mavenVersion"
$mavenCommand = Join-Path $mavenPath 'bin\mvn.cmd'

if (-not $env:JAVA_HOME -or -not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin\javac.exe'))) {
    $javac = Get-Command javac -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $javac) {
        throw 'Java 25 or newer is required. Set JAVA_HOME to a JDK installation or add its bin folder to PATH.'
    }
    $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $javac.Source)
}

$javacPath = Join-Path $env:JAVA_HOME 'bin\javac.exe'
try {
    # Older javac versions write their version to stderr even when they succeed.
    $ErrorActionPreference = 'Continue'
    $javacVersion = & $javacPath -version 2>&1
} finally {
    $ErrorActionPreference = 'Stop'
}
if ($LASTEXITCODE -ne 0 -or "$javacVersion" -notmatch '^javac\s+(?:1\.)?(\d+)') {
    throw "Could not determine the JDK version at $env:JAVA_HOME. Set JAVA_HOME to a JDK 25 or newer installation."
}
if ([int]$Matches[1] -lt 25) {
    throw "Java 25 or newer is required; the selected JDK reports $javacVersion. Set JAVA_HOME to a JDK 25 or newer installation."
}

if (-not (Test-Path -LiteralPath $mavenCommand)) {
    New-Item -ItemType Directory -Path $toolsPath -Force | Out-Null
    $archivePath = Join-Path $toolsPath "apache-maven-$mavenVersion-bin.zip"
    $downloadUrl = "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/$mavenVersion/apache-maven-$mavenVersion-bin.zip"
    Write-Host 'Downloading the Java build tool for this project...'
    Invoke-WebRequest -Uri $downloadUrl -OutFile $archivePath -UseBasicParsing
    $expectedHash = (Invoke-WebRequest -Uri "$downloadUrl.sha512" -UseBasicParsing).Content.Trim().ToLowerInvariant()
    $actualHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA512).Hash.ToLowerInvariant()
    if ($actualHash -ne $expectedHash) {
        throw 'The downloaded build tool did not pass its integrity check.'
    }
    Expand-Archive -LiteralPath $archivePath -DestinationPath $toolsPath -Force
}

$temporaryPassword = $false
if (-not $env:DB_PASSWORD) {
    $securePassword = Read-Host 'MySQL password' -AsSecureString
    $env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $securePassword).Password
    $temporaryPassword = $true
}

Push-Location $projectPath
try {
    $repositoryPath = Join-Path $toolsPath 'repository'
    & $mavenCommand --batch-mode --no-transfer-progress "-Dmaven.repo.local=$repositoryPath" compile org.codehaus.mojo:exec-maven-plugin:3.5.0:java '-Dexec.mainClass=hotel.Main'
    if ($LASTEXITCODE -ne 0) { throw "Backend stopped with exit code $LASTEXITCODE." }
} finally {
    Pop-Location
    if ($temporaryPassword) { Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue }
}
