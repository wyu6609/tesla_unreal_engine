using UnrealBuildTool;

public class Flux : ModuleRules
{
    public Flux(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore", "ProceduralMeshComponent", "Json", "ImageCore" });
        PrivateDependencyModuleNames.AddRange(new[] { "Slate", "SlateCore", "CinematicCamera" });
        if (target.Platform == UnrealTargetPlatform.Win64)
            PublicSystemLibraries.AddRange(new[] { "shell32.lib", "ole32.lib", "uuid.lib" });
    }
}
