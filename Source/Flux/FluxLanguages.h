#pragma once
#include "CoreMinimal.h"

// Stable indices shared by the menu, interface, part catalog and narration.
struct FFluxLanguage { const TCHAR* AssetStem; const TCHAR* Code; const TCHAR* Name; };
inline constexpr FFluxLanguage FluxLanguages[]={
    {TEXT("Tour"),TEXT("en"),TEXT("English")},
    {TEXT("Tour.zh"),TEXT("yue-Hant"),TEXT("廣東話")},
    {TEXT("Tour.hi"),TEXT("hi-IN"),TEXT("हिन्दी")},
    {TEXT("Tour.bn-BD"),TEXT("bn-BD"),TEXT("বাংলা")},
    {TEXT("Tour.cmn"),TEXT("cmn-Hans"),TEXT("普通话")}
};
inline constexpr int32 FluxLanguageCount=UE_ARRAY_COUNT(FluxLanguages);
inline constexpr int32 FluxEnglish=0, FluxCantonese=1, FluxHindi=2, FluxBangla=3, FluxMandarin=4;
inline constexpr bool FluxChinese(int32 Language){return Language==FluxCantonese||Language==FluxMandarin;}
