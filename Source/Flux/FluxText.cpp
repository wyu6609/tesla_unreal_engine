#include "FluxText.h"
#include "Engine/Canvas.h"
#include "CanvasItem.h"
#include "Fonts/CompositeFont.h"
#include "Fonts/FontCache.h"
#include "Fonts/FontMeasure.h"
#include "Framework/Application/SlateApplication.h"
#include "Rendering/SlateRenderer.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace FluxText
{
using FCatalog=TMap<FString,TArray<FString>>;
static FCatalog Load(const TCHAR* File,int32 Columns)
{
    FCatalog Map;
    FString Json;
    TArray<TSharedPtr<FJsonValue>> Rows;
    if(!FFileHelper::LoadFileToString(Json,*(FPaths::ProjectContentDir()/TEXT("Flux/Data")/File))||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json),Rows))return Map;
    for(const auto& Row:Rows)
    {
        const auto& Cells=Row->AsArray();
        if(Cells.Num()!=Columns)continue;
        TArray<FString> Values;
        for(int32 I=1;I<Cells.Num();++I)Values.Add(Cells[I]->AsString());
        if(Values.ContainsByPredicate([](const FString& V){return V.IsEmpty();}))continue;
        Map.Add(Cells[0]->AsString(),MoveTemp(Values));
    }
    return Map;
}
static const FCatalog& Labels(){static const auto Map=Load(TEXT("Interface.json"),FluxLanguageCount);return Map;}
static const FCatalog& Parts(){static const auto Map=Load(TEXT("PartText.json"),1+2*(FluxLanguageCount-1));return Map;}
FString Translate(const FString& Original,int32 Language)
{
    if(Language<=0||Language>=FluxLanguageCount)return Original;
    if(const auto* V=Labels().Find(Original))return (*V)[Language-1];
    return Original;
}
FString Part(const FString& Key,const FString& Original,int32 Language,bool Detail)
{
    if(Language<=0||Language>=FluxLanguageCount)return Original;
    if(const auto* V=Parts().Find(Key))return (*V)[2*(Language-1)+(Detail?1:0)];
    return Original;
}
bool HasPart(const FString& Key){return Parts().Contains(Key);}
bool Complete(){return Labels().Num()>=160&&Parts().Num()>=201;}

static bool Indic(const FString& S)
{
    for(TCHAR Ch:S)if(Ch>=0x900&&Ch<=0x9ff)return true;
    return false;
}
// Canvas's individual-character path cannot correctly render Indic conjuncts.
// Shape with the same open-licensed Noto fonts as the RAV4 viewer.
static FShapedGlyphSequenceRef Shape(const FString& S,const FSlateFontInfo& Original)
{
    static const TSharedPtr<const FCompositeFont> Face=[]()
    {
        auto F=MakeShared<FCompositeFont>();
        auto Set=[](FTypeface& Font,const FString& Prefix)
        {
            for(const TCHAR* Weight:{TEXT("Regular"),TEXT("Bold")})
                Font.Fonts.Emplace(FName(Weight),Prefix+TEXT("-")+Weight+TEXT(".ttf"),EFontHinting::Default,EFontLoadingPolicy::LazyLoad);
        };
        Set(F->DefaultTypeface,FPaths::EngineContentDir()/TEXT("Slate/Fonts/Roboto"));
        for(int32 I=0;I<2;++I)
        {
            auto& Sub=F->SubTypefaces.AddDefaulted_GetRef();
            Sub.CharacterRanges.Add(FInt32Range(0x900+I*128,0x980+I*128));
            Set(Sub.Typeface,FPaths::ProjectContentDir()/TEXT("Flux/Data/Fonts")/(I?TEXT("NotoSansBengali"):TEXT("NotoSansDevanagari")));
        }
        return F;
    }();
    const FSlateFontInfo Font(Face,Original.Size,Original.TypefaceFontName);
    return FSlateApplication::Get().GetRenderer()->GetFontCache()->ShapeUnidirectionalText(S,Font,1.f,
        TextBiDi::ETextDirection::LeftToRight,ETextShapingMethod::FullShaping);
}
float Measure(const FString& S,const FSlateFontInfo& Font)
{
    if(Indic(S))return Shape(S,Font)->GetMeasuredWidth();
    return FSlateApplication::Get().GetRenderer()->GetFontMeasureService()->Measure(S,Font).X;
}
void Draw(UCanvas* Canvas,FVector2D Pos,const FString& S,const FSlateFontInfo& Font,FLinearColor Color,bool Center,float Max)
{
    if(Indic(S))
    {
        auto Glyphs=Shape(S,Font);
        const float Width=Glyphs->GetMeasuredWidth();
        const float Scale=Max>0&&Width>Max?Max/Width:1.f;
        if(Center)Pos.X-=Width*Scale*.5f;
        FCanvasShapedTextItem Item(Pos,Glyphs,Color);
        Item.Scale=FVector2D(Scale,Scale);
        Canvas->DrawItem(Item);
        return;
    }
    const float Width=Measure(S,Font);
    const float Scale=Max>0&&Width>Max?Max/Width:1.f;
    if(Center)Pos.X-=Width*Scale*.5f;
    FCanvasTextItem Item(Pos,FText::FromString(S),Font,Color);
    Item.Scale=FVector2D(Scale,Scale);
    Canvas->DrawItem(Item);
}
}
