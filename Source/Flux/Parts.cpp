#include "Flux.h"
#include "Camera/CameraActor.h"
#include "ProceduralMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace
{
    // Keep both authored poses. Detour only during separation, between
    // neighboring parts that would otherwise pass through one another.
    struct FSeparationArc
    {
        const TCHAR* Key;
        double X, Y, Z; // millimetres in the source model's axes
        double Start, End;
    };

    static const FSeparationArc SeparationArcs[] = {
        {TEXT("reservoir"), 0, 30, 0, 0, 1},
        {TEXT("radHoses"), 0, 0, 160, 0, 1},
        {TEXT("front_rail_r"), 0, 0, -20, 0.48, 0.83},
        {TEXT("front_rail_l"), 0, 3, 15, 0.23, 0.62},
        {TEXT("front_inverter_lid"), 0, -90, 0, 0.07, 0.90},
        {TEXT("shell_hinge_l"), 0, 38, 0, 0.145, 0.63},
        {TEXT("shell_hinge_r"), 0, 38, 0, 0.145, 0.63},
        {TEXT("octovalve"), 0, 100, 0, 0.13, 0.76},
        {TEXT("rear_inverter"), 65, 0, 35, 0.105, 0.63},
        {TEXT("steering_rack"), -15, 0, 0, 0.48, 0.82},
        {TEXT("compressor"), 60, 0, 0, 0, 1},
        {TEXT("rocker_r"), 0, 0, -40, 0, 1},
        {TEXT("packSeal"), 0, 0, 135, 0, 1},
        {TEXT("cabinCam"), 0, 70, 0, 0.03, 0.54},
        {TEXT("shell_dash_beam"), 0, 40, 0, 0.22, 0.87},
        {TEXT("fl_caliper"), -10, -140, -210, 0.10, 0.80},
        {TEXT("fr_caliper"), -10, -140, 210, 0.10, 0.80},
        {TEXT("rl_caliper"), 10, -150, -190, 0.10, 0.80},
        {TEXT("rr_caliper"), 10, -150, 190, 0.10, 0.80},
    };

    FVector SeparationOffset(const FString& Key, double Spread)
    {
        static const TMap<FString, const FSeparationArc*> ByKey = [] {
            TMap<FString, const FSeparationArc*> Map;
            for (const auto& Arc : SeparationArcs) Map.Add(Arc.Key, &Arc);
            return Map;
        }();
        const auto* Arc = ByKey.FindRef(Key);
        if (!Arc || Spread <= Arc->Start || Spread >= Arc->End)
            return FVector::ZeroVector;

        const double Q = (Spread - Arc->Start) / (Arc->End - Arc->Start);
        const double U = Q * Q * (3. - 2. * Q);
        return FVector(-Arc->X, -Arc->Z, Arc->Y) * (4. * U * (1. - U) / 10.);
    }
}

// Return the callout number. Both steering arms share the fourth step.
int32 AFluxController::ChassisPart(const FString& Key) const
{
    if(!ChassisDetail())return 0;
    static const TCHAR* const Keys[][4]={
        {TEXT("steerWheel"),TEXT("steering_column"),TEXT("steering_rack"),TEXT("fl_knuckle")},
        {TEXT("fl_upper"),TEXT("fl_damper"),TEXT("fl_lower"),TEXT("fl_knuckle")},
        {TEXT("rl_links"),TEXT("rl_spring"),TEXT("rl_damper"),TEXT("rl_knuckle")}
    };
    if(ChassisMode==SteeringPath&&Key==TEXT("fr_knuckle"))return 4;
    for(int32 I=0;I<4;++I)if(Key==Keys[ChassisMode-SteeringPath][I])return I+1;
    return 0;
}

bool AFluxController::Seeing(const FAssembly& P) const
{
    const FString& K=P.Key;
    const FString& G=P.Id;
    if (bFocus && Parts.IsValidIndex(Selected)) return K==Parts[Selected].Key;
    // Retain the located cover or lid when returning to an open subsystem.
    if (!bTour && Parts.IsValidIndex(Selected) && K==Parts[Selected].Key) return true;
    const bool Shell=K.StartsWith(TEXT("shell_")); const bool Open=K==TEXT("bayCover")||K==TEXT("packLid")||K.EndsWith(TEXT("_case"))||
        K.EndsWith(TEXT("_inverter_lid"))||K==TEXT("aiCover");
    switch(View)
    {
        case Vehicle: return !Shell||Spread>.18;
        case Cut:
            // Remove the opaque wheel layers together. Keep the rotating disc,
            // bearing and half shaft and the stationary caliper in place.
            if(ExposeBrakes()&&G==TEXT("wheels")&&
                (K.EndsWith(TEXT("_tire"))||K.EndsWith(TEXT("_rim"))||K.EndsWith(TEXT("_cover"))))return false;
            return G!=TEXT("charging")&&G!=TEXT("body")&&G!=TEXT("cabin")&&G!=TEXT("sensors")&&!Open&&!Shell;
        case Chassis:
            if(ChassisDetail())return ChassisPart(K)!=0;
            if(!bTour&&ChassisMode==BodyFrame)return G==TEXT("structure")&&!K.EndsWith(TEXT("_cradle"));
            if(Shell)return !bTour&&K!=TEXT("shell_floor")&&K!=TEXT("shell_rear_floor")&&
                !K.StartsWith(TEXT("shell_roof_"))&&!K.StartsWith(TEXT("shell_center_"))&&!K.StartsWith(TEXT("shell_hinge_"))&&
                !K.StartsWith(TEXT("shell_rear_quarter_"))&&K!=TEXT("shell_dash_beam")&&K!=TEXT("shell_cowl")&&K!=TEXT("shell_rear_closure");
            if(!bTour&&K==TEXT("steerWheel"))return true;
            return (bTour&&Chapter==1&&Time<23.8&&G==TEXT("pack")&&!Open)||G==TEXT("structure")||G==TEXT("suspension")||
            (G==TEXT("wheels")&&!K.EndsWith(TEXT("_tire"))&&!K.EndsWith(TEXT("_cover"))&&!K.EndsWith(TEXT("_rim")));
        case Pack: return G==TEXT("pack")&&!Open;
        case Charge: return G==TEXT("charging")||(G==TEXT("pack")&&!Open);
        case Cooling:
            // Expose the receiving hardware, including the ports machined into
            // the computer cover and the coolers built into both drive cases.
            return G==TEXT("thermal")||K==TEXT("compressorHV")||K==TEXT("packCooling")||K==TEXT("pcs")||
                K==TEXT("packTray")||K==TEXT("front_case")||K==TEXT("rear_case")||
                K==TEXT("front_inverter")||K==TEXT("rear_inverter")||
                K==TEXT("front_inverter_lid")||K==TEXT("rear_inverter_lid")||
                K==TEXT("aiComputer")||K==TEXT("aiCover");
        case BackDrive: case FrontDrive:
            if(ShowGears())
                return G==(View==BackDrive?TEXT("rear"):TEXT("front"))&&
                    (K.EndsWith(TEXT("_rotor"))||K.EndsWith(TEXT("_counter"))||K.EndsWith(TEXT("_diff")));
            // The front inverter sits between the camera and both gear planes.
            // Keep it on the interactive assembly and cut it away for the film.
            if(bTour&&K==TEXT("front_inverter"))return false;
            return G==(View==BackDrive?TEXT("rear"):TEXT("front"))&&(!Open||(!bTour&&Spread>.08))&&(!bTour||!K.EndsWith(TEXT("_cv")));
        case Vision: return (G==TEXT("sensors")&&K!=TEXT("windCamCover")&&!K.StartsWith(TEXT("repeater")))||
            K==TEXT("aiComputer")||(K==TEXT("aiCover")&&Spread>.03)||K==TEXT("computerCooling");
        case Cabin: return G==TEXT("cabin")||K==TEXT("cabinCam")||K==TEXT("steering_column");
    }
    return false;
}

const FAssembly* AFluxController::ChargeStage() const
{
    if(!ShowCharge()||Supply()==ESupply::Inlet)return nullptr;
    const TCHAR* Key=Supply()==ESupply::AC?TEXT("pcs"):TEXT("fastContactor");
    return Parts.FindByPredicate([Key](const auto& Part){return Part.Key==Key;});
}

void AFluxController::Choose(int32 Index)
{
    bBrakeView=false;
    bNoRegen=bFrictionOnly=false;
    bGearView=false;
    ChassisMode=AllChassis;
    if(Index==Charge)bFastCharge=false;
    bFinder=false;
    View=Index;
    Selected=-1; bFocus=false; bSpin=false;
    Spread=Goal=0.; Zoom=1.; Pan=FVector::ZeroVector;
    Yaw=-54; Pitch=16;
    if(View==Cut || View==Chassis || View==Cooling){Yaw=-56;Pitch=32;}
    if(View==Pack){Yaw=-64;Pitch=40;}
    if(View==Charge){Yaw=-124;Pitch=27;}
    if(View==BackDrive||View==FrontDrive){Yaw=View==BackDrive?-132:-49;Pitch=25;}
    if(View==Vision){Yaw=-65;Pitch=37;}
    if(View==Cabin){Yaw=-121;Pitch=22;}
    Distance=0;
}

namespace
{
    FVector AtLength(const TArray<FVector>& Points,double Alpha)
    {
        double Length=0.;
        for(int32 J=1;J<Points.Num();++J) Length+=FVector::Distance(Points[J-1],Points[J]);
        double D=Length*Alpha;
        for(int32 J=1;J<Points.Num();++J)
        {
            const double Seg=FVector::Distance(Points[J-1],Points[J]);
            if(D<=Seg&&Seg>0.)return FMath::Lerp(Points[J-1],Points[J],D/Seg);
            D-=Seg;
        }
        return Points.Last();
    }
}

void AFluxController::UpdateScene(double Dt)
{
    if(!bTour&&!bFinder)
    {
        Spread=FMath::FInterpConstantTo(Spread,Goal,Dt,.68);
        if(bSpin&&!bHeld)Yaw+=Dt*10.;
        const bool Gas=IsInputKeyDown(EKeys::W)||Press==Drive||(bProof&&Shot==1);
        const bool Slow=IsInputKeyDown(EKeys::S)||Press==Brake;
        const double Accel=Slow?-4.1:Gas?3.3:-.76;
        Speed=FMath::Clamp(Speed+Accel*Dt,0.,34.);
        Power=Speed<.001?0.:Gas&&!Slow?1.:Slow?-1.:-.35;
        bFrictionOnly=View==Cut&&bNoRegen&&Power<0.;
        if(bFrictionOnly)Power=0.;
        if(View==Charge){Speed=0;Power=0;}
        Angle+=AnimationRate*Speed/TireRadiusM*Dt;
        Phase=FMath::Fmod(Phase+Dt*(.38+.65*FMath::Abs(Power)),1.);
    }
    const double E=Spread*Spread*(3.-2.*Spread);
    double Lowest=10000.;
    const bool WithContext=bTour&&!bFocus&&View!=Vehicle;
    for(auto& P:Parts)
    {
        const bool Featured=Seeing(P);
        const bool Context=WithContext&&!Featured;
        if(P.bGlassContext!=Context)
        {
            P.bGlassContext=Context;
            const bool Outer=P.Id==TEXT("body")||P.Id==TEXT("wheels");
            UMaterialInterface* Pane=Outer?ContextBody.Get():ContextInner.Get();
            P.Mesh->SetMaterial(0,Context?Pane:P.OriginalFinish);
            P.Mesh->SetCastShadow(!Context&&P.bCastsShadow);
        }
        const bool Visible=Featured||Context;
        if(P.Mesh->IsVisible()!=Visible)P.Mesh->SetVisibility(Visible);
        if(!Visible)continue;
        const double Ratio=ShaftRatio(P.Motion);
        FVector Where=P.Origin+E*P.Delta;
        if(Context)Where=P.Origin;
        if(View==Vehicle && Spread>0. && Spread<1.)
        {
            Where+=SeparationOffset(P.Key, Spread);
            // Start the wheel packages ahead of the brake calipers. All
            // three layers share the same correction to the first 565 mm
            // of lateral travel. Q is monotone with zero offset at rest
            // and full separation, so reversing the slider retraces it.
            static const TSet<FString> WheelParts = {
                    TEXT("fl_rim"), TEXT("fl_tire"), TEXT("fl_cover"),
                    TEXT("fr_rim"), TEXT("fr_tire"), TEXT("fr_cover"),
                    TEXT("rl_rim"), TEXT("rl_tire"), TEXT("rl_cover"),
                    TEXT("rr_rim"), TEXT("rr_tire"), TEXT("rr_cover"),
            };
            if(WheelParts.Contains(P.Key))
            {
                const double R=1.-Spread;
                const double Q=Spread+2.*Spread*R*R*R;
                Where.Y+=(P.Key[1]=='l'?-56.5:56.5)*(Q*Q*(3.-2.*Q)-E);
            }
        }
        const FQuat Rotation(FVector(0,-1,0),Ratio*Angle);
        if(!Where.Equals(P.Mesh->GetComponentLocation(),.0001)||!Rotation.Equals(P.Mesh->GetComponentQuat(),.00001))
            P.Mesh->SetWorldLocationAndRotation(Where,Rotation);
        if(!Context)Lowest=FMath::Min(Lowest,Where.Z+P.Box.Min.Z);
    }
    CabinFill->SetVisibility(View==Vehicle||View==Cabin);
    CabinFill->SetRelativeLocation(FVector(26.,-15.,119.+E*75.));
    Floor->SetRelativeLocation(FVector(0,0,FMath::Min(-.08,Lowest-.1-8.*E)));
    CoveMaterial->SetScalarParameterValue(TEXT("ShowGrid"),bGrid?.52f:0.f);
    CoveMaterial->SetScalarParameterValue(TEXT("Contact"),(View==Vehicle||View==Cut)&&!bFocus?1.f-E:0.f);
    CoveMaterial->SetScalarParameterValue(TEXT("Inspection"),View==Vehicle?0.f:.68f);
    for(auto& R:Paths)
    {
        const bool Port=R.Key==TEXT("charge");
        const bool On=Port?ShowCharge():ShowDrivePath()&&Power!=0.;
        const bool Return=!Port&&Power<0.;
        if(On)R.Glow->SetVectorParameterValue(TEXT("Light"),
            (Port?Supply()!=ESupply::AC:Return)?FLinearColor(.04f,4.f,1.1f):FLinearColor(.03f,2.4f,4.f));
        for(int32 J=0;J<R.Dots.Num();++J)
        {
            auto* Dot=R.Dots[J];
            if(Dot->IsVisible()!=On)Dot->SetVisibility(On);
            if(!On)continue;
            const double T=FMath::Frac(Phase+(J/3)*.33333-(J%3)*.029);
            const double A=T<0.?T+1.:T;
            const double Scale=(Port?.056:.039)*(1.-(J%3)*.22);
            Dot->SetWorldScale3D(FVector(Scale));
            Dot->SetRelativeLocation(AtLength(R.Points,Return?1.-A:A));
        }
    }
}

void AFluxController::UpdateCamera(double Dt)
{
    int32 W=0,H=0;
    GetViewportSize(W,H);
    if(W<1||H<1)return;
    const double AR=double(W)/H;
    const FVector Out=FRotator(Pitch,Yaw,0.).Vector();
    const FRotator Facing=(-Out).Rotation();
    const FRotationMatrix Axes(Facing);
    const FVector Right=Axes.GetUnitAxis(EAxis::Y),Up=Axes.GetUnitAxis(EAxis::Z);
    const bool Rail=!bTour&&AR>1.25;
    const double Side=Rail?FMath::Min(.28,.36/AR):0.;
    // HUD dimensions are expressed in the larger of 1440 wide or 810 high.
    // Keep projected bounds out of the description panel during selection too.
    const bool Reserve=!bTour&&Parts.IsValidIndex(Selected);
    const double Card=Reserve?CardInset/FMath::Max(1440.,810.*AR):0.;
    const bool Detail=ShowShafts()||(ChassisDetail()&&Selected<0);
    const double Top=bTour?.16:View==Chassis&&Selected<0?(Detail?.27:.19):Detail?.225:.12;
    const double Bottom=bTour?(bFilm?.16:.26):Detail&&!Rail?.26:.20;
    TArray<FBox> Visible;
    FBox Whole(ForceInit),Envelope(ForceInit);
    // Establish the vehicle at the start of each narrated system, then
    // close in on its solid parts. Manual camera fitting stays unchanged.
    const bool Guided=bTour&&!bFocus&&View!=Vehicle;
    const double Establish=Guided?1.-FMath::SmoothStep(.9,4.7,Time-Chapter*18.):0.;
    for(const auto& P:Parts)if(P.Mesh->IsVisible())
    {
        const FBox Box=P.Box.ShiftBy(P.Mesh->GetComponentLocation());
        if(Establish>0.)Envelope+=Box;
        if(!P.bGlassContext){Visible.Add(Box);Whole+=Box;}
    }
    if(!Whole.IsValid)return;
    if(View==Vision&&!bFocus&&Spread<.01){Whole+=FVector(-246.,-96.,0.);Whole+=FVector(234.,96.,162.);Visible.Add(Whole);}
    const FVector Center=Establish>0.&&Envelope.IsValid?
        FMath::Lerp(Whole.GetCenter(),Envelope.GetCenter(),Establish):Whole.GetCenter();
    constexpr double Tan=.324919696;
    const double Horizontal=Tan*(1.-Side-Card)*.935;
    const double Vertical=Tan/AR*(1.-Top-Bottom)*.95;
    double Range=10.;
    for(const FBox& B:Visible)
    {
        for(int32 I=0;I<8;++I)
        {
            const FVector Delta=FVector(I&1?B.Max.X:B.Min.X,I&2?B.Max.Y:B.Min.Y,I&4?B.Max.Z:B.Min.Z)-Center;
            Range=FMath::Max(Range,(Delta|Out)+FMath::Max(FMath::Abs(Delta|Right)/Horizontal,FMath::Abs(Delta|Up)/Vertical));
        }
    }
    const double Fill=View==Vision?1.0:View==Vehicle&&!bFocus?(Spread>.1?.965:.91):View==Cut||View==Chassis?.94:.96;
    if(Establish>0.&&Envelope.IsValid)
    {
        double ContextRange=Range;
        for(const auto& P:Parts)
        {
            if(!P.bGlassContext)continue;
            const FBox Box=P.Box.ShiftBy(P.Mesh->GetComponentLocation());
            for(int32 I=0;I<8;++I)
            {
                const FVector Delta=FVector(I&1?Box.Max.X:Box.Min.X,I&2?Box.Max.Y:Box.Min.Y,I&4?Box.Max.Z:Box.Min.Z)-Center;
                ContextRange=FMath::Max(ContextRange,(Delta|Out)+FMath::Max(FMath::Abs(Delta|Right)/Horizontal,FMath::Abs(Delta|Up)/Vertical));
            }
        }
        Range=FMath::Lerp(Range,ContextRange,Establish);
    }
    const double Wanted=Range*Fill/Zoom;
    const double Factor=Distance<1.?1.:1.-FMath::Exp(-12.*Dt);
    Distance=FMath::Lerp(Distance,Wanted,Factor);
    Pivot=FMath::Lerp(Pivot,Center,Factor);
    const FVector Shift=Right*((Card-Side)*Tan*Distance)-Up*((Bottom-Top)*Tan/AR*Distance);
    Camera->SetActorLocationAndRotation(Pivot+Pan+Out*Distance+Shift,Facing);
}

void AFluxController::Pick()
{
    FVector Eye,Ray;
    if(!DeprojectMousePositionToWorld(Eye,Ray)) return;
    int32 Hit=-1;
    double Best=10000.;
    for(int32 I=0;I<Parts.Num();++I)
    {
        const auto& P=Parts[I];
        if(!P.Mesh->IsVisible())continue;
        const FTransform T=P.Mesh->GetComponentTransform();
        const FVector Start=T.InverseTransformPosition(Eye), Dir=T.InverseTransformVector(Ray);
        if(!FMath::LineBoxIntersection(P.Box.ExpandBy(.01),Start,Start+Dir*Best,Dir*Best))continue;
        const auto* S=P.Mesh->GetProcMeshSection(0);
        const auto& V=S->ProcVertexBuffer;
        const auto& Ids=S->ProcIndexBuffer;
        for(int32 J=0;J<Ids.Num();J+=3)
        {
            const FVector A=V[Ids[J]].Position,AB=V[Ids[J+1]].Position-A,AC=V[Ids[J+2]].Position-A;
            const FVector Cross=Dir^AC;
            const double Den=AB|Cross;
            if(FMath::Abs(Den)<1.e-9)continue;
            const FVector To=Start-A;
            const double U=(To|Cross)/Den;
            if(U<0||U>1)continue;
            const FVector Q=To^AB;
            const double Y=(Dir|Q)/Den;
            if(Y<0||U+Y>1)continue;
            const double Depth=(AC|Q)/Den;
            if(Depth>0&&Depth<Best){Best=Depth;Hit=I;}
        }
    }
    if(!bFocus||Hit>=0)Selected=Hit;
}
