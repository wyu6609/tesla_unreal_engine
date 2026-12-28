#include "Flux.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/RectLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/TextureCube.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

bool AFluxController::Studio()
{
    Camera=Stage->GetWorld()->SpawnActor<ACameraActor>();
    UCameraComponent* Lens=Camera->GetCameraComponent();
    Lens->SetConstraintAspectRatio(false);
    Lens->SetFieldOfView(36.f);
    auto& PP=Lens->PostProcessSettings;
    PP.bOverride_AutoExposureMethod=true;
    PP.AutoExposureMethod=AEM_Manual;
    PP.bOverride_AutoExposureApplyPhysicalCameraExposure=true;
    PP.AutoExposureApplyPhysicalCameraExposure=false;
    PP.bOverride_AutoExposureBias=true;
    PP.AutoExposureBias=0.f;
    PP.bOverride_BloomIntensity=true;
    PP.BloomIntensity=.17f;
    PP.bOverride_VignetteIntensity=true;
    PP.VignetteIntensity=.28f;
    PP.bOverride_LensFlareIntensity=true;
    PP.LensFlareIntensity=0.f;

    auto* Sky=NewObject<USkyLightComponent>(Stage);
    Sky->SetMobility(EComponentMobility::Movable);
    Sky->SourceType=SLS_SpecifiedCubemap;
    auto* Environment=LoadObject<UTextureCube>(nullptr,TEXT("/Game/Flux/Softboxes4K.Softboxes4K"));
    if(!Environment) return false;
    Sky->CubemapResolution=1024;
    Sky->SetCubemap(Environment);
    Sky->SetLowerHemisphereColor(FLinearColor(.095f,.11f,.13f));
    Sky->SetIntensity(.95f);
    Sky->RegisterComponent();

    auto Softbox = [this](FVector Location, FVector Target, double Width, double Height, double Candelas,
        FLinearColor Color, bool Shadow)
    {
        auto* L=NewObject<URectLightComponent>(Stage);
        L->SetMobility(EComponentMobility::Movable);
        L->SetWorldLocationAndRotation(Location,(Target-Location).Rotation());
        L->SetIntensityUnits(ELightUnits::Candelas);
        L->SetIntensity(Candelas);
        L->SetLightColor(Color,false);
        L->SetAttenuationRadius(1750.f);
        L->SetSourceWidth(Width);
        L->SetSourceHeight(Height);
        L->SetCastShadows(Shadow);
        // Fixed centimeter distances keep contact edges fine in the close
        // inspection camera as well as in the full-vehicle orbit.
        L->ContactShadowLengthInWS=true;
        L->ContactShadowLength=Shadow?2.6f:0.f;
        L->RegisterComponent();
    };
    // Broad overhead diffusion, a narrower rear rim and a low bank for
    // the wheel faces. Keep two shadowed rectangular lights as before.
    Softbox({355,-318,670},{0,0,95},590,275,121,{1,.961f,.92f},true);
    Softbox({-417,316,515},{0,0,120},532,85,117,{.76f,.87f,1},true);
    Softbox({-60,-466,99},{0,0,60},444,54,26,{.81f,.90f,1},false);
    Softbox({175,-190,-280},{0,0,100},280,95,14,{.79f,.88f,1},false);
    Softbox({420,295,215},{100,0,110},285,95,42,{1,.95f,.90f},false);

    // The roof blocks the overhead boxes. Keep a soft, short-range fill
    // inside the cabin so the front seats still read through tinted glass.
    CabinFill=NewObject<UPointLightComponent>(Stage);
    CabinFill->SetupAttachment(Stage->GetRootComponent());
    CabinFill->SetMobility(EComponentMobility::Movable);
    CabinFill->SetIntensityUnits(ELightUnits::Candelas);
    CabinFill->SetIntensity(3.2f);
    CabinFill->SetSpecularScale(0.f);
    CabinFill->SetSourceRadius(18.f);
    CabinFill->SetAttenuationRadius(106.f);
    CabinFill->SetLightColor(FLinearColor(.9f,.95f,1.f));
    CabinFill->SetCastShadows(true);
    CabinFill->RegisterComponent();

    // A seamless cove. Keep the floor in the scene for underbody inspection.
    FProcMeshSection Cove;
    constexpr int32 Segments=96;
    const FVector2D Profile[]={{.01,0},{440,0},{880,0},{965,13},{1040,54},{1090,119},
        {1110,195},{1110,500},{1110,1400},{.01,1600}};
    for (int32 J=0; J<int32(UE_ARRAY_COUNT(Profile)); ++J)
    {
        const FVector2D Tangent=(Profile[FMath::Min(9,J+1)]-Profile[FMath::Max(0,J-1)]).GetSafeNormal();
        for (int32 I=0;I<Segments; ++I)
        {
            const double A=2.*UE_DOUBLE_PI*I/Segments;
            const FVector Radial(FMath::Cos(A),FMath::Sin(A),0);
            auto& V=Cove.ProcVertexBuffer.AddDefaulted_GetRef();
            V.Position=Radial*Profile[J].X+FVector::UpVector*Profile[J].Y;
            V.Normal=FVector::UpVector*Tangent.X-Radial*Tangent.Y;
            V.Tangent=FProcMeshTangent(FVector::CrossProduct(Radial,FVector::UpVector),false);
            V.Color=FColor(2,3,5);
            V.UV1=FVector2D(.03, J<3?.76:.92);
            V.UV2=FVector2D(J==6?1.2:J>=8?.36:J<2?.20:.76,0);
            Cove.SectionLocalBox+=V.Position;
            if (J==0) continue;
            const uint32 K=(J-1)*Segments+I, B=(J-1)*Segments+(I+1)%Segments;
            Cove.ProcIndexBuffer.Append({K,B,K+Segments,B,B+Segments,K+Segments});
        }
    }
    Floor=NewObject<UProceduralMeshComponent>(Stage);
    auto* Ground=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/ConceptCar/Car/Assets/M_StudioGrid.M_StudioGrid"));
    if(!Ground) return false;
    CoveMaterial=UMaterialInstanceDynamic::Create(Ground,Stage);
    Floor->SetMaterial(0,CoveMaterial);
    Floor->SetWorldScale3D(FVector(3.5,3.5,2.));
    Floor->SetCastShadow(false);
    Floor->SetVisibleInRayTracing(true);
    Floor->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Floor->SetProcMeshSection(0,Cove);
    Floor->RegisterComponent();

    return true;
}