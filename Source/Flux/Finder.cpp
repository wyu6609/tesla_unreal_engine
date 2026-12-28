#include "Flux.h"
#include "FluxText.h"
#include "InputKeyEventArgs.h"

int32 AFluxController::SystemFor(const FAssembly& P) const
{
    if(P.Id==TEXT("sensors")||P.Key==TEXT("aiComputer")||P.Key==TEXT("aiCover"))return Vision;
    if(P.Id==TEXT("cabin"))return Cabin;
    if(P.Id==TEXT("pack"))return Pack;
    if(P.Id==TEXT("charging"))return Charge;
    if(P.Id==TEXT("structure")||P.Id==TEXT("suspension"))return Chassis;
    if(P.Id==TEXT("thermal"))return Cooling;
    if(P.Id==TEXT("rear"))return BackDrive;
    if(P.Id==TEXT("front"))return FrontDrive;
    if(P.Id==TEXT("hv")||P.Id==TEXT("wheels"))return Cut;
    return Vehicle;
}

void AFluxController::FindParts()
{
    Matches.Reset();Cursor=0;
    TSet<FString> Used;
    TArray<FString> Terms;
    Query.ParseIntoArrayWS(Terms);
    TArray<int32> Scores;
    Scores.Init(0,Parts.Num());
    for(int32 I=0;I<Parts.Num();++I)
    {
        const FAssembly& P=Parts[I];
        if(Used.Contains(P.Key))continue;
        Used.Add(P.Key);
        const FString Name=FluxText::Part(P.Key,P.Name,Language);
        const FString Index=P.Name+TEXT(" ")+P.Id+TEXT(" ")+P.Key+TEXT(" ")+P.Detail+TEXT(" ")+Name+TEXT(" ")+FluxText::Part(P.Key,P.Detail,Language,true);
        bool Match=true;
        for(const FString& Word:Terms)
        {
            if(!Index.Contains(Word)){Match=false;break;}
            if(P.Name.Contains(Word)||Name.Contains(Word))Scores[I]+=3;
            if(P.Name.StartsWith(Word)||Name.StartsWith(Word))++Scores[I];
        }
        if(!Match)continue;
        if(P.Name.Equals(Query,ESearchCase::IgnoreCase))Scores[I]+=100;
        Matches.Add(I);
    }
    Matches.Sort([this,&Scores](int32 A,int32 B){
        if(Scores[A]!=Scores[B])return Scores[A]>Scores[B];
        return Parts[A].Name.Compare(Parts[B].Name,ESearchCase::IgnoreCase)<0;
    });
}

void AFluxController::SearchAction(int32 Index)
{
    if(Index==Finder&&!bTour)
    {
        ReleasePointer();
        Controls.Reset();
        bFinder=true;
        Query.Reset();
        FindParts();
    }
    if(Index==DismissFinder)
    {
        bFinder=false;
        Controls.Reset();
    }
    if(Index==EraseQuery){Query.Reset();FindParts();}
    if(Index==PageUp||Index==PageDown)
    {
        const int32 Page=FMath::Clamp(Cursor/Rows+(Index==PageUp?-1:1),0,FMath::Max(0,Matches.Num()-1)/Rows);
        Cursor=Page*Rows;
    }
    if(Index<InspectMatch||!Matches.IsValidIndex(Index-InspectMatch))return;
    const int32 Match=Matches[Index-InspectMatch];
    Choose(SystemFor(Parts[Match])); if(Parts[Match].Key.StartsWith(TEXT("shell_")))ChassisMode=BodyFrame;
    Selected=Match;
    Inspect(true);
    Speed=Power=Angle=0.;
    Controls.Reset();
}

void AFluxController::Inspect(bool Enable)
{
    // Lens inspection changes the view direction to face the glass. Return
    // to the user's map angle instead of looking down the selected lens axis.
    if(View==Vision&&Enable&&!bFocus){MapYaw=Yaw;MapPitch=Pitch;}
    if(View==Vision&&!Enable&&bFocus){Yaw=MapYaw;Pitch=MapPitch;}
    bFocus=Enable&&Parts.IsValidIndex(Selected);
    Zoom=1.;Pan=FVector::ZeroVector;Distance=0.;
    if(!bFocus)return;
    const FVector& Direction=Parts[Selected].OpticalAxis;
    if(Direction.IsNearlyZero())return;
    // Start a little off the glass normal so the barrel remains visible.
    const FRotator Axis=Direction.Rotation();
    Yaw=Axis.Yaw+24.;
    Pitch=FMath::Max(0.,Axis.Pitch+11.);
}

// Use the normal controller input stream so even rapid typing preserves order.
// Leave mouse events and OS shortcuts with Unreal. Holding a letter while
// closing the dialog cannot trigger the corresponding viewer shortcut.
bool AFluxController::InputKey(const FInputKeyEventArgs& Params)
{
    if(!bFinder)return Super::InputKey(Params);
    const FKey& K=Params.Key;
    const bool NextPage=K==EKeys::MouseScrollDown||K==EKeys::PageDown;
    const bool PrevPage=K==EKeys::MouseScrollUp||K==EKeys::PageUp;
    if(!NextPage&&!PrevPage&&(K.IsMouseButton()||K.IsAxis1D()||K.IsAxis2D()||K.IsGamepadKey()||
        K.IsModifierKey()||IsInputKeyDown(EKeys::LeftAlt)||IsInputKeyDown(EKeys::RightAlt)))return Super::InputKey(Params);
    if(Params.Event!=IE_Pressed&&Params.Event!=IE_Repeat)return Super::InputKey(Params);
    if(NextPage||PrevPage)SearchAction(NextPage?PageDown:PageUp);
    else if(K==EKeys::Escape||K==EKeys::Enter)
    {
        SearchAction(K==EKeys::Escape?DismissFinder:InspectMatch+Cursor);
        bSkipShortcuts=!bFinder;
    }
    else if(K==EKeys::Up||K==EKeys::Down)
        Cursor=FMath::Clamp(Cursor+(K==EKeys::Down?1:-1),0,FMath::Max(0,Matches.Num()-1));
    else if(K==EKeys::BackSpace)
    {
        if(!Query.IsEmpty())Query.LeftChopInline(1);
        FindParts();
    }
    else if(Query.Len()<38)
    {
        FString Letter=K.GetFName().ToString().ToLower();
        if(K==EKeys::SpaceBar||K==EKeys::Hyphen)Letter=TEXT(" ");
        const FKey Digits[]={EKeys::Zero,EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six,EKeys::Seven,EKeys::Eight,EKeys::Nine};
        for(int32 I=0;I<10;++I)if(K==Digits[I])Letter=FString::FromInt(I);
        if(Letter.Len()==1&&(FChar::IsAlnum(Letter[0])||Letter==TEXT(" ")))
        {
            Query+=Letter;
            FindParts();
        }
    }
    return true;
}
