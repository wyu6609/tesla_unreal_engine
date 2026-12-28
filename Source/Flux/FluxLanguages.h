#pragma once
#include "CoreMinimal.h"

struct FFluxLanguage { const TCHAR* AssetStem; const TCHAR* Code; };
inline constexpr FFluxLanguage FluxLanguages[]={{TEXT("Tour"),TEXT("en")}};
inline constexpr int32 FluxLanguageCount=UE_ARRAY_COUNT(FluxLanguages);
