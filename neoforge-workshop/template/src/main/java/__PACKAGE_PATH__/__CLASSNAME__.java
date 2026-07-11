package __PACKAGE__;

import com.mojang.logging.LogUtils;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.config.ModConfig;
import org.slf4j.Logger;

import __PACKAGE__.registry.ModBlocks;
import __PACKAGE__.registry.ModCreativeTabs;
import __PACKAGE__.registry.ModItems;

@Mod(__CLASSNAME__.MOD_ID)
public final class __CLASSNAME__ {
    public static final String MOD_ID = "__MODID__";
    public static final Logger LOGGER = LogUtils.getLogger();

    public __CLASSNAME__(IEventBus modBus, ModContainer container) {
        ModItems.register(modBus);
        ModBlocks.register(modBus);
        ModCreativeTabs.register(modBus);

        container.registerConfig(ModConfig.Type.COMMON, Config.SPEC);
    }

    public static ResourceLocation id(String path) {
        return ResourceLocation.fromNamespaceAndPath(MOD_ID, path);
    }
}
