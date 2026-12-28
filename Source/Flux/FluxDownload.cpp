#include "Flux.h"
#include "Async/Async.h"
#include "HAL/PlatformProcess.h"
#include "Misc/Paths.h"

#if PLATFORM_WINDOWS
#include "Windows/WindowsHWrapper.h"
#include "Windows/AllowWindowsPlatformTypes.h"
#include <shlobj.h>
#include "Windows/HideWindowsPlatformTypes.h"
#endif

namespace
{
    FString SaveJuniperFilm(const FString& Source, FString Folder, bool bCheck)
    {
#if PLATFORM_WINDOWS
        // A check with no capture directory must never fall back to Downloads.
        if (!bCheck)
        {
            PWSTR Downloads = nullptr;
            const HRESULT Result = SHGetKnownFolderPath(FOLDERID_Downloads, KF_FLAG_CREATE, nullptr, &Downloads);
            if (SUCCEEDED(Result) && Downloads) Folder = Downloads;
            CoTaskMemFree(Downloads);
        }
        if (Folder.IsEmpty()) return {};

        WIN32_FILE_ATTRIBUTE_DATA Info{};
        if (!::GetFileAttributesExW(*Source, GetFileExInfoStandard, &Info) ||
            (Info.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) ||
            (!Info.nFileSizeHigh && !Info.nFileSizeLow)) return {};

        // Stage next to the destination so publication is a same-volume,
        // no-replace rename, even when Downloads is on another drive.
        FString Temp = Folder / (FGuid::NewGuid().ToString() + TEXT(".partial"));
        FPaths::MakePlatformFilename(Temp);
        if (!::CopyFileW(*Source, *Temp, true))
        {
            const auto Error = ::GetLastError();
            if (Error == ERROR_DISK_FULL || Error == ERROR_HANDLE_DISK_FULL)
                ::DeleteFileW(*Temp);
            UE_LOG(LogTemp, Warning, TEXT("Flux MP4 copy failed (Windows error %u)."), uint32(Error));
            return {};
        }
        for (int32 Index = 0; Index < 1000; ++Index)
        {
            const FString Suffix = Index ? FString::Printf(TEXT(" (%d)"), Index) : FString();
            FString Target = Folder / (TEXT("Model-Y-Juniper") + Suffix + TEXT(".mp4"));
            FPaths::MakePlatformFilename(Target);
            if (::MoveFileW(*Temp, *Target)) return Target;
            const auto Error = ::GetLastError();
            if (Error != ERROR_ALREADY_EXISTS && Error != ERROR_FILE_EXISTS) break;
        }
        // CopyFile carries the master's read-only attribute into staging.
        if (Info.dwFileAttributes & FILE_ATTRIBUTE_READONLY)
            ::SetFileAttributesW(*Temp, FILE_ATTRIBUTE_NORMAL);
        ::DeleteFileW(*Temp);
#endif
        return {};
    }
}

void AFluxController::DownloadFilm()
{
    if (MovieCopy.IsValid() || (!bMovieCheck && (bProof || bFilm || bAudioCheck))) return;

    FString Source = FPaths::ConvertRelativePathToFull(FPaths::ProjectDir() / TEXT("Docs/Model-Y-Juniper.mp4"));
    FPaths::MakePlatformFilename(Source);
    const FString Output = bMovieCheck && !CaptureDir.IsEmpty()
        ? FPaths::ConvertRelativePathToFull(CaptureDir) : FString();
    SavedMovie.Reset();
    MovieNoticeUntil = 0.;
    // The worker owns its paths. Ending play never leaves a controller
    // reference or a game-thread wait behind.
    MovieCopy = Async(EAsyncExecution::ThreadPool, [Source, Output, Check = bMovieCheck]()
    {
        return SaveJuniperFilm(Source, Output, Check);
    });
}

void AFluxController::PollDownload()
{
    if (!MovieCopy.IsValid() || !MovieCopy.IsReady()) return;
    SavedMovie = MovieCopy.Get();
    MovieCopy = TFuture<FString>();
    MovieNoticeUntil = FPlatformTime::Seconds() + 8.;
    if (SavedMovie.IsEmpty())
        UE_LOG(LogTemp, Warning, TEXT("Flux could not copy the included Model-Y-Juniper.mp4 to the destination."));
}

void AFluxController::RevealFilm()
{
    if (bMovieCheck || bProof || bFilm || bAudioCheck || SavedMovie.IsEmpty() || MovieCopy.IsValid()) return;
    FPlatformProcess::ExploreFolder(*SavedMovie);
}
