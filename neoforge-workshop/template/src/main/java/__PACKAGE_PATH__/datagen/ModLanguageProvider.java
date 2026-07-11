package __PACKAGE__.datagen;

import net.minecraft.data.PackOutput;
import net.neoforged.neoforge.common.data.LanguageProvider;

import __PACKAGE__.__CLASSNAME__;
import __PACKAGE__.registry.ModBlocks;
import __PACKAGE__.registry.ModItems;

public class ModLanguageProvider extends LanguageProvider {

    public ModLanguageProvider(PackOutput output) {
        super(output, __CLASSNAME__.MOD_ID, "en_us");
    }

    @Override
    protected void addTranslations() {
        add("itemGroup." + __CLASSNAME__.MOD_ID + ".main", "__MODNAME__");
        add(ModItems.EXAMPLE_ITEM.get(), "Example Item");
        add(ModBlocks.EXAMPLE_BLOCK.get(), "Example Block");
    }
}
