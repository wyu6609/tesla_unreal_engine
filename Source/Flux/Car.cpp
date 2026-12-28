#include "Flux.h"
#include "ProceduralMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

namespace FluxCar
{
    struct FSurface { FColor Color; double Metal, Rough, Process, Glow=0; };
    const TMap<FString,FSurface> Finishes={
        {TEXT("paint"),{{237,236,233},.085,.32,0}},
        {TEXT("glass"),{{5,7,9},.1,.05,0}},
        {TEXT("roof"),{{4,6,9},.1,.05,0}},
        {TEXT("black"),{{2,3,4},.12,.25,5}},
        {TEXT("satin"),{{5,6,7},.08,.40,5}},
        {TEXT("chrome"),{{185,192,200},.93,.15,8}},
        {TEXT("steel"),{{122,133,148},.79,.30,2}},
        {TEXT("cast"),{{106,113,123},.62,.43,1}},
        {TEXT("rubber"),{{4,5,6},0,.65,5}},
        {TEXT("leather"),{{8,9,11},0,.48,5}},
        {TEXT("fabric"),{{17,18,20},0,.78,5}},
        {TEXT("screen"),{{11,24,40},.20,.13,0,.65}},
        {TEXT("white"),{{202,204,210},.10,.33,0}},
        {TEXT("red"),{{164,5,2},.16,.36,0}},
        {TEXT("amber"),{{255,98,7},.18,.31,0,.24}},
        {TEXT("led"),{{208,236,255},.02,.19,0,4.1}},
        {TEXT("tail"),{{231,4,2},.12,.21,0,1.35}},
        {TEXT("blue"),{{7,64,146},.2,.32,0}},
        {TEXT("orange"),{{253,43,2},.06,.43,5}},
        {TEXT("copper"),{{210,71,21},.72,.24,4}}
    };
    FVector Point(const TArray<TSharedPtr<FJsonValue>>& P)
    {
        return FVector(-P[0]->AsNumber(),-P[2]->AsNumber(),P[1]->AsNumber())*.1;
    }
    UMaterialInterface* Material(const FString& Key)
    {
        return LoadObject<UMaterialInterface>(nullptr,*FString::Printf(TEXT("/Game/ConceptCar/Car/Assets/%s.%s"),*Key,*Key));
    }
}

bool AFluxController::LoadCar()
{
    using namespace FluxCar;
    const FString Dir=FPaths::ProjectContentDir()/TEXT("Flux/Data");
    FString Json;
    TArray<uint8> Bin;
    TSharedPtr<FJsonObject> File;
    if(!FFileHelper::LoadFileToArray(Bin,*(Dir/TEXT("Car.bin"))) ||
       !FFileHelper::LoadFileToString(Json,*(Dir/TEXT("Car.json"))) ||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json),File))return false;
    for(int32 L=0;L<FluxLanguageCount;++L)
    {
        FString Script;
        TArray<TSharedPtr<FJsonValue>> Lines;
        auto& Out=LocalizedCues[L];
        const FString Path=Dir/(FString(FluxLanguages[L].AssetStem)+TEXT(".json"));
        if(FFileHelper::LoadFileToString(Script,*Path)&&
           FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Script),Lines)&&Lines.Num()==10)
        {
            for(int32 I=0;I<Lines.Num();++I)
            {
                const auto& Block=Lines[I]->AsArray();
                if(Block.Num()!=4||Block.ContainsByPredicate([](const auto& V){return V->AsString().IsEmpty();})){Out.Reset();break;}
                const double Starts[]={0.,5.8,11.7,18.};
                for(int32 J=0;J<3;++J)
                    Out.Add({Block[0]->AsString(),Block[J+1]->AsString(),18.*I+Starts[J],18.*I+Starts[J+1]});
            }
        }
        if(Out.Num()!=30)
        {
            Out.Reset();
            UE_LOG(LogTemp,Warning,TEXT("FLUX language captions missing or invalid: %s"),*Path);
        }
        else UE_LOG(LogTemp,Display,TEXT("FLUX %s captions: %d"),FluxLanguages[L].Code,Out.Num());
    }
    if(LocalizedCues[FluxEnglish].Num()!=30)return false;
    Cues=LocalizedCues[FluxEnglish];
    const int32 NV=File->GetIntegerField(TEXT("vertices")), NI=File->GetIntegerField(TEXT("indices"));
    if(NV<=0 || NI<=0 || int64(NV)*24+int64(NI)*4!=Bin.Num())return false;
    const float* XYZ=reinterpret_cast<const float*>(Bin.GetData());
    const uint32* Idx=reinterpret_cast<const uint32*>(XYZ+NV*6);
    auto* Metal=Material(TEXT("M_FluxMachined"));
    auto* Base=Material(TEXT("M_FluxPearl"));
    auto* Glass=Material(TEXT("M_StudioWindow"));
    auto* Tire=Material(TEXT("M_StudioTire"));
    auto* Satin=Material(TEXT("M_StudioSatin"));
    auto* Signal=Material(TEXT("M_FluxPulse"));
    auto* Sphere=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if(!Metal||!Base||!Glass||!Tire||!Satin||!Signal||!Sphere)return false;
    auto* Paint=UMaterialInstanceDynamic::Create(Base,Stage);
    Paint->SetVectorParameterValue(TEXT("PaintColor"),FLinearColor(.845f,.84f,.819f));
    // Approximate warm pearl base under a cooler, glossy clear coat.
    Paint->SetScalarParameterValue(TEXT("CoatPolish"),.092f);
    Paint->SetScalarParameterValue(TEXT("BaseRough"),.32f);
    Paint->SetScalarParameterValue(TEXT("PearlMetal"),.085f);
    auto* Window=UMaterialInstanceDynamic::Create(Glass,Stage);
    auto* Roof=UMaterialInstanceDynamic::Create(Glass,Stage);
    for(auto* Pane : {Window, Roof})
    {
        Pane->SetScalarParameterValue(TEXT("GlassIOR"),1.52f);
        Pane->SetScalarParameterValue(TEXT("Polish"),.038f);
    }
    Window->SetVectorParameterValue(TEXT("Transmission"),FLinearColor(.66f,.75f,.74f));
    Window->SetScalarParameterValue(TEXT("Tint"),.255f);
    Roof->SetVectorParameterValue(TEXT("Transmission"),FLinearColor(.052f,.069f,.081f));
    Roof->SetScalarParameterValue(TEXT("Tint"),.92f);
    // Near-continuous absorption over the panoramic panel and backlight.
    // Keep the forward/side transmission and lamp lenses independent.
    Roof->SetScalarParameterValue(TEXT("Coverage"),.974f);
    Roof->SetScalarParameterValue(TEXT("Polish"),.061f);
    auto* LampGlass=UMaterialInstanceDynamic::Create(Glass,Stage);
    LampGlass->SetVectorParameterValue(TEXT("Transmission"),FLinearColor(.31f,.385f,.415f));
    LampGlass->SetScalarParameterValue(TEXT("Tint"),.69f);
    LampGlass->SetScalarParameterValue(TEXT("Polish"),.038f);
    LampGlass->SetScalarParameterValue(TEXT("GlassIOR"),1.52f);
    auto* Trim=UMaterialInstanceDynamic::Create(Satin,Stage);
    Trim->SetScalarParameterValue(TEXT("FinishRoughness"),.465f);
    Trim->SetScalarParameterValue(TEXT("GrainDensity"),1140.f);
    auto* Rubber=UMaterialInstanceDynamic::Create(Tire,Stage);
    Rubber->SetScalarParameterValue(TEXT("FinishRoughness"),.695f);
    Rubber->SetScalarParameterValue(TEXT("GrainDensity"),815.f);
    TMap<FString,UMaterialInterface*> Special={{TEXT("paint"),Paint},{TEXT("glass"),Window},
        {TEXT("roof"),Roof},{TEXT("satin"),Trim},{TEXT("rubber"),Rubber}};
    TMap<FString,FBox> Bounds;
    const auto& Sections=File->GetArrayField(TEXT("sections"));
    // Shared pivots keep the faces and lower layers of a wheel concentric.
    for(const auto& Entry:Sections)
    {
        const auto& Row=Entry->AsObject();
        const int32 Start=Row->GetIntegerField(TEXT("start")), Count=Row->GetIntegerField(TEXT("count"));
        if(Start<0||Count<=0||Count%3||Start>NI-Count)return false;
        FBox& Box=Bounds.FindOrAdd(Row->GetStringField(TEXT("key")),FBox(ForceInit));
        for(int32 J=Start;J<Start+Count;++J)
        {
            if(Idx[J]>=uint32(NV))return false;
            const float* P=XYZ+6*Idx[J];
            Box+=FVector(-P[0],-P[2],P[1])*.1;
        }
    }
    for(const auto& Entry:Sections)
    {
        const auto& Row=Entry->AsObject();
        FAssembly& Part=Parts.AddDefaulted_GetRef();
        Part.Id=Row->GetStringField(TEXT("id"));
        Part.Key=Row->GetStringField(TEXT("key"));
        Part.Name=Row->GetStringField(TEXT("name"));
        Part.Detail=Row->GetStringField(TEXT("description"));
        Part.Motion=Row->GetStringField(TEXT("motion"));
        Part.Origin=Bounds[Part.Key].GetCenter();
        Part.Delta=Point(Row->GetArrayField(TEXT("offset")));
        if(Row->HasField(TEXT("optic")))
            Part.OpticalAxis=Point(Row->GetArrayField(TEXT("optic"))).GetSafeNormal();
        const FString Finish=Row->GetStringField(TEXT("finish"));
        const auto* Surface=Finishes.Find(Finish);
        if(!Surface)return false;
        const int32 Start=Row->GetIntegerField(TEXT("start")), Count=Row->GetIntegerField(TEXT("count"));
        TMap<uint32,uint32> Remap;
        FProcMeshSection Section;
        Section.ProcIndexBuffer.Reserve(Count);
        for(int32 J=Start;J<Start+Count;++J)
        {
            const uint32 K=Idx[J];
            if(!Remap.Contains(K))
            {
                const float* P=XYZ+K*6;
                Remap.Add(K,Section.ProcVertexBuffer.Num());
                auto& V=Section.ProcVertexBuffer.AddDefaulted_GetRef();
                const FVector World=FVector(-P[0],-P[2],P[1])*.1;
                V.Position=World-Part.Origin;
                V.Normal=FVector(-P[3],-P[5],P[4]).GetSafeNormal(UE_SMALL_NUMBER,FVector::UpVector);
                const FVector Axis=FMath::Abs(V.Normal.Z)>.8?FVector::RightVector:FVector::UpVector;
                V.Tangent=FProcMeshTangent((Axis^V.Normal).GetSafeNormal(),false);
                V.Color=Surface->Color;
                V.UV0=FVector2D(World.X+.31*World.Z,World.Y-.63*World.Z)*.01;
                V.UV1=FVector2D(Surface->Metal,Surface->Rough);
                const double S=Surface->Process;
                V.UV2=FVector2D(S==1||S==2||S==8?-2.-V.Normal.Z:Surface->Glow,S);
                V.UV3=V.UV0*100.;
                Section.SectionLocalBox+=V.Position;
            }
            Section.ProcIndexBuffer.Add(Remap[K]);
        }
        Part.Box=Section.SectionLocalBox;
        auto* M=NewObject<UProceduralMeshComponent>(Stage);
        M->SetupAttachment(Stage->GetRootComponent());
        M->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        M->SetCanEverAffectNavigation(false);
        const bool bLampGlass=Finish==TEXT("roof") && Part.Key!=TEXT("sunroof") && Part.Key!=TEXT("screenRear");
        M->SetMaterial(0,bLampGlass ? LampGlass : (Special.Contains(Finish)?Special[Finish]:Metal));
        M->SetCastShadow(Finish!=TEXT("glass"));
        M->SetProcMeshSection(0,Section);
        M->SetRelativeLocation(Part.Origin);
        M->RegisterComponent();
        Part.Mesh=M;
    }
    auto AddPath=[this,Signal,Sphere](const FString& Key,TArray<FVector> Points)
    {
        FTracePath& Route=Paths.AddDefaulted_GetRef();
        Route.Points=MoveTemp(Points);
        Route.Key=Key;
        Route.Glow=UMaterialInstanceDynamic::Create(Signal,Stage);
        for(int32 J=0;J<(Key==TEXT("vision")?4:9);++J)
        {
            auto* Dot=NewObject<UStaticMeshComponent>(Stage);
            Dot->SetupAttachment(Stage->GetRootComponent());
            Dot->SetStaticMesh(Sphere);
            Dot->SetMaterial(0,Route.Glow);
            Dot->SetCastShadow(false);
            Dot->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Dot->SetVisibility(false);
            Dot->RegisterComponent();
            Route.Dots.Add(Dot);
        }
    };
    for(const auto& Pair:File->GetObjectField(TEXT("paths"))->Values)
    {
        TArray<FVector> Points;
        for(const auto& P:Pair.Value->AsArray())Points.Add(Point(P->AsArray()));
        if(Points.Num()<2)return false;
        AddPath(FString(Pair.Key),MoveTemp(Points));
    }
    // Optional for earlier exports. Each run stops at its fitting. The HUD
    // draws these independently, without signal spheres or glow materials.
    const TSharedPtr<FJsonObject>* Thermal=nullptr;
    if(File->TryGetObjectField(TEXT("thermalPaths"),Thermal))
    {
        for(const auto& Pair:(*Thermal)->Values)
        {
            if(Pair.Value->Type!=EJson::Array)return false;
            FTracePath& Run=ThermalPaths.AddDefaulted_GetRef();
            Run.Key=FString(Pair.Key);
            for(const auto& P:Pair.Value->AsArray())
            {
                if(P->Type!=EJson::Array||P->AsArray().Num()!=3)return false;
                Run.Points.Add(Point(P->AsArray()));
            }
            if(Run.Points.Num()<2)return false;
        }
    }
    UE_LOG(LogTemp,Display,TEXT("Flux loaded %d parts, %d draws, %d triangles, %d paths, %d thermal runs"),Bounds.Num(),Parts.Num(),NI/3,Paths.Num(),ThermalPaths.Num());
    return Parts.Num()>0;
}
