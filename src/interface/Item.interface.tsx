import { LUNAR_FRAGMENT_TYPE_COLOR } from "../constants/InGame.color.constants";
import {
  EQUIPMENT,
  ITEM_RARITY,
  LUNAR_FRAGMENT_TYPE,
  LUNAR_JADE_TYPE,
  RUNE_GRADE,
  RUNE_SHAPE,
  RUNE_STAT_TYPE,
  SKILL_JADE,
} from "../constants/InGame.constants";

export interface SkillJade {
  name: SKILL_JADE;
  level: number;
}

export interface RuneStat {
  runeType: RUNE_STAT_TYPE;
  runeValue: number;
  runeDesc: string;
  isDefault: boolean;
}

export interface Rune {
  shape: RUNE_SHAPE;
  rarity: RUNE_GRADE;
  runeStat: RuneStat[];
}

export interface LunarJadeCraftAmount {
  rarity: ITEM_RARITY;
  quantity: number;
  quantityHg: number;
  stigmata: number;
  gold: number;
  tigerIntactOrb: number;
  concentratedDimensionalEnergy: number;
}

export interface TigerIntactOrbCraftMats {
  tigerIntactOrb: number;
  gold: number;
}
export interface ConcentratedDimensionalEnergyCraftMats {
  tigerIntactOrb: number;
  dimensionalEnergy: number;
  gold: number;
}

export interface LunarFragmentData {
  type: LUNAR_FRAGMENT_TYPE;
  color: LUNAR_FRAGMENT_TYPE_COLOR;
}

export interface LunarFragment {
  holy: LunarFragmentData;
  crystal: LunarFragmentData;
  burning: LunarFragmentData;
  pitch: LunarFragmentData;
  tailwind: LunarFragmentData;
  ardent: LunarFragmentData;
}
export interface LunarJadeCraftMaterial {
  equipmentType: EQUIPMENT;
  lunarFragment: Array<LunarFragmentData>;
}
export interface LunarJadeEnhanceMaterial {
  jadeType: LUNAR_JADE_TYPE;
  lunarFragment: Array<LunarFragmentData>;
}

export interface AncientArmorCraftMaterial {
  encLevel: number;
  eqTypeFragment: number;
  ancKnowledge: number;
  ancInsignia: number;
  gold: number;
}

export interface SkillJadeEnhanceMaterial {
  encLevel: number;
  lowerFragment: number;
  higherFragment: number;
  gold: number;
}

export interface ErosionConquerorJadeMaterial {
  encLevel: number;
  erosionFragment: number;
  goldLotusCrown: number;
  gold: number;
}
export interface ErosionConquerorT2Material {
  encLevel: number;
  concentratedFragment: number;
  goldLotusCrown: number;
  gold: number;
  successRate?: number; // %, only where the patch note states one
}
export interface NamedEODMaterial {
  encLevel: number;
  guideStar: number;
  twilightEssence: number;
  gold: number;
}

export interface KilosArmorCraftMaterial {
  encLevel: number;
  eqTypeFragment: number;
  joySorrow: number;
  joySorrowHG: number;
  threadIntelect: number;
  gold: number;
}

export interface AncientGoddesHeraRequiredItem {
  encLevel: number;
  ab: number;
  abFrag: number;
}
export interface AncientGoddesHeraDisassemblyItem {
  encLevel: number;
  abFrag: number;
}

// One crafting attempt of a Golden Enhancement Heraldry level. `special` is
// the type-specific 4th material (Hand Mushroom, Demon Bone Bell, ...), 0 for
// Bear/Wind/Intellect/Vitality which have none.
export interface GoldenHeraldryCraftMats {
  encLevel: string;
  gold: number;
  prevHeraldry: number;
  foundationStone: number;
  weaponCrystal: number;
  armorCrystal: number;
  special: number;
}

export interface BlackDragonTalismanCraftMaterial {
  rarity: ITEM_RARITY;
  bdMemories: number;
  fragment: number;
  garnet: number;
  essence: number;
  gold: number;
  craftable: boolean;
}

export interface EternalWorldTalismanMats {
  encLevel: number;
  apparition: number;
  gold: number;
}
export interface EternalPainTalismanMats {
  encLevel: number;
  apparition: number;
  vortex: number;
  gold: number;
}

export interface ParadoxTalismanEnhanceMats {
  encLevel: number;
  successRatePercent: number;
  dropLevel: number;
  manaEgg: number;
  afterimageRecord: number;
  gold: number;
}

export interface LunarJadeEnhancementMats {
  encLevel: number;
  stigmata: number;
  crystal: number; // att
  remains: number; // def
  gold: number;
  hgFragment: number;
}

export interface BoneDragonEqEnhanceMaterial {
  encLevel: string;
  boneFragment: number;
  garnet: number;
  essence: number;
  gold: number;
  jelly?: number;
  successRatePercent: number;
  breakNoJellyPercent: number;
  enhanceFailDeduction?: number;
}

export interface GoldDragonEqEnhanceMaterial {
  encLevel: string;
  scalePowder: number;
  platePowder: number;
  jewelFragment: number;
  gold: number;
  jelly?: number;
  successRatePercent: number;
  breakNoJellyPercent: number;
  enhanceFailDeduction?: number;
}

export interface EmpressDragonEqEnhanceMaterial {
  encLevel: string;
  violetGem: number;
  dimVestige: number;
  gold: number;
  jelly?: number;
  successRatePercent: number;
}

export interface BestieGrowthMaterial {
  encLevel: string;
  faded: number;
  shining: number;
  unbeatable: number;
}

export interface BestieP2GrowthMaterial {
  encLevel: string;
  brilliant: number;
  unbeatable: number;
}

export interface IonaEqEnhanceMaterial {
  encLevel: string;
  whiteCore: number;
  // Only on the Iona +15 -> White Dragon +15 evolution step.
  frigidWhiteDragonFragment?: number;
  successRatePercent: number;
}

export interface RubinartEqEnhanceMaterial {
  encLevel: string;
  crimsonCore: number;
  successRatePercent: number;
}

export interface SpunGoldEqEnhanceMaterial {
  encLevel: string;
  shatteredCrystal: number;
  foundationStone: number;
  dimVestige: number;
  dimEnergy?: number; // Collapsed Dimension Energy, Tier 2 only
  gold: number;
}

export interface CollapseJadeCraftEnhanceMaterial {
  encLevel: string;
  collapseFragment: number;
  foundationStone: number;
  dimVestige: number;
  gold: number;
}

export interface DeeplyVariantJadeEnhanceMaterial {
  encLevel: number;
  deepRootedLonging: number;
  twistedRoot?: number;
  gold: number;
  successRatePercent?: number;
}

export interface GoldDragonJadeEnhanceMaterial {
  encLevel: number;
  gold: number;
  goldenMemory: number;
  fadedMemory: number;
  successRatePercent: number;
  breakRatePercent: number;
}

// One crafting step of a brooch upgrade chain (e.g. "Rare Lv.3" is the
// step that produces Rare Lv.3 from Rare Lv.2). The previous brooch itself
// is implied and not listed; materials a brooch line doesn't use are omitted.
export interface BroochCraftMaterial {
  encLevel: string;
  rarity: string;
  remains?: number;
  potentialShard?: number;
  luckyStone?: number;
  liberationFragment?: number;
  rippleStone?: number;
  shieldFragment?: number;
  wandOfJudgement?: number;
  terramaiPower?: number;
  gold?: number;
}
