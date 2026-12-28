#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/HUD.h"
#include "FluxAudio.h"
#include "Async/Future.h"
#include "Flux.generated.h"

class UProceduralMeshComponent;
class UMaterialInstanceDynamic;
class ACameraActor;
class UPointLightComponent;

UCLASS()
class AFluxGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AFluxGameMode();
};

struct FAssembly
{
    FString Id, Key, Name, Detail, Motion;
    FVector Origin, Delta;
    FVector OpticalAxis=FVector::ZeroVector;
    FBox Box;
    UProceduralMeshComponent* Mesh = nullptr;
    UMaterialInterface* OriginalFinish = nullptr;
    bool bGlassContext = false;
    bool bCastsShadow = true;
};
struct FTracePath
{
    FString Key;
    TArray<FVector> Points;
    TArray<UStaticMeshComponent*> Dots;
    UMaterialInstanceDynamic* Glow = nullptr;
};
struct FTextCue { FString Title, Line; double Start, End; };
struct FControl { FBox2D Box; int32 Action; };

enum EViewIndex : int32
{
    Vehicle, Cut, Chassis, Pack, Charge, Cooling, BackDrive, FrontDrive, Vision, Cabin, ViewCount,
    Explode=31, Join, ResetPose, Spin, Play, PauseTour, StopTour, Previous, Next, Scrub, Slide,
    Drive, Brake, Grid, Clear, Focus, ToggleText, Finder, DismissFinder, PageUp, PageDown, EraseQuery,
    HomeAC, FastDC, BrakeView, GearView, AllChassis, SteeringPath, FrontCorner, RearCorner, RegenLimit, ChapterMenu, BodyFrame, ToggleLanguage, DownloadMovie, RevealMovie, JumpChapter=160, ChooseLanguage=200, InspectMatch=1200
};

UCLASS()
class AFluxController : public APlayerController
{
    GENERATED_BODY()
public:
    AFluxController();
    void BeginPlay() override;
    void PlayerTick(float DeltaSeconds) override;
    void EndPlay(const EEndPlayReason::Type Reason) override;
    bool ShouldFlushKeysWhenViewportFocusChanges() const override { return true; }
    void FlushPressedKeys() override;
    bool InputKey(const FInputKeyEventArgs& Params) override;

    AActor* Stage=nullptr;
    ACameraActor* Camera=nullptr;
    UPointLightComponent* CabinFill=nullptr;
    UMaterialInstanceDynamic* CoveMaterial=nullptr;
    UProceduralMeshComponent* Floor=nullptr;
    TArray<FAssembly> Parts;
    // Hold the unique finishes even while every section using one is ghosted.
    UPROPERTY() TArray<TObjectPtr<UMaterialInterface>> FinishesInUse;
    UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> ContextBody;
    UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> ContextInner;
    TArray<FTracePath> Paths;
    TArray<FTracePath> ThermalPaths;
    TArray<FControl> Controls;
    static constexpr int32 Rows=6;
    TArray<int32> Matches;
    FString Query;
    int32 Cursor=0;
    int32 MapTags=0, MapSignals=0;
    bool MapDriver=false, MapOverview=false, MapRoad=false, MapRoute=false, MapCabin=false;
    bool bFinder=false, bSkipShortcuts=false;
    double MapYaw=0., MapPitch=0.;
    bool MapClear=false, PillarClear=false, RearClear=false;
    int32 RearProof=0;
    static constexpr double CardInset=390.;
    bool bFastCharge=false, bBrakeView=false, bGearView=false;
    static constexpr double TireRadiusM=.35605;
    static constexpr double AnimationRate=.06;
    static double ShaftRatio(const FString& Motion)
    {
        // Overall ratio per Model Y manual. The intermediate stage is illustrative.
        return Motion==TEXT("rotor")?9.:Motion==TEXT("gear")?-3.:Motion==TEXT("wheel")?1.:0.;
    }
    double ShaftRPM(const FString& Motion) const
    {
        return Speed/TireRadiusM*60./(2.*UE_DOUBLE_PI)*ShaftRatio(Motion);
    }
    bool ShowGears() const { return bGearView&&!bTour&&(View==BackDrive||View==FrontDrive); }
    bool ShowShafts() const { return ShowGears()&&Selected<0; }
    int32 ShaftLabels=0, FrontProof=0;
    int32 ChassisMode=AllChassis, ChassisTags=0, ChassisProof=0;
    bool ChassisDetail() const { return View==Chassis&&!bTour&&ChassisMode!=AllChassis&&ChassisMode!=BodyFrame; }
    int32 ChassisPart(const FString& Key) const;
    // Illustrative boundary case: no regenerative power accepted on lift.
    bool bNoRegen=false, bFrictionOnly=false;
    int32 BrakePins=0, FlowProof=0;
    bool ShowDrivePath() const { return View==Cut&&Spread<.001&&Selected<0&&!bFocus; }
    bool ShowThermalPath() const { return View==Cooling&&Spread<.001&&Selected<0&&!bFocus; }
    bool MixedBraking() const
    {
        return Power<0.&&(bTour?(Chapter==7&&CueIndex()==2):Power<-.9);
    }
    bool ExposeBrakes() const
    {
        return View==Cut&&(bTour?MixedBraking():bBrakeView);
    }
    int32 CueIndex() const
    {
        const double T=Time-18.*Chapter;
        return T<5.8?0:T<11.7?1:2;
    }
    enum class ESupply : uint8 { Inlet, AC, DC };
    ESupply Supply() const
    {
        if(!bTour)return bFastCharge?ESupply::DC:ESupply::AC;
        return CueIndex()==0?ESupply::Inlet:CueIndex()==1?ESupply::AC:ESupply::DC;
    }
    bool ShowCharge() const { return View==Charge&&Selected<0&&!bFocus&&Spread<.001; }
    const FAssembly* ChargeStage() const;
    int32 ChargeProof=0, ChargeACProof=0, ChargeDCProof=0, ChargeFilmProof=0;
    void FindParts();
    void SearchAction(int32 Index);
    int32 SystemFor(const FAssembly& P) const;
    void Inspect(bool Enable);
    TArray<FTextCue> Cues, LocalizedCues[FluxLanguageCount];
    int32 Language=FluxEnglish, LanguageCursor=FluxEnglish;
    bool bLanguageMenu=false;
    bool SetLanguage(int32 Index,bool Persist=true);
    bool bChapters=false;
    int32 ChapterCursor=0;
    int32 ChapterCount() const { return Cues.Num()/3; }
    FFluxAudio Audio;
    TFuture<FString> MovieCopy;
    FString SavedMovie;
    double MovieNoticeUntil=0.;
    bool bMovieCheck=false;
    void DownloadFilm();
    void PollDownload();
    void RevealFilm();
    FString CaptureDir, Fault;
    FVector Pan=FVector::ZeroVector, Pivot=FVector::ZeroVector;
    FVector2D Pointer, Down, Last;
    int32 View=Vehicle, Selected=-1, Press=-1, Chapter=-1, Frame=0, Warm=0, Shot=-1;
    double Yaw=-52, Pitch=15, Zoom=1, Spread=0, Goal=0, Speed=0, Angle=0, Power=0, Phase=0;
    double Time=0, ZoomHold=0, Distance=900, Step=0, SlideX=0, SlideWidth=1;
    bool bReady=false,bTour=false,bPaused=false,bSpin=false,bHeld=false,bMoved=false,bProof=false;
    bool bFilm=false,bGrid=false,bFocus=false,bText=true,bPanning=false,bSound=false;
    bool Studio();
    bool LoadCar();
    void UpdateScene(double Dt);
    void UpdateCamera(double Dt);
    void Choose(int32 Index);
    void Action(int32 Index);
    void Pick();
    void Tour(double Seconds);
    void Direct(bool bSeek=false);
    void SyncSound();
    void ReleasePointer();
    void Inputs(double Dt);
    void AdvanceTour(double Dt);
    void VerifyLiveAudio(float Dt);
    bool bAudioCheck=false, bAudioCheckPassed=true;
    int32 AudioCheckStep=0;
    double AudioCheckAge=0.;
    void Capture();
    int32 Hover() const;
    // Camera zoom never stalls the narration or film clock.
    bool Waiting() const
    {
        return bPaused || bChapters || (bHeld && Press!=DownloadMovie && Press!=RevealMovie);
    }
    bool Seeing(const FAssembly& Part) const;
    void SetProgress();
};

UCLASS()
class AFluxHUD : public AHUD
{
    GENERATED_BODY()
public:
    void DrawHUD() override;
    UPROPERTY() TObjectPtr<UFont> Face;
};
