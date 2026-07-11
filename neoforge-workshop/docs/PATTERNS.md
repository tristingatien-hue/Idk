# NeoForge 1.21.1 pattern reference

Copy-paste-adapt patterns for the APIs this workshop targets (MC 1.21.1,
NeoForge 21.1.x). Everything here matches the template's imports and style.

> If a project is ever bumped past 1.21.1, re-verify these first — 1.21.2+
> changed item/block registration (`Properties.setId`), and 1.21.4+ replaced
> item model JSONs with client items. This file is only guaranteed for 1.21.1.

## Items

```java
// Plain item
public static final DeferredItem<Item> GEM =
        ITEMS.registerSimpleItem("gem", new Item.Properties());

// Food
public static final DeferredItem<Item> BERRY = ITEMS.registerSimpleItem("berry",
        new Item.Properties().food(new FoodProperties.Builder()
                .nutrition(4)
                .saturationModifier(0.3F)
                .build()));

// Sword (same shape for Pickaxe/Axe/Shovel/HoeItem — each has createAttributes)
public static final DeferredItem<SwordItem> GEM_SWORD = ITEMS.register("gem_sword",
        () -> new SwordItem(Tiers.IRON, new Item.Properties()
                .attributes(SwordItem.createAttributes(Tiers.IRON, 3, -2.4F))));

// Item with tooltip: subclass Item, override appendHoverText
@Override
public void appendHoverText(ItemStack stack, TooltipContext context,
                            List<Component> tooltip, TooltipFlag flag) {
    tooltip.add(Component.translatable("tooltip.mymod.gem").withStyle(ChatFormatting.GRAY));
}
```

Custom tool tiers: implement `Tier` (or use `SimpleTier`) with an incorrect-
blocks tag, e.g. `BlockTags.INCORRECT_FOR_IRON_TOOL`.

## Blocks

```java
// Ore that drops XP (2-5)
public static final DeferredBlock<Block> GEM_ORE = BLOCKS.register("gem_ore",
        () -> new DropExperienceBlock(UniformInt.of(2, 5), BlockBehaviour.Properties.of()
                .mapColor(MapColor.STONE)
                .strength(3.0F, 3.0F)
                .requiresCorrectToolForDrops()));

// Stairs / slab from a base block
public static final DeferredBlock<StairBlock> GEM_STAIRS = BLOCKS.register("gem_stairs",
        () -> new StairBlock(GEM_BLOCK.get().defaultBlockState(),
                BlockBehaviour.Properties.ofFullCopy(GEM_BLOCK.get())));
public static final DeferredBlock<SlabBlock> GEM_SLAB = BLOCKS.register("gem_slab",
        () -> new SlabBlock(BlockBehaviour.Properties.ofFullCopy(GEM_BLOCK.get())));
```

Every block that should be obtainable needs: a BlockItem
(`ITEMS.registerSimpleBlockItem(BLOCK)`), a loot table entry, a mineable tag,
and usually a creative tab line. The datagen providers cover the middle two.

Datagen for the above:

```java
// ModBlockLootSubProvider.generate() — ore drop with fortune/silk-touch handling
add(ModBlocks.GEM_ORE.get(), b -> createOreDrop(b, ModItems.GEM.get()));

// ModBlockStateProvider.registerStatesAndModels()
stairsBlock(ModBlocks.GEM_STAIRS.get(), blockTexture(ModBlocks.GEM_BLOCK.get()));
slabBlock(ModBlocks.GEM_SLAB.get(), blockTexture(ModBlocks.GEM_BLOCK.get()),
        blockTexture(ModBlocks.GEM_BLOCK.get()));
itemModels().withExistingParent("gem_stairs", modLoc("block/gem_stairs"));
itemModels().withExistingParent("gem_slab", modLoc("block/gem_slab"));

// ModRecipeProvider — smelting
SimpleCookingRecipeBuilder.smelting(Ingredient.of(ModBlocks.GEM_ORE.get()),
        RecipeCategory.MISC, ModItems.GEM.get(), 0.7F, 200)
        .unlockedBy("has_gem_ore", has(ModBlocks.GEM_ORE.get()))
        .save(recipeOutput, "gem_from_smelting");
```

## Events — know your bus

- **Mod bus** (setup, registration): `@EventBusSubscriber(modid = MOD_ID, bus = EventBusSubscriber.Bus.MOD)` — `FMLCommonSetupEvent`, `GatherDataEvent`, `RegisterPayloadHandlersEvent`, `BuildCreativeModeTabContentsEvent`.
- **Game bus** (gameplay): `@EventBusSubscriber(modid = MOD_ID)` — `PlayerTickEvent.Post`, `BlockEvent.BreakEvent`, `LivingDeathEvent`, `ServerStartingEvent`, ...

Subscribing a gameplay event to the mod bus (or vice versa) crashes at
startup. When in doubt: registration/setup = MOD bus, everything that happens
during play = game bus.

```java
@EventBusSubscriber(modid = MyMod.MOD_ID)
public final class GameEvents {
    @SubscribeEvent
    public static void onBlockBreak(BlockEvent.BreakEvent event) {
        if (!event.getLevel().isClientSide() && event.getPlayer() != null) {
            // ...
        }
    }
}
```

## Networking (custom payloads)

```java
public record OpenGadgetPayload(int slot) implements CustomPacketPayload {
    public static final Type<OpenGadgetPayload> TYPE = new Type<>(MyMod.id("open_gadget"));
    public static final StreamCodec<ByteBuf, OpenGadgetPayload> STREAM_CODEC =
            ByteBufCodecs.VAR_INT.map(OpenGadgetPayload::new, OpenGadgetPayload::slot);

    @Override
    public Type<OpenGadgetPayload> type() {
        return TYPE;
    }
}

// MOD bus:
@SubscribeEvent
public static void onRegisterPayloads(RegisterPayloadHandlersEvent event) {
    PayloadRegistrar registrar = event.registrar("1");
    registrar.playToServer(OpenGadgetPayload.TYPE, OpenGadgetPayload.STREAM_CODEC,
            (payload, context) -> context.enqueueWork(() -> {
                ServerPlayer player = (ServerPlayer) context.player();
                // ...
            }));
}

// Send client -> server:
PacketDistributor.sendToServer(new OpenGadgetPayload(3));
// Send server -> a player (needs registrar.playToClient + handler):
PacketDistributor.sendToPlayer(serverPlayer, payload);
```

Multi-field payloads: `StreamCodec.composite(codecA, Payload::a, codecB, Payload::b, Payload::new)`.

## Sounds

```java
public static final DeferredRegister<SoundEvent> SOUNDS =
        DeferredRegister.create(Registries.SOUND_EVENT, MyMod.MOD_ID);
public static final Supplier<SoundEvent> GADGET_BEEP = SOUNDS.register("gadget_beep",
        () -> SoundEvent.createVariableRangeEvent(MyMod.id("gadget_beep")));
```

Also needs `assets/<modid>/sounds.json` (hand-written — no datagen provider)
and the `.ogg` under `assets/<modid>/sounds/`.

## Data components (1.20.5+ replacement for item NBT)

```java
public static final DeferredRegister.DataComponents COMPONENTS =
        DeferredRegister.createDataComponents(MyMod.MOD_ID);
public static final Supplier<DataComponentType<Integer>> CHARGE =
        COMPONENTS.registerComponentType("charge", b -> b
                .persistent(Codec.INT)
                .networkSynchronized(ByteBufCodecs.VAR_INT));

// use:
stack.set(ModComponents.CHARGE.get(), 5);
int charge = stack.getOrDefault(ModComponents.CHARGE.get(), 0);
```

## Registration rules (the crash-prevention list)

1. Registry names: lowercase `a-z0-9_` only. `Ruby Ore` → `ruby_ore`.
2. Every `DeferredRegister` must be `.register(modBus)`-ed in the mod
   constructor — a missed one fails silently until something references it.
3. Class-load order: `ModItems.EXAMPLE_BLOCK_ITEM` references `ModBlocks`, so
   never make `ModBlocks` reference `ModItems` back at class-init time.
4. Never call `.get()` on a DeferredHolder in a static initializer — only
   inside suppliers, events, or gameplay code (after registration).
5. `requiresCorrectToolForDrops()` without a `mineable/*` tag = block drops
   nothing, ever. The tag providers exist for a reason.
