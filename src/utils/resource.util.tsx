import { TAB_KEY } from "../constants/Common.constants";
import { EQUIPMENT } from "../constants/InGame.constants";
import {
  conversionDecalStats,
  conversionEarringStats,
  conversionGloveStats,
  conversionHelmStats,
  conversionLowerStats,
  conversionMainStats,
  conversionNecklaceStats,
  conversionRingStats,
  conversionSecondStats,
  conversionShoesStats,
  conversionTailStats,
  conversionUpperStats,
  conversionWingStats,
} from "../data/misc/ConversionCalculatorData";
import { IonaEarringEnhancementStatsTable, IonaNecklaceEnhancementStatsTable, IonaRingEnhancementStatsTable } from "../data/equipment/IonaAccData";
import {
  RubinartEarringEnhancementStatsTable,
  RubinartNecklaceEnhancementStatsTable,
  RubinartRingEnhancementStatsTable,
} from "../data/equipment/RubinartAccData";
import {
  BoneDragonStatsGlovesTable,
  BoneDragonStatsHelmTable,
  BoneDragonStatsLowerTable,
  BoneDragonStatsMainTable,
  BoneDragonStatsSecondTable,
  BoneDragonStatsShoesTable,
  BoneDragonStatsUpperTable,
} from "../data/equipment/BoneDragonEqData";
import {
  GoldDragonStatsGlovesTable,
  GoldDragonStatsHelmTable,
  GoldDragonStatsLowerTable,
  GoldDragonStatsMainTable,
  GoldDragonStatsSecondTable,
  GoldDragonStatsShoesTable,
  GoldDragonStatsUpperTable,
} from "../data/equipment/GoldDragonEqData";
import {
  SpunGoldStatsGlovesTable,
  SpunGoldStatsHelmTable,
  SpunGoldStatsLowerTable,
  SpunGoldStatsMainTable,
  SpunGoldStatsSecondTable,
  SpunGoldStatsShoesTable,
  SpunGoldStatsUpperTable,
  SpunGoldT2StatsGlovesTable,
  SpunGoldT2StatsHelmTable,
  SpunGoldT2StatsLowerTable,
  SpunGoldT2StatsMainTable,
  SpunGoldT2StatsSecondTable,
  SpunGoldT2StatsShoesTable,
  SpunGoldT2StatsUpperTable,
} from "../data/equipment/SpunGoldEqData";
import {
  NamedEODMainStatTable,
  NamedEODSecondStatTable,
} from "../data/equipment/NamedEODData";
import { getParadoxGradeStats } from "../data/paradox/ParadoxEquipmentData";
import { CommonItemStats } from "../interface/ItemStat.interface";

export const getConveRscTable = (equipment: EQUIPMENT): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.HELM:
      return conversionHelmStats;
    case EQUIPMENT.UPPER:
      return conversionUpperStats;
    case EQUIPMENT.LOWER:
      return conversionLowerStats;
    case EQUIPMENT.GLOVE:
      return conversionGloveStats;
    case EQUIPMENT.SHOES:
      return conversionShoesStats;

    case EQUIPMENT.MAIN_WEAPON:
      return conversionMainStats;
    case EQUIPMENT.SECOND_WEAPON:
      return conversionSecondStats;

    case EQUIPMENT.NECKLACE:
      return conversionNecklaceStats;
    case EQUIPMENT.EARRING:
      return conversionEarringStats;
    case EQUIPMENT.RING1:
    case EQUIPMENT.RING2:
      return conversionRingStats;

    case EQUIPMENT.WING:
      return conversionWingStats;
    case EQUIPMENT.TAIL:
      return conversionTailStats;
    case EQUIPMENT.DECAL:
      return conversionDecalStats;

    default:
      return [];
  }
};

export const getIonaRscTable = (equipment: EQUIPMENT): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.RING1:
    case EQUIPMENT.RING2:
      return IonaRingEnhancementStatsTable;

    case EQUIPMENT.EARRING:
      return IonaEarringEnhancementStatsTable;

    case EQUIPMENT.NECKLACE:
      return IonaNecklaceEnhancementStatsTable;

    default:
      return [];
  }
};

export const getRubinartRscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.RING1:
    case EQUIPMENT.RING2:
      return RubinartRingEnhancementStatsTable;

    case EQUIPMENT.EARRING:
      return RubinartEarringEnhancementStatsTable;

    case EQUIPMENT.NECKLACE:
      return RubinartNecklaceEnhancementStatsTable;

    default:
      return [];
  }
};

export const getBoneDragonRscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.HELM:
      return BoneDragonStatsHelmTable;
    case EQUIPMENT.UPPER:
      return BoneDragonStatsUpperTable;
    case EQUIPMENT.LOWER:
      return BoneDragonStatsLowerTable;
    case EQUIPMENT.GLOVE:
      return BoneDragonStatsGlovesTable;
    case EQUIPMENT.SHOES:
      return BoneDragonStatsShoesTable;
    case EQUIPMENT.MAIN_WEAPON:
      return BoneDragonStatsMainTable;
    case EQUIPMENT.SECOND_WEAPON:
      return BoneDragonStatsSecondTable;

    default:
      return [];
  }
};

export const getGoldDragonRscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.HELM:
      return GoldDragonStatsHelmTable;
    case EQUIPMENT.UPPER:
      return GoldDragonStatsUpperTable;
    case EQUIPMENT.LOWER:
      return GoldDragonStatsLowerTable;
    case EQUIPMENT.GLOVE:
      return GoldDragonStatsGlovesTable;
    case EQUIPMENT.SHOES:
      return GoldDragonStatsShoesTable;
    case EQUIPMENT.MAIN_WEAPON:
      return GoldDragonStatsMainTable;
    case EQUIPMENT.SECOND_WEAPON:
      return GoldDragonStatsSecondTable;

    default:
      return [];
  }
};

export const getSpunGoldRscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.HELM:
      return SpunGoldStatsHelmTable;
    case EQUIPMENT.UPPER:
      return SpunGoldStatsUpperTable;
    case EQUIPMENT.LOWER:
      return SpunGoldStatsLowerTable;
    case EQUIPMENT.GLOVE:
      return SpunGoldStatsGlovesTable;
    case EQUIPMENT.SHOES:
      return SpunGoldStatsShoesTable;
    case EQUIPMENT.MAIN_WEAPON:
      return SpunGoldStatsMainTable;
    case EQUIPMENT.SECOND_WEAPON:
      return SpunGoldStatsSecondTable;

    default:
      return [];
  }
};

// Spun Gold Tier 2 (+0 to +5). Only the Spun Gold screen uses it; the
// Compare screen stays on Tier 1.
export const getSpunGoldT2RscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.HELM:
      return SpunGoldT2StatsHelmTable;
    case EQUIPMENT.UPPER:
      return SpunGoldT2StatsUpperTable;
    case EQUIPMENT.LOWER:
      return SpunGoldT2StatsLowerTable;
    case EQUIPMENT.GLOVE:
      return SpunGoldT2StatsGlovesTable;
    case EQUIPMENT.SHOES:
      return SpunGoldT2StatsShoesTable;
    case EQUIPMENT.MAIN_WEAPON:
      return SpunGoldT2StatsMainTable;
    case EQUIPMENT.SECOND_WEAPON:
      return SpunGoldT2StatsSecondTable;

    default:
      return [];
  }
};

export const getNamedEODRscTable = (
  equipment: EQUIPMENT
): CommonItemStats[] => {
  switch (equipment) {
    case EQUIPMENT.MAIN_WEAPON:
      return NamedEODMainStatTable;
    case EQUIPMENT.SECOND_WEAPON:
      return NamedEODSecondStatTable;

    default:
      return [];
  }
};

export const getResource = (menu: string, equipment: EQUIPMENT) => {
  switch (menu) {
    case TAB_KEY.miscConversion:
      return getConveRscTable(equipment);

    case TAB_KEY.eqIonaAcc:
      return getIonaRscTable(equipment);

    case TAB_KEY.eqRubinartAcc:
      return getRubinartRscTable(equipment);

    case TAB_KEY.eqBoneDragon:
      return getBoneDragonRscTable(equipment);

    case TAB_KEY.eqGoldDragon:
      return getGoldDragonRscTable(equipment);

    case TAB_KEY.eqSpunGold:
      return getSpunGoldRscTable(equipment);

    case TAB_KEY.eqNamedEOD:
      return getNamedEODRscTable(equipment);

    // One row per grade (Normal..Unique): only the +0 stats are published.
    case TAB_KEY.paradoxEquipment:
      return getParadoxGradeStats(equipment);

    default:
      return [];
  }
};
