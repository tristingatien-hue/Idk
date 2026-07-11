package __PACKAGE__;

import net.neoforged.neoforge.common.ModConfigSpec;

public final class Config {
    private static final ModConfigSpec.Builder BUILDER = new ModConfigSpec.Builder();

    public static final ModConfigSpec.BooleanValue EXAMPLE_TOGGLE = BUILDER
            .comment("An example toggle — replace with real options or delete.")
            .define("exampleToggle", true);

    public static final ModConfigSpec SPEC = BUILDER.build();

    private Config() {
    }
}
