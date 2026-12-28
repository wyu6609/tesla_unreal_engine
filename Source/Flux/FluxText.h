#pragma once
#include "FluxLanguages.h"
#include "Fonts/SlateFontInfo.h"
class UCanvas;
namespace FluxText
{
    FString Translate(const FString& English,int32 Language);
    FString Part(const FString& Key,const FString& English,int32 Language,bool Detail=false);
    bool HasPart(const FString& Key);
    bool Complete();
    float Measure(const FString& Value,const FSlateFontInfo& Font);
    void Draw(UCanvas* Canvas,FVector2D Pos,const FString& Value,const FSlateFontInfo& Font,
        FLinearColor Color,bool Center=false,float MaxWidth=0);
}
