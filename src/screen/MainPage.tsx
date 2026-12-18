import { ConfigProvider, Layout, theme } from "antd";
import Title from "antd/es/typography/Title";
import { useEffect } from "react";
import { LS_KEYS } from "../constants/localStorage.constants";
import { useAppDispatch, useAppSelector } from "../hooks";
import useWeeklyReset from "../hooks/useWeeklyReset";
import {
  setImgData,
  setIsDarkMode,
  setIsImgEnabled,
  setIsKeepScreen,
  setSelectedSideBar,
} from "../slice/UIState.reducer";
import SideBar from "./SideBar";
import HelpButton from "./HelpButton";
import { PHONE_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import MainContent from "./content/MainContent";
import { TAB_GROUP_LIST, TAB_KEY } from "../constants/Common.constants";
import { syncClient } from "../utils/syncClient.util";

const { Header, Content, Footer } = Layout;

// Tabs renamed since a last screen may have been saved under the old key.
const RENAMED_TABS: Record<string, string> = {
  "VIP Accessories": TAB_KEY.eqIonaAcc,
};

const MainPage = () => {
  const dispatch = useAppDispatch();
  const { defaultAlgorithm, darkAlgorithm } = theme;
  useWeeklyReset();
  const isPhone = useMediaQuery(PHONE_QUERY);

  useEffect(() => {
    const dm = localStorage.getItem(LS_KEYS.dark_mode);
    const imgEn = localStorage.getItem(LS_KEYS.img_enabled);
    const imgDt = localStorage.getItem(LS_KEYS.img_data);
    const imgDtJson = imgDt ? JSON.parse(imgDt) : null;
    const ks = localStorage.getItem(LS_KEYS.keep_screen);
    const ls = localStorage.getItem(LS_KEYS.last_screen);

    dispatch(setIsDarkMode(dm === "true"));
    dispatch(setIsImgEnabled(imgEn === "true"));
    dispatch(setImgData(imgDtJson));
    dispatch(setIsKeepScreen(ks === "true"));
    if (ks === "true") {
      const dt = ls ? JSON.parse(ls) : TAB_GROUP_LIST[0].children[0];
      const renamed = RENAMED_TABS[dt?.key];
      if (renamed) {
        dt.key = renamed;
        dt.name = renamed;
      }
      dispatch(setSelectedSideBar(dt));
    }
    // Back from signing in: Setting's sync panel finishes it.
    if (syncClient.isConfigured() && syncClient.isSignInReturn()) {
      dispatch(
        setSelectedSideBar({ key: TAB_KEY.setting, name: TAB_KEY.setting })
      );
    }
  }, [dispatch]);

  const {
    token: { colorBgContainer, colorText },
  } = theme.useToken();

  const selectedSideBar = useAppSelector(
    (state) => state.UIState.selectedSideBar
  );
  const isDarkMode = useAppSelector((state) => state.UIState.isDarkMode);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm,
        // antd's defaults miss WCAG AA text contrast (4.5:1): white on the
        // light-theme #1677ff is 4.1:1, and in dark theme links are 3.55:1
        // and placeholder / empty-state text 2.24:1.
        token: isDarkMode
          ? {
              colorLink: "#4096ff",
              colorTextPlaceholder: "rgba(255, 255, 255, 0.5)",
              colorTextQuaternary: "rgba(255, 255, 255, 0.5)",
              // Red text (e.g. a negative difference) was 3.89:1.
              colorErrorText: "#ff4d4f",
            }
          : {
              colorPrimary: "#0958d9",
              colorLink: "#0958d9",
              // Grey hints, empty states and placeholders were 3.36:1 and
              // below; green, amber and red text were 2.26:1, 1.9:1 and 3.27:1.
              colorTextSecondary: "rgba(0, 0, 0, 0.58)",
              colorTextDescription: "rgba(0, 0, 0, 0.58)",
              colorTextPlaceholder: "rgba(0, 0, 0, 0.58)",
              colorSuccessText: "#237804",
              colorWarningText: "#ad4e00",
              colorErrorText: "#cf1322",
            },
        // The selected tab uses the primary colour, which is 3.55:1 on the
        // dark background; links use the lighter #4096ff instead.
        // Form validation messages use colorError (also used for borders and
        // buttons), so it's only changed for Form.
        components: isDarkMode
          ? {
              Tabs: { itemSelectedColor: "#4096ff", itemActiveColor: "#4096ff" },
              Form: { colorError: "#ff4d4f" },
              // The dark algorithm darkens colorLink to #3983dc, which is only
              // 3.37:1 on the help drawer's grey panels. Component tokens skip
              // the algorithm, so links get a lighter blue (5.8:1 there).
              Typography: { colorLink: "#69b1ff", colorLinkHover: "#91caff" },
              // The purple "Maintenance" release-note tag was #854eca on
              // #1a1325 (3.38:1); the dark palette's purple-8 is 5.7:1.
              Tag: { purple7: "#ab7ae0" },
            }
          : {
              Form: { colorError: "#cf1322" },
              // Empty-table text uses the disabled colour (1.83:1).
              Table: { colorTextDisabled: "rgba(0, 0, 0, 0.58)" },
              // Tag text: status tags use colorSuccess/Warning/Error, and
              // preset tags ("green", "gold") use the palette's 7th shade.
              Tag: {
                colorSuccess: "#237804",
                colorWarning: "#ad4e00",
                colorError: "#cf1322",
                green7: "#237804",
                gold7: "#ad4e00",
              },
            },
      }}
    >
      <Layout
        hasSider
        style={{
          height: "100vh",
          scrollbarColor: isDarkMode
            ? `rgba(200,200,200,0.3) ${colorText}`
            : `rgba(200,200,200,0.9) ${colorBgContainer}`,
        }}
      >
        <SideBar />
        <Layout>
          <Header
            style={{
              padding: 0,
              background: isDarkMode ? colorText : colorBgContainer,
              // Room for the sidebar's menu button on phones.
              paddingLeft: isPhone ? 52 : 20,
              paddingRight: isPhone ? 12 : 24,
              boxShadow: "5px 5px 5px 0px rgba(200,200,200,0.1)",
              zIndex: 2,
              height: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              {/* Smaller on phones, so long names stay on one line beside the
                  Help button instead of wrapping under the menu button. */}
              <Title level={isPhone ? 4 : 3}>{selectedSideBar.name}</Title>
              <HelpButton compact={isPhone} />
            </div>
          </Header>
          <Content style={{ padding: "24px 16px 0", overflow: "auto" }}>
            <MainContent />
          </Content>
          <Footer
            style={{
              textAlign: "center",
              boxShadow: "5px -5px 5px 0px rgba(200,200,200,0.1)",
              padding: isPhone ? "6px 12px" : "6px 50px",
              zIndex: 2,
            }}
          >
            DN Overview ©2023–{new Date().getFullYear()} · Created by sam
          </Footer>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
};

export default MainPage;
