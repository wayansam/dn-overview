import {
  ExperimentTwoTone,
  LoadingOutlined,
  QuestionCircleOutlined,
  SmileOutlined,
} from "@ant-design/icons";
import {
  Col,
  Drawer,
  FloatButton,
  Grid,
  Image,
  notification,
  Row,
  theme,
  Typography,
} from "antd";
import { useEffect, useMemo, useState } from "react";
import { TAB_KEY } from "../../constants/Common.constants";
import { useAppSelector } from "../../hooks";
import AncientEqContent from "./equipment/AncientEqContent";
import AncientHeraldryContent from "./heraldry/AncientHeraldryContent";
import GoldenHeraldryContent from "./heraldry/GoldenHeraldryContent";
import BlackDragonTalismanContent from "./talisman/BlackDragonTalismanContent";
import DrawerContent from "./DrawerContent";
import ErosionJadeContent from "./jade/ErosionJadeContent";
import ExternalTalismanContent from "./talisman/EternalTalismanContent";
import ParadoxTalismanContent from "./talisman/ParadoxTalismanContent";
import GeneralContent from "./main/GeneralContent";
import CompareEqContent from "./main/CompareEqContent";
import CharacterContent from "./main/CharacterContent";
import TaskContent from "./main/TaskContent";
import TodoContent from "./main/TodoContent";
import CharacterIdContent from "./main/CharacterIdContent";
import KilosEqContent from "./equipment/KilosEqContent";
import LunarJadeCalculatorContent from "./jade/LunarJadeCalculatorContent";
import NamedEODEqContent from "./equipment/NamedEODEqContent";
import SettingContent from "./utility/SettingContent";
import SkillJadeContent from "./jade/SkillJadeContent";
import ConversionContent from "./misc/ConversionContent";
import BoneDragonEqContent from "./equipment/BoneDragonEqContent";
import GoldDragonEqContent from "./equipment/GoldDragonEqContent";
import BestieContent from "./misc/BestieContent";
import IonaAccContent from "./equipment/IonaAccContent";
import RubinartAccContent from "./equipment/RubinartAccContent";
import SpunGoldEqContent from "./equipment/SpunGoldEqContent";
import CollapseJadeContent from "./jade/CollapseJadeContent";
import StageAoTContent from "./stage/StageAoTContent";
import StageFissionMazeContent from "./stage/StageFissionMazeContent";
import StageNSTGContent from "./stage/StageNSTGContent";
import DeeplyVarJadeContent from "./jade/DeeplyVarJadeContent";
import GoldDragonJadeContent from "./jade/GoldDragonJadeContent";
import BroochContent from "./brooch/BroochContent";
import ParadoxEquipmentContent from "./paradox/ParadoxEquipmentContent";
import ParadoxSkillJadeContent from "./paradox/ParadoxSkillJadeContent";
import ParadoxShopContent from "./paradox/ParadoxShopContent";

const { useBreakpoint } = Grid;
const { Text } = Typography;

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
  }
}

const MainContent = () => {
  const {
    token: { colorBgContainer },
  } = theme.useToken();
  const [api, contextHolder] = notification.useNotification();

  const selectedSideBar = useAppSelector(
    (state) => state.UIState.selectedSideBar
  );
  const isImgEnabled = useAppSelector((state) => state.UIState.isImgEnabled);
  const imgData = useAppSelector((state) => state.UIState.imgData);

  const [open, setOpen] = useState(false);
  const screens = useBreakpoint();
  const isShowingImg = !!(isImgEnabled && imgData);

  useEffect(() => {
    if (typeof window?.gtag === "function") {
      window?.gtag("event", "screen_view", {
        app_name: "dn-overview",
        screen_name: selectedSideBar.key,
        page_path: "/dn-overview",
        page_title: selectedSideBar.key,
      });
    }
  }, [selectedSideBar]);

  const content = useMemo(() => {
    switch (selectedSideBar.key) {
      case TAB_KEY.mainGeneral:
        return <GeneralContent />;

      case TAB_KEY.mainId:
        return <CharacterIdContent />;

      case TAB_KEY.mainCharacter:
        return <CharacterContent />;

      case TAB_KEY.mainTask:
        return <TaskContent />;

      case TAB_KEY.mainTodo:
        return <TodoContent />;

      case TAB_KEY.mainCompare:
        return <CompareEqContent />;

      case TAB_KEY.stageFissionMaze:
        return <StageFissionMazeContent />;

      case TAB_KEY.stageNSTG:
        return <StageNSTGContent />;

      case TAB_KEY.stageArcOfTranscen:
        return <StageAoTContent />;

      case TAB_KEY.eqAncient:
        return <AncientEqContent />;

      case TAB_KEY.eqKilos:
        return <KilosEqContent />;

      case TAB_KEY.eqNamedEOD:
        return <NamedEODEqContent />;

      case TAB_KEY.eqBoneDragon:
        return <BoneDragonEqContent />;

      case TAB_KEY.eqGoldDragon:
        return <GoldDragonEqContent />;

      case TAB_KEY.eqIonaAcc:
        return <IonaAccContent />;
      case TAB_KEY.eqRubinartAcc:
        return <RubinartAccContent />;

      case TAB_KEY.eqSpunGold:
        return <SpunGoldEqContent />;

      case TAB_KEY.jadeLunar:
        return <LunarJadeCalculatorContent />;

      case TAB_KEY.jadeSkill:
        return <SkillJadeContent />;

      case TAB_KEY.jadeErosion:
        return <ErosionJadeContent />;

      case TAB_KEY.jadeCollapse:
        return <CollapseJadeContent />;

      case TAB_KEY.jadeDeepVariant:
        return <DeeplyVarJadeContent />;

      case TAB_KEY.jadeGoldDragon:
        return <GoldDragonJadeContent />;

      case TAB_KEY.broochVelskud:
      case TAB_KEY.broochNerwin:
      case TAB_KEY.broochTerramai:
        // Keyed so switching between brooch tabs resets the calculator state.
        return (
          <BroochContent
            key={selectedSideBar.key}
            tabKey={selectedSideBar.key}
          />
        );

      case TAB_KEY.heraldryAncientGoddes:
        return <AncientHeraldryContent />;

      case TAB_KEY.heraldryGolden:
        return <GoldenHeraldryContent />;

      case TAB_KEY.talismanBlackDragon:
        return <BlackDragonTalismanContent />;

      case TAB_KEY.talismanEternal:
        return <ExternalTalismanContent />;

      case TAB_KEY.talismanParadox:
        return <ParadoxTalismanContent />;

      case TAB_KEY.paradoxEquipment:
        return <ParadoxEquipmentContent />;

      case TAB_KEY.paradoxSkillJade:
        return <ParadoxSkillJadeContent />;

      case TAB_KEY.paradoxShop:
        return <ParadoxShopContent />;

      case TAB_KEY.miscConversion:
        return <ConversionContent />;

      case TAB_KEY.miscBestie:
        return <BestieContent />;

      case TAB_KEY.setting:
        return <SettingContent />;

      default:
        return (
          <div
            style={{
              flex: 1,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                backgroundColor: `rgba(200,200,200,0.3)`,
                padding: 40,
                borderRadius: 28,
                justifyItems: "center",
              }}
            >
              <div>
                <ExperimentTwoTone style={{ fontSize: 28, padding: 7 }} />
                <LoadingOutlined
                  style={{
                    fontSize: 42,
                    color: "white",
                    position: "fixed",
                    marginLeft: -42,
                  }}
                />
              </div>
              <div>
                <Text>Crafting...</Text>
              </div>
            </div>
          </div>
        );
    }
  }, [selectedSideBar]);

  const imgComponent = imgData ? (
    <div
      style={{
        marginLeft: 8,
        display: "flex",
        justifyContent: "flex-end",
        marginRight: imgData.stickyWall ? -16 : 0,
      }}
    >
      <Image
        // width={200}
        src={imgData.url}
        style={{ maxWidth: "100%", height: "auto" }}
        preview={false}
      />
    </div>
  ) : (
    <div></div>
  );

  useEffect(() => {
    api.open({
      message: "Don't miss out",
      description: "Reload this page once in a while to get it latest content.",
      icon: <SmileOutlined style={{ color: "#108ee9" }} />,
    });
  }, [api]);

  return (
    <>
      {contextHolder}
      {screens.xs && isShowingImg && imgData?.onTop && imgComponent}
      <Row>
        <Col span={!screens.xs && isShowingImg ? 18 : 24}>
          <div
            style={{
              padding: 24,
              background: colorBgContainer,
              borderRadius: 24,
              boxShadow: "10px 10px 10px 0px rgba(0,0,0,0.1)",
              marginBottom: 20,
            }}
          >
            {content}
          </div>
        </Col>
        <Col span={!screens.xs && isShowingImg ? 6 : 0}>{imgComponent}</Col>
      </Row>
      {screens.xs && isShowingImg && !imgData?.onTop && imgComponent}
      <FloatButton
        icon={<QuestionCircleOutlined />}
        type="primary"
        style={{ right: 24 }}
        onClick={() => setOpen(true)}
      />
      <Drawer
        title="Help"
        placement="right"
        onClose={() => setOpen(false)}
        open={open}
      >
        <DrawerContent />
      </Drawer>
    </>
  );
};

export default MainContent;
