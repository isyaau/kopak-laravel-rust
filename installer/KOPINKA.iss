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
SetupIconFile=..\public\favicon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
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
Source: "..\public\build\*"; DestDir: "{app}\public\build"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\public\favicon.ico"; DestDir: "{app}\public"; Flags: ignoreversion
Source: "..\resources\views\app.html"; DestDir: "{app}\resources\views"; Flags: ignoreversion
Source: "..\scripts\pembaruan.ps1"; DestDir: "{app}\scripts"; Flags: ignoreversion
Source: "setup\*"; DestDir: "{app}\installer"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage\KOPINKA-Service.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "stage\runtime\*.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "stage\pgsql\*"; DestDir: "{app}\pgsql"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\KOPINKA"; Filename: "{#MyAppURL}"
Name: "{group}\Folder Data KOPINKA"; Filename: "{commonappdata}\KOPINKA"
Name: "{group}\Hapus KOPINKA"; Filename: "{uninstallexe}"
Name: "{autodesktop}\KOPINKA"; Filename: "{#MyAppURL}"; Tasks: desktopicon

[UninstallRun]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\installer\uninstall.ps1"" -AppDir ""{app}"" -DataDir ""{commonappdata}\KOPINKA"""; Flags: runhidden waituntilterminated; Check: HapusData; RunOnceId: "HapusData"
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\installer\uninstall.ps1"" -AppDir ""{app}"" -DataDir ""{commonappdata}\KOPINKA"" -KeepData"; Flags: runhidden waituntilterminated; Check: SimpanData; RunOnceId: "SimpanData"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\storage"
Type: files; Name: "{app}\KOPINKA-Service.xml"

[Code]
var
  KeepData: Boolean;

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
  ResultCode: Integer;
  Args: String;
  LogPath: String;
begin
  if CurStep = ssPostInstall then
  begin
    WizardForm.StatusLabel.Caption := 'Menyiapkan database dan layanan KOPINKA...';
    LogPath := ExpandConstant('{commonappdata}\KOPINKA\install.log');
    Args := '-NoProfile -ExecutionPolicy Bypass -File "' +
      ExpandConstant('{app}\installer\install.ps1') + '" -AppDir "' +
      ExpandConstant('{app}') + '" -DataDir "' +
      ExpandConstant('{commonappdata}\KOPINKA') + '"';

    if (not Exec('powershell.exe', Args, ExpandConstant('{app}'), SW_HIDE,
      ewWaitUntilTerminated, ResultCode)) or (ResultCode <> 0) then
    begin
      MsgBox('Penyiapan database atau layanan KOPINKA gagal.' + #13#10#13#10 +
        'Periksa log instalasi di:' + #13#10 + LogPath, mbError, MB_OK);
    end;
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
