#pragma once

#include "CoreMinimal.h"
#include "UObject/WeakObjectPtr.h"
#include "FluxLanguages.h"

class APlayerController;
class UAudioComponent;

// The controller owns the registered audio component. The component retains
// the procedural wave and auto-destroys itself after playback stops.
class FFluxAudio
{
public:
    // Seek in the shared film timeline. A failed switch leaves playback alone.
    bool Start(APlayerController* Owner, int32 Language, double Seconds = 0.);
    void Stop();
    void Pause(bool bPaused);
    bool IsPlaying() const;
    bool IsPaused() const;
    const UAudioComponent* Stream() const;

private:
    struct FTrack
    {
        TSharedPtr<const TArray<uint8>, ESPMode::ThreadSafe> File;
        int32 DataOffset = 0;
        bool Load(int32 Language);
    };

    TWeakObjectPtr<UAudioComponent> Component;
    FTrack Tracks[FluxLanguageCount];
};
