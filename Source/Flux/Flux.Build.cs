using UnrealBuildTool;

public class Flux : ModuleRules
{
    public Flux(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore", "ProceduralMeshComponent", "Json", "ImageCore" });
        PrivateDependencyModuleNames.AddRange(new[] { "Slate", "SlateCore", "CinematicCamera" });
        if (target.Platform == UnrealTargetPlatform.Win64)
        {
            PublicSystemLibraries.AddRange(new[] { "shell32.lib", "ole32.lib", "uuid.lib" });

            // The first build can be used to render the film. Once published,
            // keep the MP4 loose so Windows can copy it directly from the package.
            string master = System.IO.Path.Combine(ModuleDirectory, "../../Docs/Model-Y-Juniper.mp4");
            if (System.IO.File.Exists(master))
                RuntimeDependencies.Add("$(ProjectDir)/Docs/Model-Y-Juniper.mp4", StagedFileType.NonUFS);
        }
    }
}
