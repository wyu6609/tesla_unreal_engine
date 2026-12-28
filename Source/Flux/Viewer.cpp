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
    bMovieCheck=bProof&&FParse::Param(FCommandLine::Get(),TEXT("FluxMovieCheck"));
    bAudioCheck=FParse::Param(FCommandLine::Get(),TEXT("FluxAudioCheck"));
    FString Locale;
    if(!bProof&&!bFilm&&!bAudioCheck&&GConfig)GConfig->GetString(TEXT("Flux.Viewer"),TEXT("Language"),Locale,GGameUserSettingsIni);
    FParse::Value(FCommandLine::Get(),TEXT("FluxLocale="),Locale);
    for(int32 I=0;I<FluxLanguageCount;++I)
        if(Locale==FluxLanguages[I].Code){SetLanguage(I,false);break;}
    if(bProof||bFilm||bAudioCheck)
    {
        bShowMouseCursor=false;
        if(!FParse::Value(FCommandLine::Get(),TEXT("FluxCaptureDir="),CaptureDir))
            CaptureDir=FPaths::ProjectSavedDir()/(bFilm?TEXT("Film"):bAudioCheck?TEXT("AudioProof"):TEXT("Proof"));
        IFileManager::Get().MakeDirectory(*CaptureDir,true);
    }
    if(bFilm)
    {
        // The offline multilingual master has selectable subtitle streams.
        bText=!FParse::Param(FCommandLine::Get(),TEXT("FluxSoftCaptions"));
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
    PollDownload();
    if(bFilm){Dt=1.f/24.f;Time=Frame/24.;Direct();}
    else if(bAudioCheck)VerifyLiveAudio(Dt);
    else if(!bProof)Inputs(Dt);
    UpdateScene(Dt);
    UpdateCamera(Dt);
    Capture();
}

void AFluxController::VerifyLiveAudio(float Dt)
{
    if(bTour)AdvanceTour(Dt);
    if((AudioCheckAge+=Dt)<1.1)return;
    AudioCheckAge=0.;
    auto Check=[this](bool Passed,const TCHAR* What){
        bAudioCheckPassed&=Passed;
        UE_LOG(LogTemp,Display,TEXT("Flux Audio QA %s: %s"),What,Passed?TEXT("PASS"):TEXT("FAIL"));
    };
    auto SelectAtTime=[&](int32 L){
        const double Before=Time;
        Check(SetLanguage(L,false)&&Language==L&&Time==Before,TEXT("language switch preserves tour position"));
    };
    if(AudioCheckStep==0)
    {
        SetLanguage(FluxEnglish,false);
        Tour(1.);
    }
    else if(AudioCheckStep<=FluxLanguageCount)
    {
        Check(bSound&&Audio.IsPlaying()&&!Waiting(),FluxLanguages[Language].Code);
        const auto* Stream=Audio.Stream();
        const double Before=Time;
        ZoomHold=.48;Zoom=1.14;AdvanceTour(.10);
        Check(Audio.Stream()==Stream&&Audio.IsPlaying()&&!Waiting()&&FMath::IsNearlyEqual(Time,Before+.10),TEXT("zoom in leaves active audio stream uninterrupted"));
        ZoomHold=.48;Zoom=1./1.14;AdvanceTour(.10);
        Check(Audio.Stream()==Stream&&Audio.IsPlaying()&&!Waiting()&&FMath::IsNearlyEqual(Time,Before+.20),TEXT("zoom out leaves active audio stream uninterrupted"));
        ZoomHold=0.;
        if(AudioCheckStep<FluxLanguageCount)
        {
            SelectAtTime(AudioCheckStep);
        }
        else Action(PauseTour);
    }
    else if(AudioCheckStep==FluxLanguageCount+1)
    {
        Check(bPaused&&Audio.IsPaused(),TEXT("manual pause reaches active audio component"));
        const double Before=Time;
        ZoomHold=.48;Zoom=1.4;AdvanceTour(.10);
        Check(Time==Before&&Audio.IsPaused(),TEXT("zoom preserves deliberate audio pause"));
        SelectAtTime(FluxEnglish);
    }
    else if(AudioCheckStep==FluxLanguageCount+2)
    {
        Check(bPaused&&Audio.IsPaused(),TEXT("language switch retains deliberate pause"));
        Action(PauseTour);
    }
    else
    {
        Check(!Waiting()&&Audio.IsPlaying(),TEXT("resume after paused language switch"));
        Action(StopTour);
        FFileHelper::SaveStringToFile(bAudioCheckPassed?TEXT("PASS"):TEXT("FAIL"),*(CaptureDir/TEXT("AudioRuntime.txt")));
        FPlatformMisc::RequestExitWithStatus(false,bAudioCheckPassed?0:1);
    }
    ++AudioCheckStep;
}
