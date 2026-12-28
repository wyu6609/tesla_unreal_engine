#include "Flux.h"
#include "FluxText.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "Engine/Canvas.h"
#include "CanvasItem.h"
#include "Engine/Font.h"
#include "Styling/CoreStyle.h"
#include "Fonts/FontMeasure.h"
#include "Framework/Application/SlateApplication.h"
#include "Rendering/SlateRenderer.h"

void AFluxHUD::DrawHUD()
{
    Super::DrawHUD();
    auto* C=Cast<AFluxController>(GetOwningPlayerController());
    if(!C||!Canvas)return;
    C->Controls.Reset();
    if(!Face)Face=LoadObject<UFont>(nullptr,TEXT("/Engine/EngineFonts/Roboto.Roboto"));
    const float S=FMath::Min(Canvas->SizeX/1440.f,Canvas->SizeY/810.f);
    if(S<.05f||!Face)return;
    const float W=Canvas->SizeX/S,H=Canvas->SizeY/S;
    const FLinearColor White(.94f,.94f,.95f),Sub(.50f,.52f,.55f),Mute(.31f,.33f,.36f);
    const FLinearColor Black(.006f,.006f,.007f,.98f),Tile(.019f,.020f,.023f),Hot(.046f,.049f,.056f);
    const FLinearColor Blue(.075f,.28f,.45f),Ice(.24f,.64f,.87f),Green(.12f,.82f,.44f); const FLinearColor Silver(.82f,.85f,.88f),DarkInk(.015f,.018f,.022f);
    auto Tr=[&](const FString& Text){return FluxText::Translate(Text,C->Language);};
    auto Font=[&](float Size,bool Bold){return FSlateFontInfo(Face.Get(),FMath::Max(8.f,Size*S),Bold?TEXT("Bold"):TEXT("Regular"));};
    auto Label=[&](float X,float Y,const FString& Text,float Size,FLinearColor Color,bool Bold=false,bool Center=false,float Max=0)
    {
        FluxText::Draw(Canvas,FVector2D(FMath::RoundToFloat(X*S),FMath::RoundToFloat(Y*S)),
            Tr(Text),Font(Size,Bold),Color,Center,Max*S);
    };
    auto Para=[&](float X,float Y,float Width,const FString& Text,float Size,FLinearColor Color,bool Center=false)
    {
        const FString Local=Tr(Text);
        TArray<FString> Words;
        bool CJK=false;
        for(TCHAR Ch:Local)if(Ch>=0x3400&&Ch<=0x9fff){CJK=true;break;}
        if(CJK){for(TCHAR Ch:Local)Words.Add(FString::Chr(Ch));}
        else Local.ParseIntoArrayWS(Words);
        FString Row;
        for(const auto& Word:Words)
        {
            FString NextRow=Row.IsEmpty()?Word:Row+(CJK?TEXT(""):TEXT(" "))+Word;
            if(!Row.IsEmpty()&&FluxText::Measure(NextRow,Font(Size,false))>Width*S)
            {
                Label(X,Y,Row,Size,Color,false,Center,Width);Y+=Size*1.73f;Row=Word;
            }
            else Row=NextRow;
        }
        Label(X,Y,Row,Size,Color,false,Center,Width);return Y+Size*1.73f;
    };
    auto Box=[&](float X,float Y,float DX,float DY,FLinearColor Color,float R=0.f)
    {
        R=FMath::Min(R,FMath::Min(DX,DY)*.5f);
        if(R<1){DrawRect(Color,X*S,Y*S,DX*S,DY*S);return;}
        DrawRect(Color,X*S,(Y+R)*S,DX*S,(DY-2*R)*S);
        for(int32 J=0;J<int32(R);++J)
        {
            const float In=R-FMath::Sqrt(R*R-FMath::Square(R-J-.5f));
            DrawRect(Color,(X+In)*S,(Y+J)*S,(DX-2*In)*S,S);
            DrawRect(Color,(X+In)*S,(Y+DY-1-J)*S,(DX-2*In)*S,S);
        }
    };
    auto Line=[&](float X,float Y,float X1,float Y1,FLinearColor Color,float T=1.5f)
    {DrawLine(X*S,Y*S,X1*S,Y1*S,Color,T*S);};
    auto Hit=[&](float X,float Y,float DX,float DY,int32 Index)
    {
        FBox2D R(FVector2D(X*S,Y*S),FVector2D((X+DX)*S,(Y+DY)*S));
        C->Controls.Add({R,Index});
        return !C->bProof&&R.IsInside(C->Pointer);
    };
    auto Button=[&](float X,float Y,float DX,const FString& Text,int32 Index,bool Active=false)
    {
        const bool Hover=Hit(X,Y,DX,42,Index);
        Box(X,Y,DX,42,Active?Silver:Hover?Hot:Tile,12);
        Label(X+DX*.5f,Y+11,Text,12,Active?DarkInk:White,true,true,DX-12);
    };
    auto Slider=[&](float X,float Y,float DX,double Alpha,int32 Index)
    {
        Hit(X-6,Y-16,DX+12,32,Index);
        C->SlideX=X*S;C->SlideWidth=DX*S;
        Box(X,Y-2,DX,4,Hot);
        Box(X,Y-2,DX*Alpha,4,Ice);
        Box(X+DX*Alpha-7,Y-7,14,14,White,7);
    };
    // Keep the film control off captured frames and out of modal input layers.
    auto MovieButton=[&](float X)
    {
        if(C->bFilm||C->bChapters||C->bFinder||C->bLanguageMenu)return;
        constexpr float Y=31.f, Width=170.f;
        const bool Busy=C->MovieCopy.IsValid();
        const bool Over=Hit(X,Y,Width,42,DownloadMovie);
        Box(X,Y,Width,42,Over&&!Busy?Hot:Tile,12);
        const FLinearColor Ink=Busy?Mute:Ice;
        const float A=X+22,B=Y+20;
        Line(A,B-8,A,B+3,Ink,2);
        Line(A-5,B-2,A,B+3,Ink,2);
        Line(A+5,B-2,A,B+3,Ink,2);
        Line(A-7,B+7,A+7,B+7,Ink,2);
        Label(X+Width*.5f+12,Y+11,Busy?TEXT("Saving MP4"):TEXT("Download MP4"),12,Busy?Sub:White,true,true,Width-45);
        if(Busy||C->MovieNoticeUntil<=FPlatformTime::Seconds())return;
        const bool OK=!C->SavedMovie.IsEmpty();
        const float Left=FMath::Clamp(X+Width-370.f,25.f,W-395.f);
        const bool Hover=Hit(Left,82,370,68,OK?RevealMovie:DownloadMovie);
        Box(Left,82,370,68,Hover?Tile:Black,12);
        Box(Left+14,99,3,34,OK?Green:Ice,1);
        Label(Left+29,90,OK?TEXT("Saved to Downloads"):TEXT("Could not save MP4"),13,White,true,false,203);
        Label(Left+29,116,OK?FPaths::GetCleanFilename(C->SavedMovie):TEXT("Check disk space and the included film"),10,Sub,false,false,210);
        Label(Left+301,106,OK?TEXT("Show in folder"):TEXT("Retry"),11,Ice,true,true,114);
    };
    auto LanguageMenu=[&]()
    {
        if(!C->bLanguageMenu)return;
        C->Controls.Reset();
        Box(0,0,W,H,FLinearColor(.001f,.003f,.006f,.74f));
        const float Width=460,Height=374,Left=(W-Width)*.5f,Top=(H-Height)*.5f;
        Box(Left,Top,Width,Height,Black,18);
        Label(Left+26,Top+18,TEXT("Choose language"),20,White,true,false,293);
        Label(Left+26,Top+48,TEXT("Voice & subtitles"),11,Sub);
        Button(Left+Width-124,Top+18,100,TEXT("Close"),ToggleLanguage);
        const TCHAR* Names[]={TEXT("English"),TEXT("Cantonese"),TEXT("Hindi"),TEXT("Bengali"),TEXT("Mandarin")};
        for(int32 I=0;I<FluxLanguageCount;++I)
        {
            const float Y=Top+81+55*I;
            const bool Hover=Hit(Left+19,Y,Width-38,48,ChooseLanguage+I);
            const bool Active=C->Language==I;
            Box(Left+19,Y,Width-38,48,Active?Blue:Hover||C->LanguageCursor==I?Hot:Tile,10);
            Label(Left+37,Y+9,FluxLanguages[I].Name,15,White,true,false,244);
            Label(Left+286,Y+14,Names[I],11,Active?White:Sub,false,false,116);
        }
    };
    if(!C->bReady){Label(W/2,H/2,C->Fault,15,White,true,true);return;}
    // Project the actual HV cable paths over the sheet metal. An arrow head
    // is readable even in a paused frame or a still from the documentary.
    using ESupply=AFluxController::ESupply;
    const auto* StagePart=C->ChargeStage();
    if(C->bProof)C->ChargeProof=0;
    const FLinearColor Amber(1.f,.43f,.08f);
    C->BrakePins=0;
    // Sample the exported hose rings in world space. Each run ends at a
    // coupling, so arrows never cross a housing or bridge an exploded gap.
    if(C->ShowThermalPath())
    {
        const float Margin=C->bTour||W/H<=1.25?12.f:H*.36f+10.f;
        const float Floor=H-(C->bTour?(C->bFilm?124.f:190.f):153.f);
        for(const auto& Run:C->ThermalPaths)
        {
            const bool Heat=Run.Key.StartsWith(TEXT("heat"));
            const bool Battery=Run.Key.StartsWith(TEXT("battery"));
            const auto& P=Run.Points;
            double Length=0.;
            for(int32 I=1;I<P.Num();++I)Length+=(P[I]-P[I-1]).Size();
            if(Length<.01)continue;
            // Keep the long RH tubes legible behind the tray. Short
            // tick marks on their projected centerlines join the arrows.
            if(!Heat && Length>180.)
            {
                for(int32 I=1;I<P.Num();++I)
                {
                    if((P[I]-P[I-1]).Size()<180.)continue;
                    FVector2D A,B;
                    if(!C->ProjectWorldLocationToScreen(P[I-1],A)||
                       !C->ProjectWorldLocationToScreen(P[I],B))continue;
                    A/=S; B/=S;
                    const double Span=(B-A).Size();
                    const FVector2D U=(B-A).GetSafeNormal();
                    for(double Along=0.;Along+6.<Span;Along+=11.)
                    {
                        const auto Start=A+U*Along,End=Start+U*6.;
                        if(Start.X<Margin||Start.X>W-12||Start.Y<92||Start.Y>Floor)continue;
                        Line(Start.X,Start.Y,End.X,End.Y,Black,2.7f);
                        Line(Start.X,Start.Y,End.X,End.Y,Ice,1.35f);
                    }
                }
            }
            const int32 Marks=Length>180.?3:1;
            for(int32 J=0;J<Marks;++J)
            {
                // A pulsing bar across plates denotes thermal exchange.
                // Its motion carries no assumption about the valve state.
                const double Cycle=FMath::Frac(C->Phase+double(J)/Marks);
                double D=Length*(Heat?.5-.42*FMath::Cos(2.*PI*Cycle):Cycle);
                for(int32 I=1;I<P.Num();++I)
                {
                    const FVector Segment=P[I]-P[I-1];
                    const double L=Segment.Size();
                    if(D>L||L<.0001){ D-=L; continue; }
                    const FVector Center=P[I-1]+Segment*(D/L);
                    FVector2D A,B;
                    if(!C->ProjectWorldLocationToScreen(Center,A)||
                       !C->ProjectWorldLocationToScreen(Center+Segment*(1./L),B))break;
                    const auto U=(B-A).GetSafeNormal();
                    const FVector2D N(-U.Y,U.X);
                    A/=S;
                    if(A.X<Margin||A.X>W-12||A.Y<92||A.Y>Floor)break;
                    for(double Sign:{-1.,1.})
                    {
                        const auto E=Heat?A+N*Sign*5.:A-U*6.+N*Sign*4.;
                        Line(A.X,A.Y,E.X,E.Y,Black,4.f);
                        Line(A.X,A.Y,E.X,E.Y,Heat?Amber:(Battery?Green:Ice),2.2f);
                    }
                    break;
                }
            }
        }
    }
    if(C->ShowCharge()||C->ShowDrivePath())
    {
        const bool Port=C->View==Charge,Recover=C->Power<0.;
        const bool Active=Port||C->Power!=0.;
        const bool Home=Port&&C->Supply()==ESupply::AC;
        const auto Ink=(Port?!Home:Recover)?Green:Ice;
        const float Edge=C->bTour||W/H<=1.25?12.f:H*.36f+10.f;
        const float Bottom=H-(C->bTour?(C->bFilm?124.f:190.f):153.f);
        for(const auto& Route:C->Paths)
        {
            if((Route.Key==TEXT("charge"))!=Port)continue;
            TArray<FVector2D> Points;
            double Total=0.;
            for(int32 J=0;J<Route.Points.Num();++J)
            {
                const int32 At=Recover?Route.Points.Num()-1-J:J;
                FVector2D P;
                if(!C->ProjectWorldLocationToScreen(Route.Points[At],P))break;
                P/=S;
                if(P.X<Edge||P.X>W-8||P.Y<92||P.Y>Bottom)break;
                if(Points.Num())Total+=(P-Points.Last()).Size();
                Points.Add(P);
            }
            if(Points.Num()!=Route.Points.Num()||Total<5.)continue;
            double Along=0.;
            for(int32 J=1;J<Points.Num();++J)
            {
                const auto A=Points[J-1],B=Points[J],U=(B-A).GetSafeNormal();
                const double Length=(B-A).Size();
                Line(A.X,A.Y,B.X,B.Y,Black,5.5f);
                Line(A.X,A.Y,B.X,B.Y,Active?Ink:Sub,2.6f);
                if(Active)for(int K=0;K<3;++K)
                {
                    const double T=FMath::Frac(C->Phase+K/3.)*Total-Along;
                    if(T<0||T>=Length)continue;
                    const auto Tip=A+U*T;
                    for(double Sign:{-1.,1.})
                    {
                        const auto Tail=Tip-U*8.+FVector2D(-U.Y,U.X)*Sign*5.;
                        Line(Tip.X,Tip.Y,Tail.X,Tail.Y,Black,5);
                        Line(Tip.X,Tip.Y,Tail.X,Tail.Y,White,2.6f);
                    }
                }
                Along+=Length;
            }
            // The solid route follows the shared cable. Beyond the bay we
            // illustrate conversion and energy transfer, not buried wiring.
            if(Port&&StagePart)
            {
                const auto* Cells=C->Parts.FindByPredicate([](const auto& P){return P.Key==TEXT("cells");});
                FVector2D StagePin,CellPin;
                auto Project=[&](const FAssembly* Part,FVector2D& P)
                {
                    if(!Part||!Part->Mesh->IsVisible()||!C->ProjectWorldLocationToScreen(Part->Mesh->GetComponentLocation(),P))return false;
                    P/=S;
                    return P.X>Edge+10&&P.X<W-16&&P.Y>107&&P.Y<Bottom-12;
                };
                if(Project(StagePart,StagePin)&&Project(Cells,CellPin))
                {
                    auto Transfer=[&](FVector2D From,FVector2D To,FLinearColor Tint)
                    {
                        const FVector2D U=(To-From).GetSafeNormal();
                        const double Span=(To-From).Size();
                        for(double Start=0;Start<Span;Start+=13.)
                        {
                            const auto A=From+U*Start,B=From+U*FMath::Min(Start+8.,Span);
                            Line(A.X,A.Y,B.X,B.Y,Black,5);
                            Line(A.X,A.Y,B.X,B.Y,Tint,2.8f);
                        }
                        if(Span<16.)return;
                        const auto Tip=From+U*(9.+(Span-9.)*C->Phase);
                        for(double Sign:{-1.,1.})
                        {
                            const auto Tail=Tip-U*9.+FVector2D(-U.Y,U.X)*Sign*5.;
                            Line(Tip.X,Tip.Y,Tail.X,Tail.Y,Black,5);
                            Line(Tip.X,Tip.Y,Tail.X,Tail.Y,White,2.6f);
                        }
                    };
                    Transfer(Points.Last(),StagePin,Ink);
                    Transfer(StagePin,CellPin,Green);
                    for(const auto& Pin:{StagePin,CellPin})
                    {
                        Box(Pin.X-9,Pin.Y-9,18,18,Black,9);
                        Box(Pin.X-7,Pin.Y-7,14,14,Green,7);
                        Box(Pin.X-3,Pin.Y-3,6,6,Black,3);
                    }
                    if(C->bProof)C->ChargeProof=Home?1:2;
                }
            }
            for(auto P:{Points[0],Points.Last()})
            {
                Box(P.X-5,P.Y-5,10,10,Black,5);
                Box(P.X-3,P.Y-3,6,6,Active?Ink:Sub,3);
            }
        }
        const bool Mixed=C->MixedBraking();
        if(!C->bTour&&!Port&&C->ExposeBrakes()&&(Mixed||C->bFrictionOnly))
        {
            // Ring each caliper once, independent of its number of material sections.
            TSet<FString> Seen;
            for(const auto& Part:C->Parts)
            {
                if(!Part.Key.EndsWith(TEXT("_caliper"))||Seen.Contains(Part.Key)||!Part.Mesh->IsVisible())continue;
                Seen.Add(Part.Key);
                FVector2D Pin;
                if(!C->ProjectWorldLocationToScreen(Part.Mesh->GetComponentLocation(),Pin))continue;
                Pin/=S;
                if(Pin.X<Edge+16||Pin.X>W-16||Pin.Y<163||Pin.Y>Bottom-16)continue;
                for(int32 J=0;J<20;++J)
                {
                    const double T=UE_DOUBLE_PI*J/10.,U=T+UE_DOUBLE_PI/10.;
                    Line(Pin.X+13.*FMath::Cos(T),Pin.Y+13.*FMath::Sin(T),
                        Pin.X+13.*FMath::Cos(U),Pin.Y+13.*FMath::Sin(U),Amber,3.f);
                }
                ++C->BrakePins;
            }
        }
        const FString Flow=Port?TEXT("Inlet to pack"):C->bFrictionOnly?TEXT("Friction brakes only"):!Active?TEXT("Hold W for power flow"):Mixed?TEXT("Regen + friction brakes"):
            Recover?TEXT("Motors to battery"):TEXT("Battery to motors");
        // Keep the interactive save button clear of the power and charge badges.
        const float StatusRight=W-(C->bTour&&!C->bFilm?220.f:44.f);
        if(Port&&StagePart&&C->bTour)
        {
            const float X=StatusRight-352;
            Box(X,34,352,48,Black,10);
            Box(X+15,52,12,12,Ink,6);
            Label(X+38,47,Home?TEXT("AC   /   Converted in the car"):TEXT("DC   /   Converted at the station"),13,White,true,false,300);
        }
        else if((Port&&C->bTour)||(!Port&&(!C->bTour||C->Chapter==7)))
        {
            const float X=C->bTour?StatusRight-231:Edge+24,Y=C->bTour?40:103;
            Box(X,Y,231,33,Black,8);Box(X+13,Y+12,9,9,C->bFrictionOnly?Amber:Active?Ink:Sub,4);
            Label(X+33,Y+7,Flow,11.6f,White,true,false,188);
        }
    }
    // Each cue identifies one real mesh. Anchor the callout to the moving
    // assembly so it follows the user's camera and the exploded coordinates.
    if((C->bTour&&C->Chapter>0&&C->Chapter!=8)||StagePart)
    {
        struct FPointerLabel { const TCHAR* Key; const TCHAR* Label; };
        const FPointerLabel Targets[]={
            {TEXT("packTray"),TEXT("Underfloor battery")},{TEXT("fl_upper"),TEXT("Front wishbone")},{TEXT("rl_links"),TEXT("Rear links")},
            {TEXT("cells"),TEXT("Cell sample")},{TEXT("moduleBus"),TEXT("Module busbars")},{TEXT("mainContactors"),TEXT("Contactors")},
            {TEXT("inlet"),TEXT("Charge port")},{TEXT("pcs"),TEXT("Onboard charger")},{TEXT("fastContactor"),TEXT("Fast-charge contactor")},
            {TEXT("packCooling"),TEXT("Heat spreaders")},{TEXT("packPump"),TEXT("Coolant pump")},{TEXT("octovalve"),TEXT("Octovalve")},
            {TEXT("rear_inverter"),TEXT("Traction inverter")},{TEXT("rear_windings"),TEXT("Stator windings")},{TEXT("rear_rotor"),TEXT("Rotor and shaft")},
            {TEXT("front_rotor"),TEXT("Induction rotor")},{TEXT("front_windings"),TEXT("Stator windings")},{TEXT("front_diff"),TEXT("9:1 reduction")},
            {TEXT("fl_cv"),TEXT("Half shaft")},{TEXT("rear_inverter"),TEXT("Return to DC")},{TEXT("rl_caliper"),TEXT("Friction brake")},
            {nullptr,nullptr},{nullptr,nullptr},{nullptr,nullptr},
            {TEXT("steerWheel"),TEXT("Steering input")},{TEXT("aiComputer"),TEXT("Car computer")},{nullptr,nullptr}
        };
        const auto Target=StagePart?Targets[C->Supply()==ESupply::AC?7:8]:Targets[3*(C->Chapter-1)+C->CueIndex()];
        if(Target.Key)
        {
            const auto* Part=C->Parts.FindByPredicate([&](const auto& P){return P.Key==Target.Key&&P.Mesh->IsVisible();});
            FVector2D P;
            if(Part&&C->ProjectWorldLocationToScreen(Part->Mesh->GetComponentLocation(),P))
            {
                P/=S;
                const float Bottom=H-(C->bFilm?128.f:194.f);
                const float Width=FMath::Min(286.f,FluxText::Measure(Tr(Target.Label),Font(12.f,true))/S+32.f);
                if(P.X>10&&P.X<W-10&&P.Y>105&&P.Y<Bottom)
                {
                    const bool Left=StagePart?P.X>W*.5:P.X<W*.5;
                    const float MinX=C->bTour||W/H<=1.25?24.f:H*.36f+30.f;
                    const float A=FMath::Clamp(float(P.X)+(Left?(-Width-62.f):62.f),MinX,W-Width-24.f);
                    const float B=FMath::Clamp(float(P.Y)-(P.Y<225?-92.f:109.f),C->bTour?118.f:190.f,Bottom-38.f);
                    const float End=Left?A+Width:A;
                    Line(P.X,P.Y,End,B+18,Black,4.f);
                    Line(P.X,P.Y,End,B+18,Ice,1.8f);
                    Box(P.X-7,P.Y-7,14,14,White,7);
                    Box(P.X-5,P.Y-5,10,10,StagePart?Green:Blue,5);
                    Box(A,B,Width,36,Black,8);
                    Label(A+Width*.5f,B+8,Target.Label,12,White,true,true,Width-14);
                }
            }
        }
    }
    // Project the signal diagram from the same moving part pivots as the model.
    // Lines describe information flow only. They are not a harness diagram.
    if(C->View==Vision&&!C->bFocus)
    {
        TMap<FString,FVector2D> Ports;
        const float Edge=C->bTour||W/H<=1.25?12.f:H*.36f+10.f;
        const float Base=H-(C->bTour?(C->bFilm?124.f:190.f):153.f);
        const bool Panel=!C->bTour&&C->Parts.IsValidIndex(C->Selected);
        const float RightEdge=Panel?W-C->CardInset:W-10;
        bool ClearOfPanel=true;
        for(const auto& P:C->Parts)
        {
            if(!P.Mesh->IsVisible()||Ports.Contains(P.Key))continue;
            FVector2D Pin;
            if(C->ProjectWorldLocationToScreen(P.Mesh->GetComponentLocation(),Pin))
                Ports.Add(P.Key,Pin/S);
        }
        // Silhouette guides give the floating camera pods a common vehicle reference.
        if(C->Spread<.01)
        {
            const TArray<FVector> Shoulder={{230,0,79},{218,82,82},{144,95,101},{79,94,106},{0,94,109},{-91,94,115},{-145,95,119},{-212,93,120},{-239,80,117},{-244,0,117}};
            const TArray<FVector> Roofline={{230,0,81},{184,74,88},{105,80,103},{37,73,138},{0,71,149},{-45,70,157},{-106,75,152},{-160,82,138},{-216,85,121},{-244,0,117}};
            for(float Side:{-1.f,1.f})
            {
                auto DrawPath=[&](const TArray<FVector>& Points)
                {
                    FVector2D LastPoint=FVector2D::ZeroVector;
                    bool Active=false;
                    for(const FVector& At:Points)
                    {
                        FVector2D P;
                        const bool Valid=C->ProjectWorldLocationToScreen(FVector(At.X,Side*At.Y,At.Z),P)&&P.X/S>Edge&&P.X/S<W-6&&P.Y/S>95&&P.Y/S<Base;
                        if(C->bProof&&Panel&&(!Valid||P.X/S>RightEdge))ClearOfPanel=false;
                        if(Valid&&Active)Line(LastPoint.X/S,LastPoint.Y/S,P.X/S,P.Y/S,FLinearColor(.24f,.43f,.65f,.40f),1.25f);
                        Active=Valid;
                        if(Valid)LastPoint=P;
                    }
                };
                DrawPath(Shoulder);DrawPath(Roofline);
                for(double Axle:{144.5,-144.5})
                {
                    TArray<FVector> Tire;
                    for(int J=0;J<=40;++J)
                    {
                        const double T=UE_DOUBLE_PI*J/20.;
                        Tire.Add({Axle+35.6*FMath::Cos(T),81.8,35.6+35.6*FMath::Sin(T)});
                    }
                    DrawPath(Tire);
                }
            }
        }
        // Project first, then lay out all labels before drawing. A route or leader
        // must never paint over a name or take the click meant for another camera.
        struct FSignalPin
        {
            FString Key, Name;
            FVector2D Point;
            int32 Index;
            float Width;
            FLinearColor Color;
            bool Active, Center;
            FBox2D Tag=FBox2D(ForceInit);
        };
        TArray<FSignalPin,TInlineAllocator<10>> Pins;
        const FString Chosen=C->Parts.IsValidIndex(C->Selected)?C->Parts[C->Selected].Key:FString();
        const bool Guided=C->bTour&&C->Chapter==8;
        const bool CabinBeat=Guided&&C->Time>=155.7;
        const bool RoadBeat=Guided&&!CabinBeat;
        const bool Trace=Chosen!=TEXT("aiComputer")&&Ports.Contains(Chosen)&&
            C->Parts.IsValidIndex(C->Selected)&&!C->Parts[C->Selected].OpticalAxis.IsNearlyZero();
        const float Bottom=!C->bTour&&W/H<=1.25?H-260:Base;
        const FBox2D Safe(FVector2D(Edge+6,102),FVector2D(RightEdge,Bottom-4));
        auto AddPin=[&](const TCHAR* Key,const TCHAR* Name,float Width)
        {
            const FVector2D* P=Ports.Find(Key);
            if(!P||!Safe.IsInside(*P))return;
            const int32 I=C->Parts.IndexOfByPredicate([&](const auto& Part){return Part.Key==Key;});
            if(I==INDEX_NONE)return;
            const bool Center=C->Parts[I].Key==TEXT("aiComputer");
            const bool Inside=C->Parts[I].Key==TEXT("cabinCam");
            const bool Active=Center||(Trace?Chosen==Key:CabinBeat?Inside:RoadBeat?!Inside:true);
            const auto Color=Inside?Green:Ice;
            Pins.Add(FSignalPin{Key,Name,*P,I,Width,Color,Active,Center});
        };
        AddPin(TEXT("aiComputer"),TEXT("Car computer"),124);
        AddPin(TEXT("cabinCam"),TEXT("Driver monitor"),134);
        AddPin(TEXT("windCamL"),TEXT("Left forward"),119);
        AddPin(TEXT("windCamR"),TEXT("Right forward"),124);
        AddPin(TEXT("pillarCamL"),TEXT("Left pillar"),98);
        AddPin(TEXT("pillarCamR"),TEXT("Right pillar"),100);
        AddPin(TEXT("fenderCamL"),TEXT("Left repeater"),124);
        AddPin(TEXT("fenderCamR"),TEXT("Right repeater"),132);
        AddPin(TEXT("noseCam"),TEXT("Front fascia"),111);
        AddPin(TEXT("rearCam"),TEXT("Liftgate"),92);
        const FVector2D* Hub=Ports.Find(TEXT("aiComputer"));
        const FVector2D* Signal=Trace?Ports.Find(Chosen):nullptr;
        // Keep the complete selected segment readable, including the moving dot.
        auto OverRoute=[&](const FBox2D& R)
        {
            if(!Hub||!Signal||!Safe.IsInside(*Hub)||!Safe.IsInside(*Signal))return false;
            const FVector Start(Signal->X,Signal->Y,0.), End(Hub->X,Hub->Y,0.);
            const FBox Bounds(FVector(R.Min.X,R.Min.Y,-1.),FVector(R.Max.X,R.Max.Y,1.));
            return FMath::LineBoxIntersection(Bounds,Start,End,End-Start);
        };
        TArray<FBox2D,TInlineAllocator<24>> Avoid;
        for(const auto& Pin:Pins)Avoid.Add(FBox2D(Pin.Point-FVector2D(14,14),Pin.Point+FVector2D(14,14)));
        for(auto& Pin:Pins)
        {
            // Prefer short vertical leaders, falling back to either side of a
            // crowded windshield cluster. Never cover an existing marker.
            const FVector2D Size(Pin.Width,30.);
            for(double Offset:{42.,84.,126.,168.,210.,252.,294.})
            {
                for(double X:{0.,-.60,.60,-1.15,1.15})
                {
                    for(double Sign:{-1.,1.})
                    {
                        const FVector2D Start(
                            FMath::Clamp(Pin.Point.X+Pin.Width*X-Size.X*.5,Safe.Min.X,Safe.Max.X-Size.X),
                            Pin.Point.Y+Sign*Offset-Size.Y*.5);
                        const FBox2D R(Start,Start+Size);
                        if(R.Min.Y<Safe.Min.Y||R.Max.Y>Safe.Max.Y)continue;
                        const FBox2D Margin=R.ExpandBy(4.);
                        if(OverRoute(Margin))continue;
                        if(Avoid.ContainsByPredicate([&](const auto& Prev){return Prev.Intersect(Margin);}))continue;
                        Pin.Tag=R;
                        Avoid.Add(Margin);
                        break;
                    }
                    if(Pin.Tag.bIsValid)break;
                }
                if(Pin.Tag.bIsValid)break;
            }
        }
        if(Hub&&Safe.IsInside(*Hub))
        {
            for(const auto& Pin:Pins)
            {
                if(Pin.Center||!Pin.Active)continue;
                const auto& P=Pin.Point;
                Line(P.X,P.Y,Hub->X,Hub->Y,Pin.Color,Trace||CabinBeat?2.6f:1.35f);
                const FVector2D Dot=FMath::Lerp(P,*Hub,C->Phase);
                Box(Dot.X-3,Dot.Y-3,6,6,White,3);
            }
        }
        for(const auto& Pin:Pins)if(Pin.Tag.bIsValid)
        {
            const FVector2D End=Pin.Tag.GetCenter();
            Line(Pin.Point.X,Pin.Point.Y,End.X,End.Y,Pin.Active?Pin.Color:Mute,1.15f);
        }
        for(const auto& Pin:Pins)
        {
            const auto P=Pin.Point;
            const auto Ink=Pin.Active?Pin.Color:Mute;
            const bool Accent=Chosen==Pin.Key||(CabinBeat&&Pin.Key==TEXT("cabinCam"));
            if(Accent)Box(P.X-10,P.Y-10,20,20,White,10);
            Box(P.X-6,P.Y-6,12,12,Ink,6);
            Box(P.X-3,P.Y-3,6,6,Black,3);
            if(!C->bTour)Hit(P.X-11,P.Y-11,22,22,300+Pin.Index);
            if(!Pin.Tag.bIsValid)continue;
            const FVector2D A=Pin.Tag.Min;
            const bool Driver=Pin.Key==TEXT("cabinCam");
            Box(A.X,A.Y,Pin.Width,30,Accent?Ink:Pin.Center?Blue:Black,7);
            if(Driver&&!Accent)Box(A.X+8,A.Y+10,4,10,Green,2);
            Label(A.X+Pin.Width*.5f,A.Y+5,Pin.Name,11,Accent?Black:Pin.Active?White:Sub,true,true,Pin.Width-18);
            if(!C->bTour)Hit(A.X,A.Y,Pin.Width,30,300+Pin.Index);
        }
        if(C->bProof)
        {
            C->MapClear=Panel&&ClearOfPanel;
            C->MapTags=0;
            C->MapSignals=0;
            C->MapDriver=false;
            for(const auto& Pin:Pins)
            {
                if(Pin.Tag.bIsValid)++C->MapTags;
                C->MapClear&=Pin.Tag.bIsValid&&Pin.Tag.Max.X<=RightEdge&&Pin.Point.X+11<=RightEdge&&!OverRoute(Pin.Tag);
                if(Pin.Active&&!Pin.Center&&Hub&&Safe.IsInside(*Hub))
                {
                    ++C->MapSignals;
                    if(Pin.Key==TEXT("cabinCam"))C->MapDriver=true;
                }
            }
        }
    }
    if(C->bTour)
    {
        const auto& Cue=C->Cues[FMath::Clamp(C->Chapter,0,9)*3+C->CueIndex()];
        Label(43,33,FString::Printf(TEXT("MODEL Y     /     %02d    /    10"),C->Chapter+1),10,Ice,true);
        Label(42,57,Cue.Title,22,White,true);

        if(C->bText)
        {
            const float Y=H-(C->bFilm?111:177);
            Box((W-996)/2,Y,996,80,FLinearColor(.003f,.005f,.009f,.86f),12);
            Para(W/2,Y+13,945,Cue.Line,16,White,true);
        }
        if(C->bFilm)return;
        Box(0,H-84,W,84,Black);
        Button(22,H-62,88,TEXT("Back"),Previous);
        Button(120,H-62,104,C->Waiting()?TEXT("Resume"):TEXT("Pause"),PauseTour,true);
        Button(234,H-62,88,TEXT("Next"),Next);
        Button(332,H-62,142,TEXT("Chapters    K"),ChapterMenu);
        Label(492,H-52,FString::Printf(TEXT("%d:%02d"),int(C->Time)/60,int(C->Time)%60),12,White,true);
        Slider(555,H-42,W-1007,C->Time/180.,Scrub);
        for(int32 I=1;I<C->ChapterCount();++I)
        {
            const float At=555+(W-1007)*C->Cues[I*3].Start/180.;
            Box(At-1,H-48,2,12,Sub);
        }
        Label(W-423,H-52,TEXT("3:00"),12,Sub);
        Button(W-383,H-62,142,FluxLanguages[C->Language].Name,ToggleLanguage);
        Button(W-231,H-62,84,C->bText?TEXT("CC on"):TEXT("CC off"),ToggleText);
        Button(W-137,H-62,114,TEXT("Exit tour"),StopTour);
        MovieButton(W-204);
        if(C->bChapters)
        {
            C->Controls.Reset();
            Box(0,0,W,H,FLinearColor(.001f,.003f,.006f,.74f));
            const float Width=630,Height=142+49*C->ChapterCount();
            const float Left=(W-Width)*.5f,Top=(H-Height)*.5f;
            Hit(Left,Top,Width,Height,100);
            Box(Left,Top,Width,Height,Black,18);
            Label(Left+29,Top+22,TEXT("Chapters"),20,White,true);
            Button(Left+Width-152,Top+18,130,TEXT("Close   Esc"),ChapterMenu);
            for(int32 I=0;I<C->ChapterCount();++I)
            {
                const auto& Section=C->Cues[3*I];
                const int32 Start=int32(Section.Start);
                const float Y=Top+80+49*I;
                const bool Current=I==C->Chapter;
                const bool Hovered=Hit(Left+18,Y,Width-36,45,JumpChapter+I);
                const bool Highlight=Hovered||C->ChapterCursor==I;
                Box(Left+18,Y,Width-36,45,Highlight?Hot:Tile,8);
                if(Current)Box(Left+18,Y+8,4,29,Ice,2);
                Label(Left+35,Y+12,FString::Printf(TEXT("%02d"),I+1),12,Current?Ice:Sub,true);
                Label(Left+83,Y+11,Section.Title,13,White,Current||Highlight,false,369);
                if(Current)Label(Left+462,Y+13,TEXT("Current"),11,Ice,true);
                Label(Left+Width-78,Y+12,FString::Printf(TEXT("%d:%02d"),Start/60,Start%60),12,Sub);
            }
            Label(Left+30,Top+Height-40,TEXT("Up / Down to choose     Enter to jump     Esc to return"),11,Sub);
        }
        LanguageMenu();
        return;
    }
    const float Rail=W/H>1.25?FMath::Min(W*.28f,H*.36f):0.f;
    const float X=Rail+34, Span=W-X-34;
    const TCHAR* Views[]={TEXT("Overview"),TEXT("Cutaway"),TEXT("Chassis & brakes"),TEXT("Battery pack"),TEXT("Charging"),
        TEXT("Thermal system"),TEXT("Rear motor"),TEXT("Front motor"),TEXT("Cameras & AI"),TEXT("Interior")};
    const TCHAR* Dials[]={TEXT("Juniper"),TEXT("Power flow"),TEXT("Chassis"),TEXT("Battery"),TEXT("Charge port"),TEXT("Heat transfer"),
        TEXT("Permanent magnet"),TEXT("Induction"),TEXT("Camera signals"),TEXT("Cabin")};
    const TCHAR* Data[]={TEXT("Dual motor  /  Five seats"),TEXT("Two independent drive units"),TEXT("Double wishbone  /  Multi-link"),TEXT("Liquid-cooled  /  Lithium-ion"),TEXT("Left rear inlet  /  AC and DC"),TEXT("Coolant circuits  /  Heat pump"),TEXT("Rear axle  /  Fixed reduction"),TEXT("Front axle  /  Fixed reduction"),TEXT("Illustrative paths  /  Driver supervision"),TEXT("Five seats  /  Left-hand drive")};
    if(Rail>0)
    {
        Box(0,0,Rail,H,Black);
        Label(26,23,TEXT("Model Y"),25,White,true);
        Label(27,65,TEXT("2026  /  Premium AWD"),12,Sub);
        Box(27,94,8,8,Ice,4);
        Label(43,89,TEXT("Interactive engineering model"),10.5f,Sub);
        Line(26,118,Rail-26,118,Tile,1);
        Label(27,125,TEXT("SYSTEMS"),10,Mute,true);
        for(int32 J=0;J<ViewCount;++J)
        {
            const float Y=153+J*49;
            const bool Active=C->View==J;
            const bool Hover=Hit(12,Y,Rail-24,44,J);
            if(Active||Hover)Box(12,Y,Rail-24,44,Active?Hot:Tile,12);
            if(Active)Box(12,Y+10,3,24,Ice,2);
            if(!Active&&J<ViewCount-1)Line(61,Y+46,Rail-27,Y+46,Tile,1);
            const auto Color=Active?White:Sub;
            const float A=35,B=Y+22;
            // Line icons, in the same order as the vehicle systems.
            if(J==0||J==1)
            {
                for(int I=-1;I<=1;I+=2)
                {
                    Line(A-11,B+I*2,A,B+I*7,Color); Line(A,B+I*7,A+11,B+I*2,Color);
                }
                if(J==1){Line(A-11,B+6,A,B+11,Color);Line(A,B+11,A+11,B+6,Color);}
            }
            if(J==2){Line(A,B-8,A,B+8,Color);for(int I:{-1,1}){Line(A-8,B+I*6,A+8,B+I*6,Color);for(int K:{-1,1})Line(A+K*8,B+I*6-3,A+K*8,B+I*6+3,Color,3);}}
            if(J==3){Box(A-10,B-6,19,12,Color,2);Box(A-8,B-4,15,8,Tile);Box(A-6,B-2,9,4,Color);Box(A+10,B-2,2,4,Color);}
            if(J==4){Line(A+3,B-10,A-6,B+1,Color,2);Line(A-6,B+1,A+5,B-1,Color,2);Line(A+5,B-1,A-3,B+10,Color,2);}
            if(J==5){for(int I=0;I<3;I++){float A1=I*1.047f;Line(A-9*FMath::Cos(A1),B-9*FMath::Sin(A1),A+9*FMath::Cos(A1),B+9*FMath::Sin(A1),Color,2);}}
            if(J==6||J==7||J==8)
            {
                Box(A-9,B-9,18,18,Color,J==8?4:9);Box(A-7,B-7,14,14,Tile,7);Box(A-4,B-4,8,8,Color,4);
                if(J!=8)Line(A+(J==6?8:-8),B,A+(J==6?13:-13),B,Color,3);
            }
            if(J==9){Line(A-7,B-9,A-5,B+4,Color,3);Line(A-5,B+4,A+7,B+4,Color,3);Line(A-6,B+9,A+8,B+9,Color);}
            Label(61,Y+11,Views[J],12,Active||Hover?White:Sub,Active,false,Rail-97);
            Line(Rail-37,B-4,Rail-33,B,Active?White:Mute);Line(Rail-33,B,Rail-37,B+4,Active?White:Mute);
        }
        Line(26,H-127,Rail-26,H-127,Tile,1);
        Button(21,H-112,Rail-42,TEXT("Play walkthrough"),Play,true);
        Button(21,H-58,Rail-42,FluxLanguages[C->Language].Name,ToggleLanguage);
    }
    else
    {
        for(int32 J=0;J<ViewCount;++J) Button(20+(J%5)*(W-40)/5,H-251+(J/5)*46,(W-40)/5-6,Views[J],J,C->View==J);
        Button(W-566,30,168,TEXT("Play walkthrough"),Play,true);
        Button(W-900,30,148,FluxLanguages[C->Language].Name,ToggleLanguage);
    }
    Label(X,28,C->View==Chassis&&C->ChassisMode==BodyFrame?TEXT("Body structure"):Dials[C->View],21,White,true);
    Label(X,67,C->View==Chassis&&C->ChassisMode==BodyFrame?TEXT("Body-in-white / structural load paths"):Data[C->View],11,Sub);
    Button(W-(Rail>0?536:730),31,152,TEXT("Find part    /"),Finder);
    Button(W-372,31,104,TEXT("Orbit"),Spin,C->bSpin);
    Button(W-257,31,94,TEXT("Grid"),Grid,C->bGrid);
    Button(W-152,31,118,TEXT("Reset"),ResetPose);
    if(C->Parts.IsValidIndex(C->Selected))
    {
        const auto& P=C->Parts[C->Selected];
        FVector2D Pin;
        const float A=W-371,B=111;
        if(!C->bFocus&&(C->View!=Vision||(P.OpticalAxis.IsNearlyZero()&&P.Key!=TEXT("aiComputer")))&&C->ProjectWorldLocationToScreen(P.Mesh->GetComponentLocation(),Pin))
        {
            Pin/=S;Line(Pin.X,Pin.Y,A,B+52,Ice);
            Box(Pin.X-6,Pin.Y-6,12,12,White,6);
            Box(Pin.X-4,Pin.Y-4,8,8,Blue,4);
        }
        Hit(A,B,337,264,100);
        Box(A,B,337,264,Black,13);
        Label(A+20,B+18,FluxText::Part(P.Key,P.Name,C->Language),15,White,true,false,300);
        Para(A+20,B+58,297,FluxText::Part(P.Key,P.Detail,C->Language,true),11.7f,Sub);
        Button(A+20,B+204,183,C->bFocus?TEXT("Show system"):TEXT("Inspect part"),Focus,true);
        Button(A+212,B+204,105,TEXT("Close"),Clear);
    }
    if((C->View==BackDrive||C->View==FrontDrive)&&C->Selected<0)
        Button(X,103,169,C->ShowGears()?TEXT("D   Full motor"):TEXT("D   See gears"),GearView,C->ShowGears());
    C->ChassisTags=0;
    if(C->View==Chassis&&C->Selected<0)
    {
        const TCHAR* Modes[]={TEXT("0  Chassis"),TEXT("1  Steering"),TEXT("2  Front left"),TEXT("3  Rear left"),TEXT("4  Body frame")};
        const float ModeW=FMath::Min(136.f,(Span-32.f)/5.f);
        for(int32 J=0;J<5;++J)
        {
            const int32 ActionIndex=J==4?BodyFrame:AllChassis+J;
            Button(X+J*(ModeW+8.f),98,ModeW,Modes[J],ActionIndex,C->ChassisMode==ActionIndex);
        }
        if(C->ChassisDetail())
        {
            const TCHAR* const Names[][4]={
                {TEXT("Wheel"),TEXT("Column"),TEXT("Rack & tie rods"),TEXT("Uprights")},
                {TEXT("Upper wishbone"),TEXT("Coilover"),TEXT("Lower links"),TEXT("Upright")},
                {TEXT("Multi-link set"),TEXT("Coil spring"),TEXT("Damper"),TEXT("Upright")}
            };
            const FLinearColor Colors[]={Ice,FLinearColor(1.f,.58f,.16f),Green,FLinearColor(.76f,.48f,1.f)};
            const TCHAR* Note=C->ChassisMode==SteeringPath?TEXT("The rack moves both tie rods."):
                C->ChassisMode==FrontCorner?TEXT("The spring wraps around the damper."):TEXT("The spring sits on a lower link.");
            Label(X+5*(ModeW+8.f)+6,109,Note,11,Sub,true,false,Span-5*(ModeW+8.f)-12);
            TSet<FString> Seen;
            int32 Shown=0;
            for(int32 I=0;I<C->Parts.Num();++I)
            {
                const auto& Part=C->Parts[I];
                if(!Part.Mesh->IsVisible()||Seen.Contains(Part.Key))continue;
                const int32 Id=C->ChassisPart(Part.Key);
                if(!Id)continue;
                Seen.Add(Part.Key);
                const int32 J=Id-1;
                const float A=X+J*162;
                auto Badge=[&](float U,float V)
                {
                    Box(U-14,V-14,28,28,Black,14);
                    Box(U-11,V-11,22,22,Colors[J],11);
                    Label(U,V-9,FString::FromInt(Id),11,Black,true,true);
                };
                if(!(Shown&(1<<J)))
                {
                    const bool Hover=Hit(A,149,154,38,300+I);
                    Box(A,149,154,38,Hover?Hot:Black,9);
                    Badge(A+19,168);
                    Label(A+38,158,Names[C->ChassisMode-SteeringPath][J],11,White,true,false,109);
                    Shown|=1<<J;
                }
                FVector2D P;
                if(!C->ProjectWorldLocationToScreen(Part.Mesh->GetComponentLocation(),P))continue;
                P/=S;
                if(P.X<X-12||P.X>W-17||P.Y<203||P.Y>H-(Rail>0?156:268))continue;
                Badge(P.X,P.Y);
                Hit(P.X-14,P.Y-14,28,28,300+I);
                ++C->ChassisTags;
            }
        }
    }
    C->ShaftLabels=0;
    if(C->ShowShafts())
    {
        const bool Coupled=C->Spread<.001;
        Label(X,152,Coupled?TEXT("9:1   /   6% motion"):TEXT("Separated parts"),11,Sub,true);
        const float CardW=FMath::Min(192.f,(Span-196.f)/3.f);
        const float Start=X+(Span-3*CardW-16.f)*.5f+90.f;
        const TCHAR* Names[]={TEXT("Rotor"),TEXT("Intermediate"),TEXT("Differential")};
        const TCHAR* Suffix[]={TEXT("_rotor"),TEXT("_counter"),TEXT("_diff")};
        const FLinearColor Colors[]={Ice,FLinearColor(1.f,.55f,.13f),Green};
        for(int32 J=0;J<3;++J)
        {
            const FString Key=FString(C->View==FrontDrive?TEXT("front"):TEXT("rear"))+Suffix[J];
            const int32 Index=C->Parts.IndexOfByPredicate([&](const auto& P){return P.Key==Key;});
            if(Index==INDEX_NONE)continue;
            const auto& P=C->Parts[Index];
            const float A=Start+J*(CardW+8.f);
            const bool Hover=Hit(A,97,CardW,65,300+Index);
            const FLinearColor Ink=Colors[J];
            Box(A,97,CardW,65,Hover?Hot:Black,12);
            auto Badge=[&](float U,float V)
            {
                Box(U-14,V-14,28,28,Black,14);
                Box(U-11,V-11,22,22,Ink,11);
                Label(U,V-9,FString::FromInt(J+1),11,Black,true,true);
            };
            Badge(A+24,129);
            Label(A+46,106,Names[J],11,Sub,true);
            const double RPM=C->ShaftRPM(P.Motion);
            const FString Value=!Coupled?TEXT("Unmeshed"):C->Speed<.001?
                (J==2?FString(TEXT("1 turn")):FString::Printf(TEXT("%.0f"),C->ShaftRatio(P.Motion))+TEXT(" ")+Tr(TEXT("turns"))):
                FString::Printf(TEXT("%d rpm"),FMath::RoundToInt32(RPM));
            Label(A+46,128,Value,14,White,true,false,CardW-52);
            FVector2D Pin;
            if(C->ProjectWorldLocationToScreen(P.Mesh->GetComponentLocation(),Pin))
            {
                Pin/=S;
                if(Pin.X>X+14&&Pin.X<W-48&&Pin.Y>196&&Pin.Y<H-(Rail>0?158:274))
                {
                    Badge(Pin.X,Pin.Y);
                    Hit(Pin.X-14,Pin.Y-14,28,28,300+Index);
                    ++C->ShaftLabels;
                }
            }
        }
        Label(Start+1.5f*CardW+8,169,!Coupled?TEXT("Press A to mesh the gears"):
            TEXT("Illustrative stages    /    Minus means opposite rotation    /    Hold W to drive"),10.5f,Sub,false,true);
    }
    if(C->View==Cut&&C->Selected<0)
    {
        Button(X+243,99,178,C->ExposeBrakes()?TEXT("B   Show wheels"):TEXT("B   Reveal brakes"),BrakeView,C->ExposeBrakes());
        Button(X+430,99,196,C->bNoRegen?TEXT("L   Restore regen"):TEXT("L   Simulate no regen"),RegenLimit,C->bNoRegen);
        const TCHAR* Note=!C->ShowDrivePath()?TEXT("Assemble to trace energy"):
            C->bFrictionOnly?TEXT("Brake heat only. No energy returns to the pack."):
            C->bNoRegen?TEXT("Pack accepts no charge in this example."):
            C->MixedBraking()?TEXT("Recovery plus heat at the brakes"):
            C->Power<0.?TEXT("Recovering energy on lift"):TEXT("Release W to compare braking");
        Label(X+643,109,Note,11,C->bFrictionOnly||C->MixedBraking()?Amber:Sub,true,false,Span-646);
    }
    if(C->View==Charge&&C->Selected<0)
    {
        Button(X,103,148,TEXT("1   Home AC"),HomeAC,!C->bFastCharge);
        Button(X+156,103,148,TEXT("2   Fast DC"),FastDC,C->bFastCharge);
        const TCHAR* Explanation=!StagePart?TEXT("Assemble to trace charging"):
            C->bFastCharge?TEXT("Station supplies DC through a switch"):TEXT("Onboard charger converts AC to DC");
        Box(X,152,304,33,Black,8);
        Box(X+12,164,9,9,!StagePart?Mute:C->bFastCharge?Green:Ice,4);
        Label(X+30,159,Explanation,11.2f,White,true,false,262);
    }
    const float Lower=H-138;
    Box(X,Lower,Span,75,Black,17);
    Button(X+16,Lower+16,126,TEXT("Assemble"),Join,C->Goal<.001);
    Slider(X+179,Lower+37,Span-430,C->Spread,Slide);
    Label(X+Span-220,Lower+27,FString::Printf(TEXT("%d%%"),FMath::RoundToInt32(100.*C->Spread)),12,White,true);
    Button(X+Span-149,Lower+16,133,TEXT("Explode"),Explode,C->Goal>.999);
    Label(X,H-41,TEXT("Drag to orbit     /     Right drag to pan     /     Scroll to zoom     /     Click a part"),10.5f,Sub);
    if(C->View==Cut||C->View==Vehicle||C->View==FrontDrive||C->View==BackDrive)
    {
        Label(W-430,H-41,FString::Printf(TEXT("%s    %3.0f km/h    /    %.0f rpm"),*Tr(C->bFrictionOnly?TEXT("Friction"):C->MixedBraking()?TEXT("Blended"):C->Power<0?TEXT("Regen"):TEXT("Demo")),3.6*C->Speed,C->ShaftRPM(TEXT("rotor"))),10.5f,C->bFrictionOnly?Amber:C->Power<0?Green:Sub,true,false,215);
        Label(W-206,H-41,TEXT("W  Drive      S  Brake"),10.5f,Sub,true);
    }
    else Label(W-220,H-41,TEXT("Illustrative geometry"),10.5f,Sub);
    MovieButton(W-(Rail>0?718.f:1082.f));
    if(C->bFinder)
    {
        C->Controls.Reset();
        Box(0,0,W,H,FLinearColor(.001f,.003f,.006f,.67f));
        const float L=(W-626)*.5f,U=(H-602)*.5f;
        Hit(L,U,626,602,100);
        Box(L,U,626,602,Black,20);
        Label(L+29,U+23,TEXT("Find a part"),20,White,true);
        Button(L+507,U+19,91,TEXT("Close"),DismissFinder);
        Box(L+28,U+81,570,54,Hot,11);
        Label(L+46,U+97,C->Query.IsEmpty()?TEXT("Try  front rotor, coolant pump or camera"):C->Query,14,C->Query.IsEmpty()?Sub:White,false,false,433);
        if(!C->Query.IsEmpty())Button(L+507,U+87,84,TEXT("Clear"),EraseQuery);
        const int32 Count=C->Matches.Num(),Start=C->Cursor/C->Rows*C->Rows;
        const FString CountLine=Count?FString::Printf(TEXT("%d-%d / %d"),Start+1,FMath::Min(Start+C->Rows,Count),Count):TEXT("No matches");
        Label(L+30,U+155,CountLine,11,Sub,true);
        Label(L+216,U+155,TEXT("Up / down to select      Enter to inspect      Esc to close"),11,Sub,false,false,377);
        for(int J=Start;J<FMath::Min(Start+C->Rows,Count);++J)
        {
            const float Y=U+190+J% C->Rows*54;
            const auto& Match=C->Parts[C->Matches[J]];
            const bool Active=C->Cursor==J, Hover=Hit(L+24,Y,578,50,InspectMatch+J);
            if(Active||Hover)Box(L+24,Y,578,50,Active?Blue:Hot,9);
            Label(L+41,Y+14,FluxText::Part(Match.Key,Match.Name,C->Language),13.5f,White,Active,false,355);
            Label(L+414,Y+16,Views[C->SystemFor(Match)],11,Active?White:Sub,false,false,171);
        }
        if(!Count)
        {
            Label(W/2,U+298,TEXT("Try a different name or function"),16,White,true,true);
            Label(W/2,U+338,TEXT("Search all systems with a word like  charge  or  gear."),12,Sub,false,true);
        }
        Line(L+30,U+520,L+596,U+520,Hot);
        if(Start>0)Button(L+28,U+538,124,TEXT("Previous"),PageUp);
        if(Start+C->Rows<Count)Button(L+475,U+538,124,TEXT("Next"),PageDown);
        if(Count)Label(W/2,U+548,Tr(TEXT("Page"))+FString::Printf(TEXT(" %d / %d"),Start/C->Rows+1,(Count+C->Rows-1)/C->Rows),12,Sub,false,true);
    }
    LanguageMenu();
}
