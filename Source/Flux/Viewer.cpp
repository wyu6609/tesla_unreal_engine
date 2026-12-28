#include "Flux.h"
#include "Camera/CameraActor.h"
#include "Engine/World.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "Engine/GameViewportClient.h"
#include "Misc/FileHelper.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "Misc/ConfigCacheIni.h"
#include "HAL/FileManager.h"

AFluxGameMode::AFluxGameMode()
{
    DefaultPawnClass=nullptr;
    PlayerControllerClass=AFluxController::StaticClass();
    HUDClass=AFluxHUD::StaticClass();
}
AFluxController::AFluxController()
{
    bAutoManageActiveCameraTarget=false;
    bShowMouseCursor=true;
}
void AFluxController::BeginPlay()
{
    Super::BeginPlay();
    if (!IsLocalController()) return;
    FInputModeGameAndUI Input;
    Input.SetHideCursorDuringCapture(false);
    Input.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
    SetInputMode(Input);
    Stage=GetWorld()->SpawnActor<AActor>();
    USceneComponent* Root=NewObject<USceneComponent>(Stage);
    Stage->SetRootComponent(Root);
    Root->RegisterComponent();
    if (!Studio()) { Fault=TEXT("Studio assets missing. Run Tools/Build.ps1."); return; }
    SetViewTarget(Camera);
    if (!LoadCar()) { Fault=TEXT("Missing or invalid vehicle data. Run npm run export."); return; }
    bReady=true;
    Choose(Vehicle);
    bProof=FParse::Param(FCommandLine::Get(),TEXT("FluxProof"));
    bFilm=FParse::Param(FCommandLine::Get(),TEXT("FluxFilm"));
    FString Locale;
    if(!bProof&&!bFilm&&GConfig)GConfig->GetString(TEXT("Flux.Viewer"),TEXT("Language"),Locale,GGameUserSettingsIni);
    FParse::Value(FCommandLine::Get(),TEXT("FluxLocale="),Locale);
    for(int32 I=0;I<FluxLanguageCount;++I)
        if(Locale==FluxLanguages[I].Code){SetLanguage(I,false);break;}
    if(bProof||bFilm)
    {
        bShowMouseCursor=false;
        if(!FParse::Value(FCommandLine::Get(),TEXT("FluxCaptureDir="),CaptureDir))
            CaptureDir=FPaths::ProjectSavedDir()/(bFilm?TEXT("Film"):TEXT("Proof"));
        IFileManager::Get().MakeDirectory(*CaptureDir,true);
    }
    if(bFilm)
    {
        UGameViewportClient::OnScreenshotCaptured().AddWeakLambda(this,
            [this](int32 W,int32 H,const TArray<FColor>& Pixels)
            {
                TArray64<uint8> Data;
                const FString Path=CaptureDir/FString::Printf(TEXT("Film%04d.jpg"),Frame-1);
                if(!FImageUtils::CompressImage(Data,TEXT("jpg"),FImageView(Pixels.GetData(),W,H),95) ||
                    !FFileHelper::SaveArrayToFile(Data,*Path))
                    FPlatformMisc::RequestExitWithStatus(false,1);
            });
    }
    if(bFilm||FParse::Param(FCommandLine::Get(),TEXT("Documentary")))Tour(0.);
}
void AFluxController::FlushPressedKeys()
{
    Super::FlushPressedKeys();
    ReleasePointer();
}
void AFluxController::EndPlay(const EEndPlayReason::Type Reason)
{
    Audio.Stop();
    Super::EndPlay(Reason);
}
void AFluxController::PlayerTick(float Dt)
{
    Super::PlayerTick(Dt);
    if(!bReady) return;
    if(bFilm){Dt=1.f/24.f;Time=Frame/24.;Direct();}
    else if(!bProof)Inputs(Dt);
    UpdateScene(Dt);
    UpdateCamera(Dt);
    Capture();
}
