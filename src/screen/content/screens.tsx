// Every screen is loaded on demand, so the first visit only downloads the
// screen it opens instead of all of them. See lazyScreen for why this
// isn't plain React.lazy.
import { lazyScreen } from "../../utils/lazyScreen";
// General is the default first screen, so it ships with the app instead of
// costing a second round trip before anything shows.
import GeneralContent from "./main/GeneralContent";

export const AncientEqContent = lazyScreen(() => import("./equipment/AncientEqContent"));
export const AncientHeraldryContent = lazyScreen(() => import("./heraldry/AncientHeraldryContent"));
export const GoldenHeraldryContent = lazyScreen(() => import("./heraldry/GoldenHeraldryContent"));
export const BlackDragonTalismanContent = lazyScreen(() => import("./talisman/BlackDragonTalismanContent"));
export const ErosionJadeContent = lazyScreen(() => import("./jade/ErosionJadeContent"));
export const ExternalTalismanContent = lazyScreen(() => import("./talisman/EternalTalismanContent"));
export const ParadoxTalismanContent = lazyScreen(() => import("./talisman/ParadoxTalismanContent"));
export const CompareEqContent = lazyScreen(() => import("./main/CompareEqContent"));
export const CharacterContent = lazyScreen(() => import("./main/CharacterContent"));
export const TaskContent = lazyScreen(() => import("./main/TaskContent"));
export const TodoContent = lazyScreen(() => import("./main/TodoContent"));
export const CharacterIdContent = lazyScreen(() => import("./main/CharacterIdContent"));
export const KilosEqContent = lazyScreen(() => import("./equipment/KilosEqContent"));
export const LunarJadeCalculatorContent = lazyScreen(() => import("./jade/LunarJadeCalculatorContent"));
export const NamedEODEqContent = lazyScreen(() => import("./equipment/NamedEODEqContent"));
export const SettingContent = lazyScreen(() => import("./utility/SettingContent"));
export const SkillJadeContent = lazyScreen(() => import("./jade/SkillJadeContent"));
export const ConversionContent = lazyScreen(() => import("./misc/ConversionContent"));
export const BoneDragonEqContent = lazyScreen(() => import("./equipment/BoneDragonEqContent"));
export const GoldDragonEqContent = lazyScreen(() => import("./equipment/GoldDragonEqContent"));
export const EmpressDragonEqContent = lazyScreen(() => import("./equipment/EmpressDragonEqContent"));
export const BestieContent = lazyScreen(() => import("./misc/BestieContent"));
export const IonaAccContent = lazyScreen(() => import("./equipment/IonaAccContent"));
export const RubinartAccContent = lazyScreen(() => import("./equipment/RubinartAccContent"));
export const SpunGoldEqContent = lazyScreen(() => import("./equipment/SpunGoldEqContent"));
export const CollapseJadeContent = lazyScreen(() => import("./jade/CollapseJadeContent"));
export const StageAoTContent = lazyScreen(() => import("./stage/StageAoTContent"));
export const StageFissionMazeContent = lazyScreen(() => import("./stage/StageFissionMazeContent"));
export const StageNSTGContent = lazyScreen(() => import("./stage/StageNSTGContent"));
export const DeeplyVarJadeContent = lazyScreen(() => import("./jade/DeeplyVarJadeContent"));
export const GoldDragonJadeContent = lazyScreen(() => import("./jade/GoldDragonJadeContent"));
export const BroochContent = lazyScreen(() => import("./brooch/BroochContent"));
export const ParadoxEquipmentContent = lazyScreen(() => import("./paradox/ParadoxEquipmentContent"));
export const ParadoxSkillJadeContent = lazyScreen(() => import("./paradox/ParadoxSkillJadeContent"));
export const ParadoxShopContent = lazyScreen(() => import("./paradox/ParadoxShopContent"));

export { GeneralContent };

const ALL_SCREENS = [
  AncientEqContent,
  AncientHeraldryContent,
  GoldenHeraldryContent,
  BlackDragonTalismanContent,
  ErosionJadeContent,
  ExternalTalismanContent,
  ParadoxTalismanContent,
  CompareEqContent,
  CharacterContent,
  TaskContent,
  TodoContent,
  CharacterIdContent,
  KilosEqContent,
  LunarJadeCalculatorContent,
  NamedEODEqContent,
  SettingContent,
  SkillJadeContent,
  ConversionContent,
  BoneDragonEqContent,
  GoldDragonEqContent,
  EmpressDragonEqContent,
  BestieContent,
  IonaAccContent,
  RubinartAccContent,
  SpunGoldEqContent,
  CollapseJadeContent,
  StageAoTContent,
  StageFissionMazeContent,
  StageNSTGContent,
  DeeplyVarJadeContent,
  GoldDragonJadeContent,
  BroochContent,
  ParadoxEquipmentContent,
  ParadoxSkillJadeContent,
  ParadoxShopContent,
];

// Tests call this once so screens render synchronously, as before.
export const preloadAllScreens = () =>
  Promise.all(ALL_SCREENS.map((screen) => screen.preload()));
