export enum CHARACTER_CLASS {
  WARRIOR = "Warrior",
  ARCHER = "Archer",
  SORCERESS = "Sorceress",
  CLERIC = "Cleric",
  ACADEMIC = "Academic",
  KALI = "Kali",
  ASSASSIN = "Assassin",
  LANCEA = "Lancea",
  MACHINA = "Machina",
  VANDAR = "Vandar",
  ARTA = "Arta",
}

export enum CHARACTER_2NDJOB {
  SWORDSMAN = "Swordsman",
  MERCENARY = "Mercenary",
  AVENGER = "Avenger",
  KNIGHT = "Knight",
  BOWMASTER = "Bowmaster",
  ACROBAT = "Acrobat",
  HUNTER = "Hunter",
  FORCEUSER = "Force User",
  ELEMENTALLORD = "Elemental Lord",
  MARA = "Mara",
  PALADIN = "Paladin",
  PRIEST = "Priest",
  HERETIC = "Heretic",
  ENGINEER = "Engineer",
  ALCHEMIST = "Alchemist",
  MECHANIC = "Mechanic",
  SCREAMER = "Screamer",
  DANCER = "Dancer",
  ORACLE = "Oracle",
  CHASER = "Chaser",
  BRINGER = "Bringer",
  PHANTOM = "Phantom",
  PIERCER = "Piercer",
  KNIGHTESS = "Knightess",
  PLAGA = "Plaga",
  PATRONA = "Patrona",
  LAUNCHER = "Launcher",
  BEASTIA = "Beastia",
  TREASUREHUNTER = "Treasure Hunter",
  WANDERER = "Wanderer",
  ASCENDANT = "Ascendant",
  ARTIST = "Artist",
}

export enum SKILL_SLOT {
  MASTERY3 = "Class Mastery 3",
  ULTIMATE1 = "1st Ultimate Skill",
  EX50 = "2nd Lv.50 EX Original Skill",
  SECONDARY = "Secondary Skill",
  MAIN = "Main Skill",
}

export enum SKILL_JADE {
  DREAMY = "Dreamy",
  BLOODMOON = "Blood Moon",
  VERDURE = "Verdure",
}

export enum RUNE_SHAPE {
  TRIA = "Triangular",
  CIRCU = "Circular",
  RECTA = "Rectangular",
  TRAPE = "Trapezoid",
}

export enum RUNE_GRADE {
  UNIQ = "Unique",
  LEGN = "Legend",
  ANC = "Ancient",
}

export enum RUNE_STAT_TYPE {
  SKILL = "skill",
  STAT = "status",
}

export enum ITEM_RARITY {
  CRAFT = "Craft",
  NORMAL = "Normal",
  MAGIC = "Magic",
  RARE = "Rare",
  EPIC = "Epic",
  UNIQUE = "Unique",
  LEGEND = "Legend",
  ANCIENT = "Ancient",
}

export enum LUNAR_FRAGMENT_TYPE {
  HOLY = "Holy",
  CRYSTAL = "Crystal",
  BURNING = "Burning",
  PITCH = "Pitch",
  TAILWIND = "Tailwind",
  ARDENT = "Ardent",
}

export enum EQUIPMENT {
  HELM = "Helm",
  UPPER = "Upper",
  LOWER = "Lower",
  GLOVE = "Glove",
  SHOES = "Shoes",
  MAIN_WEAPON = "Main Weapon",
  SECOND_WEAPON = "Second Weapon",
  NECKLACE = "Necklace",
  EARRING = "Earring",
  RING1 = "Ring 1",
  RING2 = "Ring 2",
  WING = "Wing",
  TAIL = "Tail",
  DECAL = "Decal",
}

export enum LUNAR_JADE_TYPE {
  ATT = "Attack",
  DEF = "Defense",
}

export enum CONVERSION_TYPE {
  HELM = "Helm",
  UPPER = "Upper",
  LOWER = "Lower",
  GLOVE = "Glove",
  SHOES = "Shoes",
  MAIN_WEAPON = "Main Weapon",
  SECOND_WEAPON = "Second Weapon",
  NECKLACE = "Necklace",
  EARRING = "Earring",
  RING = "Ring",
  WING = "Wing",
  TAIL = "Tail",
  DECAL = "Decal",
}

export enum BESTIE_TYPE {
  MNT = "Mount",
  SPT = "Spirit",
}

export enum COLLAPSE_JADE_TYPE {
  ATT = "Attack",
  DEF = "Defense",
}

// Lunar Jade's equipment rarities, in order; rateValue ranks them.
export interface EquipmentCraftOption {
  value: ITEM_RARITY;
  label: ITEM_RARITY;
  rateValue: number;
}

export const equipmentCraftOpt: EquipmentCraftOption[] = [
  {
    value: ITEM_RARITY.CRAFT,
    label: ITEM_RARITY.CRAFT,
    rateValue: 1,
  },
  {
    value: ITEM_RARITY.NORMAL,
    label: ITEM_RARITY.NORMAL,
    rateValue: 2,
  },
  {
    value: ITEM_RARITY.MAGIC,
    label: ITEM_RARITY.MAGIC,
    rateValue: 3,
  },
  {
    value: ITEM_RARITY.RARE,
    label: ITEM_RARITY.RARE,
    rateValue: 4,
  },
  {
    value: ITEM_RARITY.EPIC,
    label: ITEM_RARITY.EPIC,
    rateValue: 5,
  },
  {
    value: ITEM_RARITY.UNIQUE,
    label: ITEM_RARITY.UNIQUE,
    rateValue: 6,
  },
  {
    value: ITEM_RARITY.LEGEND,
    label: ITEM_RARITY.LEGEND,
    rateValue: 7,
  },
  {
    value: ITEM_RARITY.ANCIENT,
    label: ITEM_RARITY.ANCIENT,
    rateValue: 8,
  },
];
