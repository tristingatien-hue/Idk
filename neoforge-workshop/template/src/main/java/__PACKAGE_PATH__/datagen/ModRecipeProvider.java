package __PACKAGE__.datagen;

import java.util.concurrent.CompletableFuture;

import net.minecraft.core.HolderLookup;
import net.minecraft.data.PackOutput;
import net.minecraft.data.recipes.RecipeCategory;
import net.minecraft.data.recipes.RecipeOutput;
import net.minecraft.data.recipes.RecipeProvider;
import net.minecraft.data.recipes.ShapedRecipeBuilder;
import net.minecraft.data.recipes.ShapelessRecipeBuilder;

import __PACKAGE__.registry.ModBlocks;
import __PACKAGE__.registry.ModItems;

public class ModRecipeProvider extends RecipeProvider {

    public ModRecipeProvider(PackOutput output, CompletableFuture<HolderLookup.Provider> lookupProvider) {
        super(output, lookupProvider);
    }

    @Override
    protected void buildRecipes(RecipeOutput recipeOutput) {
        // 2x2 of example items -> example block
        ShapedRecipeBuilder.shaped(RecipeCategory.BUILDING_BLOCKS, ModBlocks.EXAMPLE_BLOCK.get())
                .pattern("II")
                .pattern("II")
                .define('I', ModItems.EXAMPLE_ITEM.get())
                .unlockedBy("has_example_item", has(ModItems.EXAMPLE_ITEM.get()))
                .save(recipeOutput);

        // example block -> 4 example items
        ShapelessRecipeBuilder.shapeless(RecipeCategory.MISC, ModItems.EXAMPLE_ITEM.get(), 4)
                .requires(ModBlocks.EXAMPLE_BLOCK.get())
                .unlockedBy("has_example_block", has(ModBlocks.EXAMPLE_BLOCK.get()))
                .save(recipeOutput, "example_item_from_block");
    }
}
