package __PACKAGE__.datagen;

import net.minecraft.data.PackOutput;
import net.neoforged.neoforge.client.model.generators.ItemModelProvider;
import net.neoforged.neoforge.common.data.ExistingFileHelper;

import __PACKAGE__.__CLASSNAME__;
import __PACKAGE__.registry.ModItems;

public class ModItemModelProvider extends ItemModelProvider {

    public ModItemModelProvider(PackOutput output, ExistingFileHelper existingFileHelper) {
        super(output, __CLASSNAME__.MOD_ID, existingFileHelper);
    }

    @Override
    protected void registerModels() {
        basicItem(ModItems.EXAMPLE_ITEM.get());
        // Block items get their models from ModBlockStateProvider (simpleBlockWithItem).
    }
}
