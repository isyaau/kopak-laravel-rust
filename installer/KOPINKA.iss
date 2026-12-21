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
begin
  // Hentikan layanan sebelum berkas program diganti.
  Exec('sc.exe', 'stop KOPINKA', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('sc.exe', 'stop KOPINKA-PostgreSQL', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(5000);
  // Pastikan berkas program tidak terkunci bila layanan lambat berhenti.
  Exec('taskkill.exe', '/F /IM KOPINKA-Service.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM koperasi-rust.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(1000);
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
