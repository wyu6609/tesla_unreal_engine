#include "Flux.h"
#include "FluxText.h"
#include "Misc/ConfigCacheIni.h"
#include "ProceduralMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Engine/GameViewportClient.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"
#include "InputKeyEventArgs.h"
#include "Materials/MaterialInstanceDynamic.h"

int32 AFluxController::Hover() const
{
    for(int32 I=Controls.Num()-1;I>=0;--I)
        if(Controls[I].Box.IsInside(Pointer))return Controls[I].Action;
    return -1;
}

void AFluxController::Tour(double Seconds)
{
    const bool KeepPause=bTour&&bPaused;
    bChapters=false; bLanguageMenu=false;
    bHeld=false; Press=-1; Controls.Reset();
    bTour=true; bPaused=KeepPause; Chapter=-1; Time=FMath::Clamp(Seconds,0.,179.95);
    ZoomHold=0.; Step=0.; Pan=FVector::ZeroVector; Zoom=1.;
    SyncSound();
    Direct(true);
}

void AFluxController::SyncSound()
{
    bSound=Audio.Start(this,Language,Time);
    if(!bSound)Audio.Stop();
    else Audio.Pause(Waiting());
}

bool AFluxController::SetLanguage(int32 Index,bool Persist)
{
    if(Index<0||Index>=FluxLanguageCount||LocalizedCues[Index].Num()!=30)return false;
    if(Index!=Language)
    {
        // Open the translated track at the existing film position before
        // retiring the previous one. A failed load keeps the old language.
        if(bTour&&bSound&&!Audio.Start(this,Index,Time))return false;
        Language=Index;
        Cues=LocalizedCues[Index];
        if(bSound)Audio.Pause(Waiting());
    }
    LanguageCursor=Language;
    bLanguageMenu=false;
    Controls.Reset();
    if(Persist&&!bProof&&!bFilm&&GConfig)
    {
        GConfig->SetString(TEXT("Flux.Viewer"),TEXT("Language"),FluxLanguages[Language].Code,GGameUserSettingsIni);
        GConfig->Flush(false,GGameUserSettingsIni);
    }
    return true;
}

void AFluxController::ReleasePointer()
{
    const bool Commit=bTour&&bHeld&&Press==Scrub;
    bHeld=false; Press=-1;
    if(Commit)SyncSound();
}

void AFluxController::Direct(bool bSeek)
{
    const int32 Scene=FMath::Clamp(int32(Time/18.),0,9);
    const double T=Time-Scene*18.;
    auto Ease=[T](double A,double B){const double V=FMath::Clamp((T-A)/(B-A),0.,1.);return V*V*(3.-2.*V);};
    const int32 Sequence[]={Vehicle,Chassis,Pack,Charge,Cooling,BackDrive,FrontDrive,Cut,Vision,Vehicle};
    int32 Want=Sequence[Scene];
    if(Scene==9&&T<6.)Want=Cabin;
    if(Scene==9&&T>=6.&&T<12.)Want=Cut;
    if(Scene!=Chapter||View!=Want){Choose(Want);Chapter=Scene;Step=0.;}
    const double Heading[]={-33,-69,-59,-112,-35,-130,-45,-47,-73,-119};
    const double Tilt[]={10,25,39,30,29,24,23,31,40,17};
    double A=Heading[Scene]-(Scene==5||Scene==3?-1.:1.)*T*2.15, B=Tilt[Scene]+5.*FMath::Sin(T*.18);
    Spread=0.;Power=0.;Speed=0.;
    switch(Scene)
    {
        case 0: Spread=.88*Ease(9.,17.5);B+=17.*Spread;break;
        case 1: Spread=.28*Ease(5.8,10.);break;
        case 2: Spread=.90*Ease(.3,8.)-.48*Ease(12.,18.);break;
        // Keep hose ends seated while tracing the loop. Orbit toward the
        // manifold instead of exploding the ports away from their fittings.
        case 4: A=-72.-T*2.3;B=35.+14.*Ease(3.,12.);break;
        case 5: case 6:
            Spread=.82*Ease(.2,5.8)-.82*Ease(8.,11.7);
            A=Scene==5?-130.+T*1.8:132.-T*2.1;
            B=22.-7.*Ease(7.,13.);
            Power=1.;Speed=5.;Angle=.06*5.*T/.35605;break;
        case 7:
        {
            // Analytic integral keeps seeking and offline renders frame accurate.
            const double V=FMath::Min(5.8,T),D=FMath::Max(0.,T-5.8);
            const double Decel=17.4/12.2;
            Speed=3.*V-Decel*D;Power=T<5.8?1.:T<11.7?-1.:-.30;
            Angle=.06*(1.5*V*V+17.4*D-.5*Decel*D*D)/.35605;
            break;
        }
        case 9:
            A=T<6.?-135.+3.*T:T<12.?-77.+T*2.:-36.-(T-12.)*3.;
            B=T<6.?22.:T<12.?30.:14.;
            if(T>=12.)Spread=1.-Ease(12.,14.95);
            break;
    }
    Phase=FMath::Frac(T*.66);
    if(Scene==7&&T>=5.8)Phase=FMath::Frac((T-5.8)*.66+1.-FMath::Frac(5.8*.66));
    if(bSeek||!Waiting())
    {
        Yaw=A+Step; Pitch=B;
        Angle=(Speed>0.?Angle:0.);
    }
}

void AFluxController::Action(int32 Index)
{
    if(Index==ToggleLanguage)
    {
        bLanguageMenu=!bLanguageMenu;
        LanguageCursor=Language;
        Controls.Reset();
        return;
    }
    if(Index>=ChooseLanguage&&Index<ChooseLanguage+FluxLanguageCount)
    {
        SetLanguage(Index-ChooseLanguage);
        return;
    }
    if(bLanguageMenu)return;
    if(Index==Finder||bFinder){SearchAction(Index);return;}
    if(Index==ChapterMenu)
    {
        if(!bTour||bFilm||bHeld)return;
        bChapters=!bChapters;
        ChapterCursor=Chapter;
        Controls.Reset();
        if(bSound)Audio.Pause(Waiting());
        return;
    }
    if(bChapters&&Index!=StopTour)
    {
        const int32 Target=Index-JumpChapter;
        if(Target>=0&&Target<ChapterCount())Tour(Cues[3*Target].Start);
        return;
    }
    if(Index>=300){if(!bTour&&Parts.IsValidIndex(Index-300))Selected=Index-300;return;}
    if(Index>=0&&Index<ViewCount){Choose(Index);return;}
    switch(Index)
    {
        case AllChassis: case SteeringPath: case FrontCorner: case RearCorner: case BodyFrame:
            if(View==Chassis&&!bTour&&Selected<0)
            {
                Choose(Chassis);
                ChassisMode=Index;
                if(Index==SteeringPath){Yaw=151.;Pitch=24.;}
                if(Index==FrontCorner){Yaw=42.;Pitch=13.;}
                if(Index==RearCorner){Yaw=143.;Pitch=18.;} if(Index==BodyFrame){Yaw=-54.;Pitch=22.;}
            }
            break;
        case GearView:
            if(!bTour&&(View==FrontDrive||View==BackDrive)&&Selected<0)
            {
                const bool Enter=!bGearView;
                Choose(View);
                bGearView=Enter;
                if(Enter){Yaw=View==FrontDrive?63.:117.;Pitch=14.;}
            }
            break;
        case RegenLimit:
            if(View==Cut&&!bTour&&Selected<0)bNoRegen=!bNoRegen;
            break;
        case BrakeView:
            if(View==Cut&&!bTour&&Selected<0)bBrakeView=!bBrakeView;
            break;
        case HomeAC:case FastDC:
            if(!bTour&&View==Charge)
            {
                bFastCharge=Index==FastDC;
                Goal=0.;
            }
            break;
        case Play:Tour(0.);break;
        case PauseTour:bPaused=!bPaused;break;
        case StopTour:
            Audio.Stop(); bChapters=false; bLanguageMenu=false; bTour=false; bPaused=false; ZoomHold=0; Speed=Power=Angle=0;
            bSound=false; ReleasePointer(); Controls.Reset();
            Choose(Vehicle);break;
        case Previous:Tour(FMath::Max(0,Chapter-1)*18.);break;
        case Next:Tour(FMath::Min(9,Chapter+1)*18.);break;
        case ResetPose: Speed=Power=Angle=0; Choose(View);break;
        case Spin:bSpin=!bSpin;break;
        case Grid:bGrid=!bGrid;break;
        case ToggleText:bText=!bText;break;
        case DownloadMovie: DownloadFilm();break;
        case RevealMovie: RevealFilm();break;
        case Clear:if(bFocus)Inspect(false);Selected=-1;Zoom=1.;Pan=FVector::ZeroVector;break;
        case Focus:Inspect(!bFocus);break;
        case Explode:case Join: Goal=Index==Explode?1.:0.;if(bFocus)Inspect(false);break;
    }
}

void AFluxController::SetProgress()
{
    double V=FMath::Clamp((Pointer.X-SlideX)/SlideWidth,0.,1.);
    if(bTour){Time=V*179.94;Direct(true);}
    else {Goal=Spread=V;if(bFocus)Inspect(false);}
}

void AFluxController::Inputs(double Dt)
{
    const bool Mouse=GetMousePosition(Pointer.X,Pointer.Y);
    auto Key=[this](FKey K){return WasInputKeyJustPressed(K);};
    ZoomHold=FMath::Max(0.,ZoomHold-Dt);
    if(bSkipShortcuts){bSkipShortcuts=false;return;}
    if(bFinder)
    {
        if(Mouse&&Key(EKeys::LeftMouseButton))
        {
            const int32 Control=Hover();
            Action(Control<0?DismissFinder:Control);
        }
        return;
    }
    if(bLanguageMenu)
    {
        if(Key(EKeys::Escape)||Key(EKeys::M))Action(ToggleLanguage);
        else if(Key(EKeys::Up))LanguageCursor=(LanguageCursor+FluxLanguageCount-1)%FluxLanguageCount;
        else if(Key(EKeys::Down))LanguageCursor=(LanguageCursor+1)%FluxLanguageCount;
        else if(Key(EKeys::Enter))Action(ChooseLanguage+LanguageCursor);
        else if(Mouse&&Key(EKeys::LeftMouseButton))
        {
            const int32 Click=Hover();
            Action(Click<0?ToggleLanguage:Click);
        }
        if(bTour)AdvanceTour(Dt);
        return;
    }
    if(!bChapters&&Key(EKeys::M)&&!bHeld)
    {
        Action(ToggleLanguage);
        if(bTour)AdvanceTour(Dt);
        return;
    }
    if(bTour&&Key(EKeys::K)&&!bHeld){Action(ChapterMenu);return;}
    if(bChapters)
    {
        if(Key(EKeys::Escape))Action(ChapterMenu);
        else if(Key(EKeys::Up))ChapterCursor=FMath::Max(0,ChapterCursor-1);
        else if(Key(EKeys::Down))ChapterCursor=FMath::Min(ChapterCount()-1,ChapterCursor+1);
        else if(Key(EKeys::Enter))Action(JumpChapter+ChapterCursor);
        else if(Mouse&&Key(EKeys::LeftMouseButton))
        {
            const int32 Click=Hover();
            Action(Click<0?ChapterMenu:Click);
        }
        return;
    }
    if(!bTour&&Key(EKeys::Slash)){Action(Finder);return;}
    if(Key(EKeys::SpaceBar))Action(bTour?PauseTour:Play);
    if(Key(EKeys::Escape))Action(bTour?StopTour:Selected>=0?Clear:Vehicle);
    if(Key(EKeys::G))Action(Grid);
    if(bTour)
    {
        if(Key(EKeys::Right))Action(Next);
        if(Key(EKeys::Left))Action(Previous);
        if(Key(EKeys::T))Action(ToggleText);
    }
    else
    {
        if(Key(EKeys::R))Action(ResetPose);
        if(Key(EKeys::B))Action(BrakeView);
        if(Key(EKeys::L))Action(RegenLimit);
        if(Key(EKeys::D))Action(GearView);
        if(View==Chassis&&Selected<0)
        {
            if(Key(EKeys::Zero))Action(AllChassis);
            if(Key(EKeys::One))Action(SteeringPath);
            if(Key(EKeys::Two))Action(FrontCorner);
            if(Key(EKeys::Three))Action(RearCorner); if(Key(EKeys::Four))Action(BodyFrame);
        }
        if(View==Charge&&Selected<0)
        {
            if(Key(EKeys::One))Action(HomeAC);
            if(Key(EKeys::Two))Action(FastDC);
        }
        if(Key(EKeys::F)&&Selected>=0)Action(Focus);
        if(Key(EKeys::E))Action(Explode);
        if(Key(EKeys::A))Action(Join);
        if(Key(EKeys::C))Action(View==Cut?Vehicle:Cut);
        if(Key(EKeys::O))Action(Spin);
        if(Key(EKeys::Right))Action((View+1)%ViewCount);
        if(Key(EKeys::Left))Action((View+ViewCount-1)%ViewCount);
    }
    const double Wheel=(Key(EKeys::MouseScrollUp)?1.:0.)-(Key(EKeys::MouseScrollDown)?1.:0.);
    if(Wheel!=0.){Zoom=FMath::Clamp(Zoom*FMath::Pow(1.14,Wheel),.5,8.);ZoomHold=.48;}
    const bool Right=IsInputKeyDown(EKeys::RightMouseButton);
    if(Mouse&&(Key(EKeys::LeftMouseButton)||Key(EKeys::RightMouseButton)))
    {
        Press=Hover();Down=Last=Pointer;bHeld=true;bMoved=false;
        bPanning=Right||IsInputKeyDown(EKeys::LeftShift);
        if(Press==Scrub){Step=0.;Pan=FVector::ZeroVector;Zoom=1.;Distance=0.;}
        if(Press==Slide||Press==Scrub)SetProgress();
    }
    if(bHeld)
    {
        const bool Released=!IsInputKeyDown(EKeys::LeftMouseButton)&&!Right;
        if(Mouse)
        {
            const FVector2D Delta=Pointer-Last;
            if((Pointer-Down).Size()>3.)bMoved=true;
            if(Press==Slide||Press==Scrub)SetProgress();
            if(bMoved&&Press<0)
            {
                if(bPanning)
                {
                    int32 W=1,H=1; GetViewportSize(W,H);
                    Pan+=(Camera->GetActorUpVector()*Delta.Y-Camera->GetActorRightVector()*Delta.X)*(.65*Distance/FMath::Max(1,W));
                }
                else {Yaw-=.26*Delta.X;Pitch=FMath::Clamp(Pitch+.22*Delta.Y,-12.,87.);Step-=.26*Delta.X;}
                bSpin=false;
            }
            Last=Pointer;
        }
        if(Released)
        {
            const int32 Click=Press;
            ReleasePointer();
            if(Click!=Scrub&&Mouse&&!bMoved&&Click==Hover())
            {
                if(Click>=0)Action(Click);
                else if(!bTour)Pick();
            }
        }
    }
    if(bTour)AdvanceTour(Dt);
}

void AFluxController::AdvanceTour(double Dt)
{
    if(bSound && Audio.IsPaused()!=Waiting())Audio.Pause(Waiting());
    if(Waiting())return;
    Time+=Dt;
    if(Time>=180.){Action(StopTour);return;}
    Step*=FMath::Exp(-1.7*Dt);
    Pan*=FMath::Exp(-1.7*Dt);
    // Preserve the user's zoom briefly without stalling the film or narration.
    if(ZoomHold<=0.)Zoom=FMath::Lerp(Zoom,1.,1.-FMath::Exp(-1.7*Dt));
    const double Was=Pitch;
    Direct();
    Pitch=FMath::Lerp(Was,Pitch,1.-FMath::Exp(-3.*Dt));
}

void AFluxController::Capture()
{
    if(!bProof&&!bFilm)return;
    if(++Warm<85)return;
    if(bMovieCheck)
    {
        auto Fail=[&]()
        {
            UE_LOG(LogTemp,Error,TEXT("Flux MP4 proof failed at step %d"),Shot);
            FPlatformMisc::RequestExitWithStatus(false,1);
        };
        auto CaptureStill=[&](int32 N)
        {
            FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("Download%02d.png"),N),false,false);
        };
        auto HasButton=[&](int32 Target)
        {
            for(const auto& Control:Controls)
            {
                if(Control.Action!=Target)continue;
                Pointer=Control.Box.GetCenter();
                return Hover()==Target;
            }
            return false;
        };
        if(Warm>2400){Fail();return;}
        if(Shot==-1||Shot==3)
        {
            if(!HasButton(DownloadMovie)){Fail();return;}
            CaptureStill(Shot==-1?0:2);
            ++Shot;
        }
        else if(Shot==0||Shot==4)
        {
            if(!HasButton(DownloadMovie)){Fail();return;}
            Action(Hover());
            if(!MovieCopy.IsValid()){Fail();return;}
            Action(DownloadMovie); // A second click in the same tick must be ignored.
            ++Shot;
        }
        else if(Shot==1||Shot==5)
        {
            if(MovieCopy.IsValid())return;
            const auto Expected=Shot==1?TEXT("Model-Y-Juniper.mp4"):TEXT("Model-Y-Juniper (1).mp4");
            if(FPaths::GetCleanFilename(SavedMovie)!=Expected){Fail();return;}
            // Wait until the completion notice was drawn by the HUD.
            if(!HasButton(RevealMovie))return;
            if(Shot==5&&(!bTour||!bPaused||Time!=63.)){Fail();return;}
            CaptureStill(Shot==1?1:3);
            ++Shot;
        }
        else if(Shot==2)
        {
            MovieNoticeUntil=0.;
            Tour(63.); // AC badge shares the toolbar with the save button.
            bPaused=true;
            ++Shot;
        }
        else
        {
            if(!FFileHelper::SaveStringToFile(TEXT("PASS"),*(CaptureDir/TEXT("Download.txt")))){Fail();return;}
            FPlatformMisc::RequestExit(false);
        }
        return;
    }
    // Exercise chapter entry, detail framing and full material restoration
    // through the same controller used by interactive and film playback.
    if(bProof&&FParse::Param(FCommandLine::Get(),TEXT("FluxContextProof")))
    {
        constexpr int32 Settle=28;
        static const double Samples[]={2.,15.,18.5,27.,36.5,45.,54.5,63.,72.5,81.,
            90.5,99.,108.5,117.,126.5,141.,144.5,153.,162.5,166.,171.,178.,-1.};
        const int32 N=(Warm-85)/Settle, PhaseFrame=(Warm-85)%Settle;
        if(N>=int32(UE_ARRAY_COUNT(Samples))){FPlatformMisc::RequestExit(false);return;}
        if(PhaseFrame==0)
        {
            if(Samples[N]<0.)Action(StopTour);
            else {Tour(Samples[N]);bPaused=true;}
        }
        if(PhaseFrame==Settle-1)
        {
            int32 Solid=0,Glass=0;
            bool Good=true;
            for(const auto& P:Parts)
            {
                const bool Focused=Seeing(P);
                const bool Context=bTour&&View!=Vehicle&&!Focused;
                const auto* Bound=P.Mesh->GetMaterial(0);
                Good&=P.Mesh->IsVisible()==(Focused||Context)&&P.bGlassContext==Context;
                Good&=Context?(Bound==ContextBody.Get()||Bound==ContextInner.Get()):Bound==P.OriginalFinish;
                if(Context)
                {
                    Good&=P.Mesh->GetComponentLocation().Equals(P.Origin,.001);
                    ++Glass;
                }
                if(Focused)++Solid;
            }
            Good&=Solid>0&&((View==Vehicle&&Glass==0)||(View!=Vehicle&&Glass>0));
            UE_LOG(LogTemp,Display,TEXT("Flux Context %02d %.1f s solid %d glass %d %s"),
                N,Samples[N],Solid,Glass,Good?TEXT("PASS"):TEXT("FAIL"));
            FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("Context%02d.png"),N),false,false);
        }
        return;
    }
    // Locked studio cameras for comparisons. Only entered by -FluxProof
    // -FluxExteriorProof. No changes to the interactive camera or UI.
    if(bProof&&FParse::Param(FCommandLine::Get(),TEXT("FluxExteriorProof")))
    {
        struct FStudy { const TCHAR* Name; FVector Target; double Az,El,Range,EV=0.,Bloom=.17,Open=0.; };
        static const FVector Nose(229,0,79), Tail(-239,0,104);
        static const FStudy Views[]={
            {TEXT("Front"),Nose,0,0,365},{TEXT("Rear"),Tail,180,0,365},
            {TEXT("FrontLeft"),Nose,-45,3,375},{TEXT("FrontRight"),Nose,45,3,375},
            {TEXT("RearLeft"),Tail,-135,3,375},{TEXT("RearRight"),Tail,135,3,375},
            {TEXT("FrontJoinL"),{222,-51,78},-14,3,102},{TEXT("FrontJoinR"),{222,51,78},14,3,102},
            {TEXT("RearJoinL"),{-236,-65,104},-155,0,106},{TEXT("RearJoinR"),{-236,65,104},155,0,106},
            {TEXT("RearLetters"),Tail,180,0,138},
            {TEXT("FrontLowEV"),Nose,0,0,365,-1},{TEXT("FrontHighEV"),Nose,0,0,365,1},
            {TEXT("RearLowEV"),Tail,180,0,365,-1},{TEXT("RearHighEV"),Tail,180,0,365,1},
            {TEXT("FrontNoBloom"),Nose,0,0,365,0,0},{TEXT("RearNoBloom"),Tail,180,0,365,0,0},
            {TEXT("FrontWellL"),{144.5,-87,43},-90,0,275},{TEXT("FrontWellR"),{144.5,87,43},90,0,275},
            {TEXT("RearWellL"),{-144.5,-87,43},-90,0,275},{TEXT("RearWellR"),{-144.5,87,43},90,0,275},
            {TEXT("DoorL"),{-99,-85,77},-90,3,355},{TEXT("DoorR"),{-99,85,77},90,3,355},
            {TEXT("ArchLowL"),{144,-83,51},-62,-12,230},{TEXT("ArchLowR"),{144,83,51},62,-12,230},
            {TEXT("Glass"),{-180,0,131},-180,61,406},
            {TEXT("BeforeShell"),{0,0,81},-75,8,975,0,.17,.179},
            {TEXT("AfterShell"),{0,0,81},-75,8,975,0,.17,.181},
            {TEXT("Mid"),{0,0,81},-75,8,1080,0,.17,.5},
            {TEXT("Open"),{0,0,81},-75,8,1300,0,.17,1},
            {TEXT("Return"),{0,0,81},-75,8,975},
            {TEXT("UnderBrow"),Tail,180,-11,280}
        };
        // Keep the original exterior suite unchanged. Additional low views
        // reveal the hood crown and the transition into each fender.
        static const FStudy HoodViews[]={
            {TEXT("HoodRight"),{0,0,81},-54,5.5,845},
            {TEXT("HoodLeft"),{0,0,81},54,5.5,845},
            {TEXT("HoodRightDetail"),{163,0,93},-54,6,417},
            {TEXT("HoodLeftDetail"),{163,0,93},54,6,417},
            {TEXT("HoodRaking"),{168,0,91},-72,14,390},
            {TEXT("HoodAbove"),{168,0,91},-27,40,415}
        };
        const int32 StepIndex=Warm-85;
        if(StepIndex==0)
        {
            Choose(Vehicle);
            if(AHUD* Overlay=GetHUD())Overlay->bShowHUD=false;
        }
        constexpr int32 Settle=22;
        const int32 N=StepIndex/Settle;
        const bool bDark=FParse::Param(FCommandLine::Get(),TEXT("FluxLampsOff"));
        const bool bHood=FParse::Param(FCommandLine::Get(),TEXT("FluxHoodProof"));
        const int32 Total=bHood?int32(UE_ARRAY_COUNT(HoodViews)):bDark?17:int32(UE_ARRAY_COUNT(Views));
        if(N>=Total){FPlatformMisc::RequestExit(false);return;}
        const FStudy& S=bHood?HoodViews[N]:Views[N];
        Goal=Spread=S.Open;
        const FVector Sight=FRotator(S.El,S.Az,0.).Vector();
        Camera->SetActorLocationAndRotation(S.Target+Sight*S.Range,(-Sight).Rotation());
        auto& PP=Camera->GetCameraComponent()->PostProcessSettings;
        PP.AutoExposureBias=float(S.EV);
        PP.BloomIntensity=float(S.Bloom);
        if(StepIndex%Settle==Settle-1)
            FScreenshotRequest::RequestScreenshot(CaptureDir/(FString(S.Name)+TEXT(".png")),false,false);
        return;
    }
    // Optional inspection turntable. Use the real materials, view transforms
    // and renderer. Capture the settled profiles as well as a moving orbit.
    if(bProof && FParse::Param(FCommandLine::Get(),TEXT("FluxPaintProof")))
    {
        const int32 Tick=Warm-85;
        constexpr int32 Hold=44, Views=10, Orbit=144;
        if(Tick==0) Choose(Vehicle);
        // Capture-free wall-clock frame samples on the standard turntable.
        if(Tick>0&&Tick<Views*Hold&&Tick%Hold>6&&Tick%Hold<Hold-2)
            UE_LOG(LogTemp,Display,TEXT("Flux Frame %d %.4f"),Tick/Hold,FApp::GetDeltaTime()*1000.);
        if(Tick>=Views*Hold+Orbit){FPlatformMisc::RequestExit(false);return;}
        if(Tick<Views*Hold)
        {
            const int32 Index=Tick/Hold;
            Yaw=Index<8 ? 90.+45.*Index : (Index==8 ? -67. : 45.);
            Pitch=Index<8 ? (Index%2 ? 16. : 6.) : (Index==8 ? 78. : 87.);
            if(Tick%Hold==Hold-1)
                FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("Panel%02d.png"),Index),false,false);
        }
        else
        {
            const int32 T=Tick-Views*Hold;
            Yaw=405.+T*360./Orbit;
            Pitch=12.+8.*FMath::Sin(T*UE_DOUBLE_PI/Orbit);
            if(T%6==5)
                FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("Orbit%02d.png"),T/6),false,false);
        }
        return;
    }

    if(bFilm)
    {
        if(Frame>=4320){FPlatformMisc::RequestExit(false);return;}
        FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("Film%04d.png"),Frame++),false,false);
        return;
    }
    if(Warm%35==0 && Shot>=0) FScreenshotRequest::RequestScreenshot(CaptureDir/FString::Printf(TEXT("View%02d.png"),Shot),false,false);
    if(Warm%35!=1)return;
    ++Shot;
    if(Shot==8)MapOverview=MapTags==10&&MapSignals==9&&MapDriver;
    if(Shot==15)MapRoad=MapTags==10&&MapSignals==8&&!MapDriver;
    if(Shot==19){MapRoute=MapTags==10&&MapSignals==1&&!MapDriver;PillarClear=MapClear;}
    if(Shot==20)MapCabin=MapTags==10&&MapSignals==1&&MapDriver;
    if(Shot==9)ChargeACProof=ChargeProof;
    if(Shot==22)ChargeDCProof=ChargeProof;
    if(Shot==24)ChargeFilmProof=ChargeProof;
    if(Shot==27)FrontProof=ShaftLabels;
    if(Shot==28)RearProof=ShaftLabels;
    if(Shot==29)RearClear=MapClear&&MapTags==10&&MapSignals==1&&!MapDriver;
    if(Shot==30&&ChassisTags==5)ChassisProof|=1;
    if(Shot==31&&ChassisTags==4)ChassisProof|=2;
    if(Shot==32&&ChassisTags==4)ChassisProof|=4;
    if(Shot==33&&BrakePins==0&&Power<0.&&!MixedBraking())FlowProof|=1;
    if(Shot==34&&BrakePins==4&&Power==0.&&bFrictionOnly)FlowProof|=2;
    if(Shot==35&&BrakePins==4&&MixedBraking())FlowProof|=4;
    if(Shot>38)
    {
        bool Passed=true;
        auto Check=[&](bool Result,const TCHAR* Test)
        {
            UE_LOG(LogTemp,Display,TEXT("Flux QA %s: %s"),Test,Result?TEXT("PASS"):TEXT("FAIL"));
            Passed&=Result;
        };
        Press=-1;
        Check(bTour&&bChapters&&Waiting()&&!bPaused&&ChapterCursor==8,TEXT("chapter picker holds playback"));
        int32 RowsFound=0;
        for(const auto& Control:Controls)
        {
            if(Control.Action<JumpChapter||Control.Action>=JumpChapter+ChapterCount())continue;
            Pointer=Control.Box.GetCenter();
            if(Hover()==Control.Action)RowsFound|=1<<(Control.Action-JumpChapter);
        }
        Check(RowsFound==1023&&Controls.Num()==12,TEXT("ten clickable chapters and no underlying controls"));
        Action(JumpChapter+10);Action(Next);
        Check(bChapters&&Time==150.,TEXT("menu blocks stale and out of range actions"));
        Action(ChapterMenu);
        Check(!Waiting()&&Time==150.&&Chapter==8,TEXT("dismiss without seeking"));
        Action(ChapterMenu);Action(JumpChapter+3);
        Check(!Waiting()&&Time==54.&&Chapter==3&&View==Charge&&CueIndex()==0,TEXT("jump and play charging"));
        const int32 InitialLanguage=Language;
        bool Translated=FluxText::Complete();
        for(int32 L=0;L<FluxLanguageCount;++L)
        {
            Translated&=SetLanguage(L,false)&&Time==54.&&Chapter==3&&Cues.Num()==30;
            Translated&=L==FluxEnglish||FluxText::Translate(TEXT("Play walkthrough"),L)!=TEXT("Play walkthrough");
            for(const auto& Part:Parts)Translated&=FluxText::HasPart(Part.Key);
        }
        SetLanguage(InitialLanguage,false);
        Check(Translated,TEXT("five-language captions, interface and all part cards remain aligned"));
        Action(PauseTour);
        bool Aligned=true;
        for(int32 I=0;I<ChapterCount();++I)
        {
            Action(ChapterMenu);Action(JumpChapter+I);
            Aligned&=bPaused&&Waiting()&&!bChapters&&Time==18.*I&&Chapter==I&&CueIndex()==0;
        }
        Check(Aligned,TEXT("all chapter starts preserve manual pause"));
        Action(ChapterMenu);Action(ChapterMenu);
        Check(bPaused&&Waiting()&&Time==162.,TEXT("cancel maintains manual pause"));
        Action(ChapterMenu);Action(StopTour);
        Check(!bTour&&!bChapters&&!Waiting()&&View==Vehicle,TEXT("chapter menu clears on exit"));
        Check(FlowProof==7,TEXT("caliper overlays for recovery, friction and combined braking"));
        auto Trails=[this]()
        {
            int32 Count=0;
            for(const auto& Path:Paths)for(const auto* Dot:Path.Dots)if(Dot->IsVisible())++Count;
            return Count;
        };
        Choose(Cut);Speed=10.;UpdateScene(1.);
        const double NormalSpeed=Speed;
        Check(Power<0.&&!MixedBraking()&&Trails()>0,TEXT("normal lift returns energy"));
        Action(RegenLimit);Speed=10.;UpdateScene(1.);
        Check(bFrictionOnly&&Speed==NormalSpeed&&Power==0.&&Trails()==0,TEXT("zero recovery keeps lift deceleration"));
        Press=Drive;UpdateScene(.5);
        Check(!bFrictionOnly&&Power>0.&&Trails()>0,TEXT("battery can still discharge"));
        Press=Brake;UpdateScene(.2);
        Check(bFrictionOnly&&!MixedBraking()&&Trails()==0,TEXT("no false return on hard stop"));
        Action(RegenLimit);UpdateScene(.2);
        Check(MixedBraking()&&Trails()>0,TEXT("recovery restored during braking"));
        Press=-1;Spread=Goal=.04;UpdateScene(.1);
        Check(!ShowDrivePath()&&!Trails(),TEXT("hide drive traces on separated connections"));
        Action(RegenLimit);Action(ResetPose);
        Check(!bNoRegen&&!bFrictionOnly&&Speed==0.,TEXT("reset battery acceptance"));
        Check(FrontProof==3&&RearProof==3,TEXT("three projected shaft labels on both motors"));
        Check(ChargeACProof==1&&ChargeDCProof==2,TEXT("both charge overlays rendered"));
        Tour(69.);
        Check(ChargeFilmProof==2&&ChargeStage()&&ChargeStage()->Key==TEXT("fastContactor"),TEXT("DC chapter uses switch"));
        Tour(63.);
        Check(ChargeStage()&&ChargeStage()->Key==TEXT("pcs")&&Supply()==ESupply::AC,TEXT("seek backward to onboard AC"));
        Tour(55.);
        Check(ShowCharge()&&!ChargeStage()&&Supply()==ESupply::Inlet,TEXT("shared charge inlet introduction"));
        Action(StopTour);Choose(Charge);Action(FastDC);
        Check(ChargeStage()&&ChargeStage()->Key==TEXT("fastContactor"),TEXT("select fast DC"));
        Action(Explode);UpdateScene(2.);
        Check(!ShowCharge()&&!ChargeStage()&&Spread==1.,TEXT("no flow across exploded charge parts"));
        Action(HomeAC);UpdateScene(2.);
        Check(Spread==0.&&ChargeStage()&&ChargeStage()->Key==TEXT("pcs"),TEXT("reassemble on home AC"));
        Action(FastDC);Action(ResetPose);
        Check(Supply()==ESupply::AC&&Speed==0.,TEXT("reset charging"));
        Check(MapOverview,TEXT("nine camera feeds and ten labels"));
        Check(MapRoad,TEXT("road perception excludes cabin camera"));
        Check(MapRoute,TEXT("single selected signal"));
        Check(PillarClear,TEXT("pillar route and silhouette clear of part card"));
        Check(RearClear,TEXT("liftgate route and silhouette clear after inspection"));
        Check(MapCabin,TEXT("driver attention cue"));
        Action(StopTour);
        Choose(Vision);
        Action(Finder);Query=TEXT("cabin camera");FindParts();Action(InspectMatch);
        Check(!bFinder&&View==Vision&&bFocus&&Parts.IsValidIndex(Selected)&&Parts[Selected].Key==TEXT("cabinCam"),TEXT("find camera and inspect"));
        Check(Parts.IsValidIndex(Selected)&&(FRotator(Pitch,Yaw,0.).Vector()|Parts[Selected].OpticalAxis)>.8,TEXT("camera lens faces viewer"));
        Action(Focus);
        Check(!bFocus&&Yaw==-65.&&Pitch==37.,TEXT("return to camera map from finder"));
        Yaw=-41.;Pitch=26.; Action(Focus); Yaw+=88.; Action(Clear);
        Check(Yaw==-41.&&Pitch==26.&&Selected==-1,TEXT("restore custom map angle on close"));
        Action(Finder);
        TSet<FString> AllKeys; for(const auto& Part:Parts)AllKeys.Add(Part.Key); Check(Matches.Num()==AllKeys.Num()&&AllKeys.Num()>177,TEXT("one result per assembly"));
        SearchAction(PageDown);
        Check(Cursor==Rows,TEXT("next result page"));
        auto Type=[&](const FKey& Key)
        {
            FInputKeyEventArgs Event;
            Event.Key=Key;Event.Event=IE_Pressed;
            InputKey(Event);
        };
        Type(EKeys::L);Type(EKeys::I);Type(EKeys::D);
        Check(Query==TEXT("lid")&&Matches.Num()>0&&Cursor==0,TEXT("finder key input"));
        Query=TEXT("battery lid");FindParts();Type(EKeys::Enter);
        Check(bFocus&&View==Pack&&Parts.IsValidIndex(Selected)&&Parts[Selected].Key==TEXT("packLid"),TEXT("find hidden lid"));
        Action(Focus);
        Check(!bFocus&&Parts.IsValidIndex(Selected)&&Seeing(Parts[Selected]),TEXT("show hidden lid in system"));
        Action(Clear);
        Action(Finder);
        Query=TEXT("zzzzzz");FindParts();
        Check(Matches.IsEmpty(),TEXT("empty result"));
        Type(EKeys::Escape);
        Check(!bFinder&&!bFocus&&Selected==-1,TEXT("dismiss finder"));
        Choose(BackDrive);
        Selected=Parts.IndexOfByPredicate([](const auto& P){return P.Key==TEXT("rear_rotor");});
        Action(Focus);
        Check(bFocus&&Parts.IsValidIndex(Selected)&&Seeing(Parts[Selected])&&!Seeing(Parts[0]),TEXT("part isolation"));
        Action(Clear);
        Choose(Cut);
        Speed=0.;Angle=0.;Press=Drive;
        UpdateScene(.5);
        Check(Speed>0.&&Power>0.&&Angle>0.,TEXT("launch and rotation"));
        Press=-1;
        const double Peak=Speed;
        UpdateScene(.2);
        Check(Speed<Peak&&Power<0.,TEXT("lift and regeneration"));
        Press=Brake;
        UpdateScene(.5);
        Check(Speed==0.&&Power==0.,TEXT("brake to stop"));
        Press=-1;
        Action(Explode);UpdateScene(2.);
        Check(Spread==1.,TEXT("explode"));
        Action(Join);UpdateScene(2.);
        Check(Spread==0.,TEXT("assemble"));
        auto InFrame=[this](const TCHAR* Key)
        {
            const auto* P=Parts.FindByPredicate([&](const auto& Part){return Part.Key==Key;});
            return P&&Seeing(*P);
        };
        Check(ChassisProof==7,TEXT("steering and both suspension corners have projected markers"));
        Choose(Chassis);Action(BodyFrame);
        Check(InFrame(TEXT("shell_floor"))&&InFrame(TEXT("shell_hinge_l"))&&InFrame(TEXT("shell_roof_l"))&&
            InFrame(TEXT("shell_rear_floor"))&&!InFrame(TEXT("fl_knuckle"))&&!InFrame(TEXT("steerWheel")),TEXT("body frame includes cabin structure and excludes suspension"));
        Action(Explode);UpdateScene(2.);
        Check(Spread==1.&&InFrame(TEXT("shell_floor")),TEXT("body frame explodes"));
        Action(ResetPose);Check(ChassisMode==AllChassis&&!InFrame(TEXT("shell_floor")),TEXT("body frame resets to chassis"));
        Choose(Cut);Check(!InFrame(TEXT("shell_floor"))&&!InFrame(TEXT("shell_roof_l"))&&InFrame(TEXT("cells")),TEXT("power cutaway remains exposed"));
        Choose(Chassis);
        Check(InFrame(TEXT("steerWheel"))&&InFrame(TEXT("steering_column"))&&InFrame(TEXT("steering_rack")),TEXT("full steering chain in chassis"));
        Action(SteeringPath);
        Check(ChassisDetail()&&InFrame(TEXT("steerWheel"))&&InFrame(TEXT("steering_column"))&&InFrame(TEXT("steering_rack"))&&
            InFrame(TEXT("fl_knuckle"))&&InFrame(TEXT("fr_knuckle"))&&!InFrame(TEXT("rl_knuckle")),TEXT("steering reaches both front uprights"));
        Action(FrontCorner);
        Check(InFrame(TEXT("fl_upper"))&&InFrame(TEXT("fl_lower"))&&InFrame(TEXT("fl_damper"))&&
            InFrame(TEXT("fl_knuckle"))&&!InFrame(TEXT("steering_rack")),TEXT("front wishbone corner"));
        Action(RearCorner);
        Check(InFrame(TEXT("rl_links"))&&InFrame(TEXT("rl_spring"))&&InFrame(TEXT("rl_damper"))&&
            InFrame(TEXT("rl_knuckle"))&&!InFrame(TEXT("fl_upper")),TEXT("separate rear spring and damper"));
        const int32 Coil=Parts.IndexOfByPredicate([](const auto& Part){return Part.Key==TEXT("rl_spring");});
        if(Coil!=INDEX_NONE)Action(300+Coil);
        Action(Focus);
        Check(bFocus&&InFrame(TEXT("rl_spring"))&&!InFrame(TEXT("rl_damper")),TEXT("inspect rear coil"));
        Action(Clear);Action(Explode);UpdateScene(2.);
        Check(Spread==1.&&InFrame(TEXT("rl_damper"))&&!InFrame(TEXT("fl_damper")),TEXT("explode one corner"));
        Action(ResetPose);
        Check(!ChassisDetail()&&Spread==0.&&InFrame(TEXT("fl_upper")),TEXT("reset complete chassis"));
        Action(SteeringPath);
        Tour(20.);Check(!ChassisDetail()&&!InFrame(TEXT("steerWheel"))&&View==Chassis&&InFrame(TEXT("packTray")),TEXT("chassis battery cue"));
        Tour(27.);Check(View==Chassis&&!InFrame(TEXT("packTray"))&&InFrame(TEXT("fl_upper")),TEXT("chassis wishbone cue"));
        Action(StopTour);
        Choose(Cooling);
        bool SeparateRuns=ThermalPaths.Num()>=8;
        for(const auto& Run:ThermalPaths)
            SeparateRuns&=!Run.Key.IsEmpty()&&Run.Points.Num()>=2&&Run.Dots.Num()==0&&!Run.Glow;
        Check(SeparateRuns,TEXT("load at least eight independent coolant runs"));
        Check(ShowThermalPath(),TEXT("show coolant routes on assembled thermal system"));
        Check(InFrame(TEXT("frontLoop"))&&InFrame(TEXT("front_case"))&&
            InFrame(TEXT("rearLoop"))&&InFrame(TEXT("rear_case"))&&InFrame(TEXT("pcs"))&&
            InFrame(TEXT("front_inverter"))&&InFrame(TEXT("rear_inverter"))&&
            InFrame(TEXT("front_inverter_lid"))&&InFrame(TEXT("rear_inverter_lid")),TEXT("drive cooler endpoints"));
        Check(InFrame(TEXT("computerCooling"))&&InFrame(TEXT("aiComputer"))&&InFrame(TEXT("aiCover"))&&
            InFrame(TEXT("packLoop"))&&InFrame(TEXT("packTray"))&&InFrame(TEXT("packCooling")),TEXT("computer and battery endpoints"));
        Action(Explode);UpdateScene(2.);
        Check(Spread==1.&&InFrame(TEXT("rear_case")),TEXT("interactive thermal explosion"));
        Check(!ShowThermalPath(),TEXT("hide coolant flow across disconnected fittings"));
        bool Connected=true;
        for(double At:{72.,78.,84.,89.9})
        {
            Tour(At);
            Connected&=ShowThermalPath()&&Spread==0.&&InFrame(TEXT("octovalve"))&&InFrame(TEXT("packPump"))&&
                InFrame(TEXT("front_case"))&&InFrame(TEXT("rear_case"))&&InFrame(TEXT("aiCover"));
        }
        Check(Connected,TEXT("thermal chapter stays assembled"));
        Tour(114.);
        Check(View==FrontDrive&&!InFrame(TEXT("front_case"))&&!InFrame(TEXT("fl_cv")),TEXT("unobstructed motor view"));
        Tour(121.);
        Check(Spread<.001&&InFrame(TEXT("front_diff"))&&!InFrame(TEXT("front_inverter"))&&Yaw>90.,TEXT("reduction reassembled on cue"));
        Tour(149.);
        Check(View==Vision&&InFrame(TEXT("aiComputer"))&&InFrame(TEXT("cabinCam")),TEXT("vision focus"));
        Tour(177.);
        Check(View==Vehicle&&Spread<.001,TEXT("closing frame assembled"));
        Action(StopTour);
        Choose(Cut);
        Action(BrakeView);
        bool Exposed=true;
        for(const FString& Corner:{FString(TEXT("fl")),FString(TEXT("fr")),FString(TEXT("rl")),FString(TEXT("rr"))})
        {
            Exposed&=InFrame(*(Corner+TEXT("_rotor")))&&InFrame(*(Corner+TEXT("_caliper")))&&
                !InFrame(*(Corner+TEXT("_cover")))&&!InFrame(*(Corner+TEXT("_rim")))&&!InFrame(*(Corner+TEXT("_tire")));
        }
        Check(Exposed,TEXT("four exposed brake assemblies"));
        Action(BrakeView);
        Check(!ExposeBrakes()&&InFrame(TEXT("rl_cover"))&&InFrame(TEXT("rl_rim"))&&InFrame(TEXT("rl_tire")),TEXT("restore wheels"));
        Action(BrakeView);Action(ResetPose);
        Check(!ExposeBrakes()&&InFrame(TEXT("fl_tire")),TEXT("wheel reset"));
        Tour(141.);
        Check(MixedBraking()&&!InFrame(TEXT("rl_cover"))&&InFrame(TEXT("rl_caliper")),TEXT("friction brake cue unobstructed"));
        Tour(135.);
        Check(!MixedBraking()&&InFrame(TEXT("rl_tire"))&&Power<0.,TEXT("regen seek restores wheels"));
        Tour(129.);
        Check(View==Cut&&Power>0.&&Speed>0.,TEXT("documentary drive"));
        Time=134.;Direct();
        Check(View==Cut&&Power<0.&&Speed>0.,TEXT("documentary regen"));
        bHeld=true;
        Check(Waiting(),TEXT("camera hold"));
        bHeld=false;
        Check(!Waiting(),TEXT("resume"));
        const double BeforeZoom=Time;
        ZoomHold=.48; Zoom=1.14;
        AdvanceTour(.10);
        Check(!Waiting()&&FMath::IsNearlyEqual(Time,BeforeZoom+.10)&&FMath::IsNearlyEqual(Zoom,1.14),
            TEXT("zoom in preserves playback clock"));
        ZoomHold=.48; Zoom=1./1.14;
        AdvanceTour(.10);
        Check(!Waiting()&&FMath::IsNearlyEqual(Time,BeforeZoom+.20)&&FMath::IsNearlyEqual(Zoom,1./1.14),
            TEXT("zoom out preserves playback clock"));
        ZoomHold=0.;
        const double BeforeSettle=Zoom;
        AdvanceTour(.10);
        Check(Zoom>BeforeSettle&&Zoom<1.&&FMath::IsNearlyEqual(Time,BeforeZoom+.30),
            TEXT("zoom recenters during playback"));
        Action(PauseTour);
        const double PausedTime=Time;
        ZoomHold=.48; Zoom=1.5;
        AdvanceTour(.10);
        Check(Waiting()&&Time==PausedTime&&Zoom==1.5,TEXT("zoom respects manual pause"));
        Action(Previous);
        Check(Chapter==6&&bPaused&&Yaw>90.,TEXT("paused chapter change"));
        bHeld=true;Press=Scrub;SlideX=0;SlideWidth=179.94;Pointer.X=20.;
        SetProgress();
        Check(Chapter==1&&Yaw<0.&&Angle==0.&&bPaused,TEXT("paused scrub pose"));
        ReleasePointer();
        Check(!bHeld&&Press==-1&&Waiting(),TEXT("scrub release while paused"));
        bHeld=true;Press=Scrub;
        Action(StopTour);
        Check(!bHeld&&Press==-1&&!bSound&&!Waiting(),TEXT("exit mid scrub"));
        Check(View==Vehicle&&Selected==-1&&Speed==0.&&Spread==0.,TEXT("reset"));
        for(int32 Axle:{FrontDrive,BackDrive})
        {
            const FString Prefix=Axle==FrontDrive?TEXT("front_"):TEXT("rear_");
            Choose(Axle); Action(GearView);
            Press=Drive; UpdateScene(.5); Press=-1;
            const auto Turns=[&](const TCHAR* Suffix,double Expected)
            {
                const FString Key=Prefix+Suffix;
                const auto* P=Parts.FindByPredicate([&](const auto& Part){return Part.Key==Key;});
                return P&&P->Mesh->IsVisible()&&P->Mesh->GetComponentQuat().Equals(FQuat(FVector(0,-1,0),Angle*Expected),.0001)&&
                    FMath::IsNearlyEqual(ShaftRPM(P->Motion),Speed*Expected*60./(.35605*2.*UE_DOUBLE_PI),.001);
            };
            Check(ShowShafts()&&!InFrame(*(Prefix+TEXT("inverter")))&&!InFrame(*(Prefix+TEXT("stator")))&&
                !InFrame(Axle==FrontDrive?TEXT("rear_rotor"):TEXT("front_rotor")),TEXT("reduction isolated"));
            Check(Speed>0.&&Angle>0.&&Turns(TEXT("rotor"),9.)&&Turns(TEXT("counter"),-3.)&&Turns(TEXT("diff"),1.),
                TEXT("drive shaft speeds and mesh rotations"));
            const int32 Shaft=Parts.IndexOfByPredicate([&](const auto& Part){return Part.Key==Prefix+TEXT("counter");});
            if(Shaft!=INDEX_NONE)Action(300+Shaft);
            Action(Focus);
            Check(bFocus&&!ShowShafts()&&InFrame(*(Prefix+TEXT("counter")))&&!InFrame(*(Prefix+TEXT("rotor"))),TEXT("inspect intermediate shaft"));
            Action(Clear); Action(Explode); UpdateScene(2.);
            Check(ShowShafts()&&Spread==1.&&!InFrame(*(Prefix+TEXT("case"))),TEXT("exploded reduction"));
            Action(GearView);
            Check(!ShowGears()&&Spread==0.&&InFrame(*(Prefix+TEXT("inverter"))),TEXT("restore complete drive view"));
            Action(GearView); Action(ResetPose);
            Check(!ShowGears()&&Speed==0.&&Angle==0.,TEXT("exit gear view on reset"));
        }
        FFileHelper::SaveStringToFile(Passed?TEXT("PASS"):TEXT("FAIL"),*(CaptureDir/TEXT("Runtime.txt")));
        FPlatformMisc::RequestExitWithStatus(false,Passed?0:1);
        return;
    }
    if(Shot==0)Choose(Vehicle);
    if(Shot==1){Choose(Cut);Power=1;Speed=10;}
    if(Shot==2){Choose(Vehicle);Pitch=28.;Goal=Spread=1.;}
    if(Shot>=3&&Shot<=10)
    {
        const int32 Views[]={Chassis,Pack,BackDrive,FrontDrive,Vision,Charge,Cooling,Cabin};
        Choose(Views[Shot-3]);
        if(Shot==4||Shot==5||Shot==6)Goal=Spread=.76;
    }
    if(Shot>=2)Speed=Power=Angle=0.;
    if(Shot==11){Choose(Vehicle);Yaw=-129;}
    if(Shot>=12&&Shot<15){Tour(Shot==12?3.:Shot==13?99.:150.);bPaused=true;}
    if(Shot==15){Action(StopTour);Choose(BackDrive);Selected=Parts.IndexOfByPredicate([](const auto& P){return P.Key==TEXT("rear_rotor");});}
    if(Shot==16){Choose(Vehicle);Action(Finder);Query=TEXT("camera");FindParts();}
    if(Shot==17){Query=TEXT("cabin camera");FindParts();Action(InspectMatch);}
    if(Shot==18)
    {
        Choose(Vision);
        const int32 Side=Parts.IndexOfByPredicate([](const auto& P){return P.Key==TEXT("pillarCamL");});
        if(Side!=INDEX_NONE)Action(300+Side);
    }
    if(Shot==19){Tour(158.);bPaused=true;}
    if(Shot==20){Tour(86.);bPaused=true;}
    if(Shot==21){Action(StopTour);Choose(Charge);Action(FastDC);}
    if(Shot==22){Tour(63.);bPaused=true;}
    if(Shot==23){Tour(69.);bPaused=true;}
    if(Shot==24){Action(StopTour);Choose(Cut);Action(BrakeView);}
    if(Shot==25){Tour(141.);bPaused=true;}
    if(Shot==26){Action(StopTour);Choose(FrontDrive);Action(GearView);Speed=9.;Press=Drive;}
    if(Shot==27){Press=-1;Choose(BackDrive);Action(GearView);}
    if(Shot==28)
    {
        Choose(Vision);
        const int32 Rear=Parts.IndexOfByPredicate([](const auto& P){return P.Key==TEXT("rearCam");});
        if(Rear!=INDEX_NONE){Action(300+Rear);Action(Focus);Action(Focus);}
    }
    if(Shot==29){Choose(Chassis);Action(SteeringPath);}
    if(Shot==30)Action(FrontCorner);
    if(Shot==31)Action(RearCorner);
    if(Shot>=32&&Shot<=34)
    {
        Choose(Cut);Action(BrakeView);Speed=14.;
        if(Shot==33)Action(RegenLimit);
        if(Shot==34)Press=Brake;
    }
    if(Shot==35){Action(StopTour);Choose(Chassis);Action(BodyFrame);}
    if(Shot==36){Goal=Spread=1.;}
    if(Shot==37){Choose(Chassis);Action(BodyFrame);Action(Finder);Query=TEXT("wheelhouse");FindParts();}
    if(Shot==38){Action(DismissFinder);Tour(150.);Action(ChapterMenu);}
}
