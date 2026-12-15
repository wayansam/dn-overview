import { SideBarGroupTab } from "../interface/Common.interface";
import { LunarFragmentData } from "../interface/Item.interface";
import {
  columnCommonItemDesc,
  CommonItemStats,
} from "../interface/ItemStat.interface";

export const TAB_KEY = {
  mainGeneral: "General",
  mainId: "ID",
  mainCharacter: "Character",
  mainTask: "Task",
  mainTodo: "Todo",
  mainCompare: "Compare Equipment",
  setting: "Setting",
  stageNSTG: "Night Shadow Training Ground",
  stageArcOfTranscen: "Ark of Transcendence",
  stageFissionMaze: "Fission Maze",
  eqAncient: "Ancient",
  eqKilos: "Kilos",
  eqNamedEOD: "Named EOD",
  eqBoneDragon: "Bone Dragon",
  eqGoldDragon: "Gold Dragon",
  eqEmpressDragon: "Empress Dragon",
  eqIonaAcc: "Iona Accessories",
  eqRubinartAcc: "Rubinart Accessories",
  eqSpunGold: "Spun Gold",
  jadeLunar: "Lunar Jade",
  jadeSkill: "Skill Jade",
  jadeErosion: "Erosion Jade",
  jadeCollapse: "Collapse Jade",
  jadeDeepVariant: "Deeply Rooted Variant Jade",
  jadeGoldDragon: "Gold Dragon's Jade",
  heraldryAncientGoddes: "Ancients' Goddess",
  heraldryGolden: "Golden Enhancement",
  talismanBlackDragon: "Black Dragon's",
  talismanEternal: "Eternal",
  talismanParadox: "Paradox",
  broochVelskud: "Velskud's Dimensional Brooch",
  broochNerwin: "Otherworldly Nerwin Brooch",
  broochTerramai: "Terramai Brooch of Faith",
  paradoxEquipment: "Paradox Equipment",
  paradoxSkillJade: "Paradox Skill Dragon Jade",
  paradoxShop: "Paradox Shop",
  miscConversion: "Conversion",
  miscBestie: "Bestie",
};

export const TAB_GROUP_LIST: SideBarGroupTab[] = [
  {
    key: "MAIN",
    name: "Main",
    children: [
      {
        key: TAB_KEY.mainGeneral,
        name: TAB_KEY.mainGeneral,
      },
      {
        key: TAB_KEY.mainId,
        name: TAB_KEY.mainId,
      },
      {
        key: TAB_KEY.mainCharacter,
        name: TAB_KEY.mainCharacter,
      },
      {
        key: TAB_KEY.mainTask,
        name: TAB_KEY.mainTask,
      },
      {
        key: TAB_KEY.mainTodo,
        name: TAB_KEY.mainTodo,
      },
      {
        key: TAB_KEY.mainCompare,
        name: TAB_KEY.mainCompare,
      },
    ],
  },
  {
    key: "STAGE",
    name: "Stage",
    children: [
      {
        key: TAB_KEY.stageFissionMaze,
        name: TAB_KEY.stageFissionMaze,
      },
      {
        key: TAB_KEY.stageNSTG,
        name: TAB_KEY.stageNSTG,
      },
      {
        key: TAB_KEY.stageArcOfTranscen,
        name: TAB_KEY.stageArcOfTranscen,
      },
    ],
  },
  {
    key: "EQUIPMENT",
    name: "Equipment",
    children: [
      {
        key: TAB_KEY.eqAncient,
        name: TAB_KEY.eqAncient,
      },
      {
        key: TAB_KEY.eqKilos,
        name: TAB_KEY.eqKilos,
      },
      {
        key: TAB_KEY.eqNamedEOD,
        name: TAB_KEY.eqNamedEOD,
      },
      {
        key: TAB_KEY.eqBoneDragon,
        name: TAB_KEY.eqBoneDragon,
      },
      {
        key: TAB_KEY.eqIonaAcc,
        name: TAB_KEY.eqIonaAcc,
      },
      {
        key: TAB_KEY.eqRubinartAcc,
        name: TAB_KEY.eqRubinartAcc,
      },
      {
        key: TAB_KEY.eqSpunGold,
        name: TAB_KEY.eqSpunGold,
      },
      {
        key: TAB_KEY.eqGoldDragon,
        name: TAB_KEY.eqGoldDragon,
      },
      {
        key: TAB_KEY.eqEmpressDragon,
        name: TAB_KEY.eqEmpressDragon,
      },
    ],
  },
  {
    key: "JADE",
    name: "Jade",
    children: [
      {
        key: TAB_KEY.jadeLunar,
        name: TAB_KEY.jadeLunar,
      },
      {
        key: TAB_KEY.jadeSkill,
        name: TAB_KEY.jadeSkill,
      },
      {
        key: TAB_KEY.jadeErosion,
        name: TAB_KEY.jadeErosion,
      },
      {
        key: TAB_KEY.jadeCollapse,
        name: TAB_KEY.jadeCollapse,
      },
      {
        key: TAB_KEY.jadeDeepVariant,
        name: TAB_KEY.jadeDeepVariant,
      },
      {
        key: TAB_KEY.jadeGoldDragon,
        name: TAB_KEY.jadeGoldDragon,
      },
    ],
  },
  {
    key: "HERALDRY",
    name: "Heraldry",
    children: [
      {
        key: TAB_KEY.heraldryAncientGoddes,
        name: TAB_KEY.heraldryAncientGoddes,
      },
      {
        key: TAB_KEY.heraldryGolden,
        name: TAB_KEY.heraldryGolden,
      },
    ],
  },
  {
    key: "TALISMAN",
    name: "Talisman",
    children: [
      {
        key: TAB_KEY.talismanBlackDragon,
        name: TAB_KEY.talismanBlackDragon,
      },
      {
        key: TAB_KEY.talismanEternal,
        name: TAB_KEY.talismanEternal,
      },
      {
        key: TAB_KEY.talismanParadox,
        name: TAB_KEY.talismanParadox,
      },
    ],
  },
  {
    key: "BROOCH",
    name: "Brooch",
    children: [
      {
        key: TAB_KEY.broochVelskud,
        name: TAB_KEY.broochVelskud,
      },
      {
        key: TAB_KEY.broochNerwin,
        name: TAB_KEY.broochNerwin,
      },
      {
        key: TAB_KEY.broochTerramai,
        name: TAB_KEY.broochTerramai,
      },
    ],
  },
  {
    key: "PARADOX",
    name: "Paradox Warrior",
    children: [
      {
        key: TAB_KEY.paradoxEquipment,
        name: TAB_KEY.paradoxEquipment,
      },
      {
        key: TAB_KEY.paradoxSkillJade,
        name: TAB_KEY.paradoxSkillJade,
      },
      {
        key: TAB_KEY.paradoxShop,
        name: TAB_KEY.paradoxShop,
      },
    ],
  },
  {
    key: "MISC",
    name: "Misc.",
    children: [
      {
        key: TAB_KEY.miscConversion,
        name: TAB_KEY.miscConversion,
      },
      {
        key: TAB_KEY.miscBestie,
        name: TAB_KEY.miscBestie,
      },
    ],
  },
  {
    key: "UTILITY",
    name: "Utility",
    children: [
      {
        key: TAB_KEY.setting,
        name: TAB_KEY.setting,
      },
    ],
  },
];

export interface TableResource {
  mats: string;
  amount: number;
  customLabel?: {
    lunarStyle?: LunarFragmentData;
  };
}

export const EmptyCommonnStat: CommonItemStats = {
  encLevel: "0",
  phyMagAtk: 0,
  phyMagAtkMin: 0,
  phyMagAtkMax: 0,
  phyMagAtkPercent: 0,
  attAtkPercent: 0,

  crt: 0,
  crtPercent: 0,
  cdm: 0,
  cdmPercent: 0,
  fd: 0,

  str: 0,
  agi: 0,
  int: 0,
  vit: 0,
  strPercent: 0,
  agiPercent: 0,
  intPercent: 0,
  vitPercent: 0,

  def: 0,
  magdef: 0,
  defPercent: 0,
  magdefPercent: 0,

  hp: 0,
  hpPercent: 0,
  moveSpeedPercent: 0,
  moveSpeedPercentTown: 0,
  hsSkillPercent: 0,
};

export const EmptyCommonStatDesc: columnCommonItemDesc = {
  phyMagAtkDesc: { long: "", short: "" },
  phyMagAtkMinDesc: { long: "", short: "" },
  phyMagAtkMaxDesc: { long: "", short: "" },
  phyMagAtkPercentDesc: { long: "", short: "" },
  attAtkPercentDesc: { long: "", short: "" },
  crtDesc: { long: "", short: "" },
  crtPercentDesc: { long: "", short: "" },
  cdmDesc: { long: "", short: "" },
  cdmPercentDesc: { long: "", short: "" },
  fdDesc: { long: "", short: "" },
  strDesc: { long: "", short: "" },
  agiDesc: { long: "", short: "" },
  intDesc: { long: "", short: "" },
  vitDesc: { long: "", short: "" },
  strPercentDesc: { long: "", short: "" },
  agiPercentDesc: { long: "", short: "" },
  intPercentDesc: { long: "", short: "" },
  vitPercentDesc: { long: "", short: "" },
  defDesc: { long: "", short: "" },
  magdefDesc: { long: "", short: "" },
  defPercentDesc: { long: "", short: "" },
  magdefPercentDesc: { long: "", short: "" },
  hpDesc: { long: "", short: "" },
  hpPercentDesc: { long: "", short: "" },
  moveSpeedPercentDesc: { long: "", short: "" },
  moveSpeedPercentTownDesc: { long: "", short: "" },
  hsSkillPercentDesc: { long: "", short: "" },
  encLevelDesc: {
    long: "",
    short: "",
  },
};
