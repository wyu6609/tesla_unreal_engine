#include "FluxAudio.h"

#include "Audio.h"
#include "Components/AudioComponent.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Sound/SoundWaveProcedural.h"

namespace
{
    constexpr int32 TourSampleRate = 48000;
    constexpr int32 TourFrameBytes = 4;
    constexpr int32 TourSeconds = 180;
    constexpr int32 TourFrames = TourSampleRate * TourSeconds;
    constexpr int32 TourPCMBytes = TourFrames * TourFrameBytes;
    constexpr int32 TourBlockBytes = 32 * 1024;
}

bool FFluxAudio::FTrack::Load(int32 Language)
{
    if (File.IsValid()) return true;
    const FString Path = FPaths::ProjectContentDir()/TEXT("Flux/Data")/FluxLanguages[Language].AssetStem + TEXT(".wav");
    TArray<uint8> Bytes;
    FWaveModInfo Info;
    if (!FFileHelper::LoadFileToArray(Bytes, *Path) || Bytes.Num() < TourPCMBytes + 44 ||
        !Info.ReadWaveInfo(Bytes.GetData(), Bytes.Num()) ||
        *Info.pFormatTag != FWaveModInfo::WAVE_INFO_FORMAT_PCM ||
        *Info.pSamplesPerSec != TourSampleRate || *Info.pChannels != 2 ||
        *Info.pBitsPerSample != 16 || *Info.pBlockAlign != TourFrameBytes ||
        Info.SampleDataSize != TourPCMBytes || !Info.SampleDataStart ||
        Info.SampleDataStart < Bytes.GetData() ||
        Info.SampleDataStart > Bytes.GetData() + (Bytes.Num() - TourPCMBytes))
    {
        UE_LOG(LogTemp, Warning, TEXT("Tour audio unavailable. Expected %d s stereo 48 kHz PCM16 WAV at %s"),
            TourSeconds, *Path);
        return false;
    }
    DataOffset = int32(Info.SampleDataStart - Bytes.GetData());
    File = MakeShared<TArray<uint8>, ESPMode::ThreadSafe>(MoveTemp(Bytes));
    return true;
}

bool FFluxAudio::Start(APlayerController* Owner, int32 Language, double Seconds)
{
    const TCHAR* Args = FCommandLine::Get();
    if (!IsValid(Owner) || !Owner->IsLocalController() || !FMath::IsFinite(Seconds) ||
        Seconds < 0. || Seconds >= TourSeconds ||
        FParse::Param(Args, TEXT("FluxFilm")) || FParse::Param(Args, TEXT("FluxProof")) ||
        FParse::Param(Args, TEXT("RenderOffscreen")) || FParse::Param(Args, TEXT("NoSound")))
    {
        return false;
    }

    if (Language<0 || Language>=FluxLanguageCount) return false;
    FTrack& Track = Tracks[Language];
    if (!Track.Load(Language)) return false;

    // Cache only languages selected during this tour, releasing all of them in Stop().
    const int32 FirstFrame = FMath::Min(TourFrames - 1, FMath::RoundToInt32(Seconds * TourSampleRate));
    const int32 StartByte = Track.DataOffset + FirstFrame * TourFrameBytes;
    const int32 EndByte = Track.DataOffset + TourPCMBytes;
    USoundWaveProcedural* Wave = NewObject<USoundWaveProcedural>();
    Wave->NumChannels = 2;
    Wave->SetSampleRate(TourSampleRate);
    Wave->SetNumFrames(TourFrames - FirstFrame);
    Wave->Duration = float(TourFrames - FirstFrame) / TourSampleRate;
    Wave->bLooping = false;

    // Seek in the PCM itself. Procedural playback always starts at FIFO
    // byte zero. Prime one block and give each stream its own mixer cursor.
    const int32 Prime = FMath::Min(TourBlockBytes, EndByte - StartByte);
    Wave->QueueAudio(Track.File->GetData() + StartByte, Prime);
    const TWeakPtr<const TArray<uint8>, ESPMode::ThreadSafe> Source = Track.File;
    Wave->OnSoundWaveProceduralUnderflow.BindLambda(
        [Source, Offset = StartByte + Prime, EndByte](USoundWaveProcedural* Stream, int32) mutable
        {
            const auto Data = Source.Pin();
            const int32 Bytes = FMath::Min(TourBlockBytes, EndByte - Offset);
            if (Data && Bytes > 0)
            {
                Stream->QueueAudio(Data->GetData() + Offset, Bytes);
                Offset += Bytes;
            }
        });

    UAudioComponent* Player = UGameplayStatics::CreateSound2D(Owner, Wave);
    if (!Player) return false;
    UAudioComponent* Previous = Component.Get();
    Player->bStopWhenOwnerDestroyed = true;
    Player->SetPaused(Previous && Previous->GetPlayState() == EAudioComponentPlayState::Paused);
    Player->Play();
    if (!Player->IsActive())
    {
        Player->DestroyComponent();
        return false;
    }
    Component = Player;
    if (Previous) Previous->Stop();
    UE_LOG(LogTemp, Display, TEXT("FLUX tour mix started (%s, frame %d, %.2f seconds remaining)"),
        FluxLanguages[Language].Code, FirstFrame, Wave->Duration);
    return true;
}

void FFluxAudio::Stop()
{
    // The tour timeline ends playback explicitly. A procedural wave would
    // otherwise continue producing silence after its final buffer drains.
    if (UAudioComponent* Player = Component.Get())
    {
        Player->Stop();
    }
    Component.Reset();
    for (FTrack& Track : Tracks) Track.File.Reset();
}

void FFluxAudio::Pause(bool bPaused)
{
    if (UAudioComponent* Player = Component.Get())
    {
        Player->SetPaused(bPaused);
    }
}

const UAudioComponent* FFluxAudio::Stream() const
{
    return Component.Get();
}

bool FFluxAudio::IsPaused() const
{
    const UAudioComponent* Player=Component.Get();
    return Player && Player->GetPlayState()==EAudioComponentPlayState::Paused;
}

bool FFluxAudio::IsPlaying() const
{
    const UAudioComponent* Player = Component.Get();
    return Player && Player->GetPlayState() == EAudioComponentPlayState::Playing;
}
