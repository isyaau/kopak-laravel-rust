; Installer KOPINKA - dibuat dengan Inno Setup 6/7
; Bangun dengan: powershell -File scripts\build-installer.ps1

#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif

#define MyAppName "KOPINKA"
#define MyAppPublisher "Koperasi Kopinka"
#define MyAppURL "http://127.0.0.1:8000"
#define MyAppExeName "koperasi-rust.exe"

[Setup]
AppId={{9F810953-3984-42F7-AA23-CEE1701A0105}
AppName={#MyAppName}
AppVersion={#AppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
DefaultDirName={autopf}\KOPINKA
DefaultGroupName=KOPINKA
DisableProgramGroupPage=yes
OutputDir=..\dist
OutputBaseFilename=KOPINKA-Setup-{#AppVersion}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=..\public\images\kopinka.ico
UninstallDisplayIcon={app}\public\images\kopinka.ico
CloseApplications=no
RestartApplications=no
SetupLogging=yes
VersionInfoVersion={#AppVersion}.0
VersionInfoCompany={#MyAppPublisher}
VersionInfoDescription=Installer Aplikasi Koperasi Kopinka

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Buat ikon KOPINKA di Desktop"; GroupDescription: "Ikon tambahan:"

[Files]
Source: "..\target\release\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\target\release\kopinka-launcher.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\public\*"; DestDir: "{app}\public"; Excludes: "hot"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\resources\views\app.html"; DestDir: "{app}\resources\views"; Flags: ignoreversion
Source: "..\scripts\pembaruan.ps1"; DestDir: "{app}\scripts"; Flags: ignoreversion
Source: "setup\*"; DestDir: "{app}\installer"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage\KOPINKA-Service.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "stage\runtime\*.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "stage\pgsql\*"; DestDir: "{app}\pgsql"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\KOPINKA"; Filename: "{app}\kopinka-launcher.exe"; WorkingDir: "{app}"; IconFilename: "{app}\public\images\kopinka.ico"
Name: "{group}\Folder Data KOPINKA"; Filename: "{commonappdata}\KOPINKA"
Name: "{group}\Hapus KOPINKA"; Filename: "{uninstallexe}"
Name: "{autodesktop}\KOPINKA"; Filename: "{app}\kopinka-launcher.exe"; WorkingDir: "{app}"; IconFilename: "{app}\public\images\kopinka.ico"; Tasks: desktopicon

[UninstallRun]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\installer\uninstall.ps1"" -AppDir ""{app}"" -DataDir ""{commonappdata}\KOPINKA"""; Flags: runhidden waituntilterminated; Check: HapusData; RunOnceId: "HapusData"
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\installer\uninstall.ps1"" -AppDir ""{app}"" -DataDir ""{commonappdata}\KOPINKA"" -KeepData"; Flags: runhidden waituntilterminated; Check: SimpanData; RunOnceId: "SimpanData"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\storage"
Type: files; Name: "{app}\KOPINKA-Service.xml"

[Code]
var
  KeepData: Boolean;

function GetPowerShellPath(): String;
var
  Kandidat: String;
begin
  Kandidat := ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe');
  if FileExists(Kandidat) then
  begin
    Result := Kandidat;
    Exit;
  end;

  Kandidat := ExpandConstant('{win}\System32\WindowsPowerShell\v1.0\powershell.exe');
  if FileExists(Kandidat) then
  begin
    Result := Kandidat;
    Exit;
  end;

  Kandidat := ExpandConstant('{win}\SysWOW64\WindowsPowerShell\v1.0\powershell.exe');
  if FileExists(Kandidat) then
  begin
    Result := Kandidat;
    Exit;
  end;

  Result := 'powershell.exe';
end;

procedure GabungkanLog(const SourcePath, DestPath: String);
var
  Kode: Integer;
begin
  if FileExists(SourcePath) then
    Exec('cmd.exe', '/C type "' + SourcePath + '" >> "' + DestPath + '"', '',
      SW_HIDE, ewWaitUntilTerminated, Kode);
end;

function HapusData(): Boolean;
begin
  Result := not KeepData;
end;

function SimpanData(): Boolean;
begin
  Result := KeepData;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
  PsExe, ScriptPath, ScriptContent: String;
begin
  // Hentikan layanan secara berurutan dan tunggu sampai proses benar-benar
  // berhenti. KOPINKA bergantung pada KOPINKA-PostgreSQL, sehingga PostgreSQL
  // tidak bisa dihentikan selama KOPINKA masih berjalan. Tunggu juga sampai
  // postgres.exe melepas DLL-nya agar berkas pgsql\bin tidak gagal diganti.
  PsExe := GetPowerShellPath();
  ScriptPath := ExpandConstant('{tmp}\kopinka-stop-services.ps1');
  ScriptContent :=
    'param([string]$AppDir)' + #13#10 +
    '$ErrorActionPreference = ''SilentlyContinue''' + #13#10 +
    'function Hentikan-Layanan([string]$Nama) {' + #13#10 +
    '    $layanan = Get-Service -Name $Nama -ErrorAction SilentlyContinue' + #13#10 +
    '    if (-not $layanan) { return }' + #13#10 +
    '    if ($layanan.Status -ne ''Stopped'') {' + #13#10 +
    '        try { Stop-Service -Name $Nama -Force -ErrorAction Stop } catch { }' + #13#10 +
    '        for ($i = 0; $i -lt 45; $i++) {' + #13#10 +
    '            $layanan = Get-Service -Name $Nama -ErrorAction SilentlyContinue' + #13#10 +
    '            if (-not $layanan -or $layanan.Status -eq ''Stopped'') { break }' + #13#10 +
    '            Start-Sleep -Seconds 1' + #13#10 +
    '        }' + #13#10 +
    '    }' + #13#10 +
    '}' + #13#10 +
    'Hentikan-Layanan ''KOPINKA''' + #13#10 +
    'Hentikan-Layanan ''KOPINKA-PostgreSQL''' + #13#10 +
    '$prefix = $AppDir.TrimEnd(''\'') + ''\''' + #13#10 +
    '$namaProses = @(''postgres.exe'', ''pg_ctl.exe'', ''koperasi-rust.exe'', ''KOPINKA-Service.exe'', ''kopinka-launcher.exe'')' + #13#10 +
    'for ($i = 0; $i -lt 20; $i++) {' + #13#10 +
    '    $sisa = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {' + #13#10 +
    '        $_.ExecutablePath -and $_.ExecutablePath.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) -and' + #13#10 +
    '        ($namaProses -contains $_.Name)' + #13#10 +
    '    })' + #13#10 +
    '    if ($sisa.Count -eq 0) { break }' + #13#10 +
    '    foreach ($proses in $sisa) {' + #13#10 +
    '        Stop-Process -Id $proses.ProcessId -Force -ErrorAction SilentlyContinue' + #13#10 +
    '    }' + #13#10 +
    '    Start-Sleep -Seconds 1' + #13#10 +
    '}' + #13#10 +
    'Start-Sleep -Seconds 1' + #13#10 +
    '$tersisa = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {' + #13#10 +
    '    $_.ExecutablePath -and $_.ExecutablePath.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) -and' + #13#10 +
    '    ($namaProses -contains $_.Name)' + #13#10 +
    '})' + #13#10 +
    'if ($tersisa.Count -gt 0) { exit 1 }' + #13#10 +
    'exit 0' + #13#10;

  SaveStringToFile(ScriptPath, ScriptContent, False);

  if (not Exec(PsExe,
    '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + ScriptPath + '" -AppDir "' + ExpandConstant('{app}') + '"',
    '', SW_HIDE, ewWaitUntilTerminated, ResultCode)) or (ResultCode <> 0) then
  begin
    Result := 'Gagal menghentikan layanan KOPINKA sebelum pembaruan. Tutup aplikasi lalu coba lagi.';
    Exit;
  end;

  Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode, ErrorCode: Integer;
  Args, LogPath, OutputPath, CmdArgs, PsExe: String;
begin
  if CurStep = ssPostInstall then
  begin
    WizardForm.StatusLabel.Caption := 'Menyiapkan database dan layanan KOPINKA...';
    ForceDirectories(ExpandConstant('{commonappdata}\KOPINKA'));
    LogPath := ExpandConstant('{commonappdata}\KOPINKA\install.log');
    OutputPath := ExpandConstant('{commonappdata}\KOPINKA\install-output.log');
    PsExe := GetPowerShellPath();
    Args := '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' +
      ExpandConstant('{app}\installer\install.ps1') + '" -AppDir "' +
      ExpandConstant('{app}') + '" -DataDir "' +
      ExpandConstant('{commonappdata}\KOPINKA') + '"';

    // Pastikan log selalu ada meskipun PowerShell gagal dijalankan.
    SaveStringToFile(LogPath,
      'Instalasi KOPINKA - ' + GetDateTimeString('yyyy-mm-dd hh:nn:ss', '-', ':') + #13#10 +
      'Menjalankan: ' + PsExe + ' ' + Args + #13#10, False);
    if FileExists(OutputPath) then
      DeleteFile(OutputPath);

    CmdArgs := '/C ""' + PsExe + '" ' + Args + ' > "' + OutputPath + '" 2>&1"';
    if (not Exec('cmd.exe', CmdArgs, ExpandConstant('{app}'), SW_HIDE,
      ewWaitUntilTerminated, ResultCode)) or (ResultCode <> 0) then
    begin
      GabungkanLog(OutputPath, LogPath);

      MsgBox('Penyiapan database atau layanan KOPINKA gagal (kode ' +
        IntToStr(ResultCode) + ').' + #13#10#13#10 +
        'Log instalasi akan dibuka di:' + #13#10 + LogPath, mbError, MB_OK);
      ShellExec('open', LogPath, '', '', SW_SHOWNORMAL, ewNoWait, ErrorCode);
    end;

    if FileExists(OutputPath) then
      DeleteFile(OutputPath);
  end;
end;

function InitializeUninstall(): Boolean;
var
  Res: Integer;
begin
  Res := MsgBox('Hapus juga data database KOPINKA?' + #13#10#13#10 +
    'Pilih Tidak untuk mempertahankan data agar dapat dipakai kembali saat instalasi berikutnya.',
    mbConfirmation, MB_YESNOCANCEL);

  Result := Res <> IDCANCEL;
  KeepData := Res = IDNO;
end;
