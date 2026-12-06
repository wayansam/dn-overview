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
  Spin,
  theme,
  Typography,
} from "antd";
import { Suspense, useEffect, useMemo, useState } from "react";
import { TAB_KEY } from "../../constants/Common.constants";
import { LS_KEYS } from "../../constants/localStorage.constants";
import { RELEASE_NOTES } from "../../constants/ReleaseNotes.constants";
import { getUnseenNotes, latestNoteDate } from "../../components/ReleaseNotes";
import { useAppSelector } from "../../hooks";
import { PHONE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import ScreenErrorBoundary from "../../components/ScreenErrorBoundary";
import DrawerContent from "./DrawerContent";
import {
  AncientEqContent,
  AncientHeraldryContent,
  GoldenHeraldryContent,
  BlackDragonTalismanContent,
  ErosionJadeContent,
  ExternalTalismanContent,
  ParadoxTalismanContent,
  GeneralContent,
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
} from "./screens";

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
  const isPhone = useMediaQuery(PHONE_QUERY);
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

  // Once per release: tell a returning visitor what changed since they were
  // last here. A first visit just records the current release.
  useEffect(() => {
    const lastSeen =
      Number(localStorage.getItem(LS_KEYS.last_seen_release)) || 0;
    localStorage.setItem(
      LS_KEYS.last_seen_release,
      String(latestNoteDate(RELEASE_NOTES))
    );
    const unseen = lastSeen ? getUnseenNotes(RELEASE_NOTES, lastSeen) : [];
    if (unseen.length === 0) {
      return;
    }
    api.open({
      message: "What's new",
      description: (
        <>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            {unseen.slice(0, 3).map((note) => (
              <li key={note.label}>{note.label}</li>
            ))}
          </ul>
          {unseen.length > 3 && `And ${unseen.length - 3} more in Setting.`}
        </>
      ),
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
              // Phones need the width for tables more than the margin.
              padding: isPhone ? 12 : 24,
              background: colorBgContainer,
              borderRadius: 24,
              boxShadow: "10px 10px 10px 0px rgba(0,0,0,0.1)",
              marginBottom: 20,
            }}
          >
            <ScreenErrorBoundary key={selectedSideBar.key}>
              <Suspense
                fallback={
                  <Spin>
                    <div style={{ minHeight: 400 }} />
                  </Spin>
                }
              >
                {content}
              </Suspense>
            </ScreenErrorBoundary>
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
