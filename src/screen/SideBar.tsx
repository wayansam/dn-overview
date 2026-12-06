import { BarsOutlined, SearchOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Divider,
  Input,
  Layout,
  Modal,
  Space,
  Typography,
  theme,
} from "antd";
import { useMemo, useState } from "react";
import { TAB_GROUP_LIST } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import { useAppDispatch, useAppSelector } from "../hooks";
import { SideBarTab } from "../interface/Common.interface";
import {
  setIsCollapsedSideBar,
  setSelectedSideBar,
} from "../slice/UIState.reducer";

const { Sider } = Layout;

// The same query antd uses for the Sider's "md" breakpoint. antd only
// reports it after mount, so the first render used the desktop layout and
// then jumped (most of the mobile layout shift). Reading it up front gets the
// first render right.
const BELOW_MD_QUERY = "(max-width: 767.98px)";
const matchesNow = (query: string) =>
  typeof window !== "undefined" && window.matchMedia(query).matches;

// The same width as the list panel inside it; any wider and the sider's dark
// background showed as an empty strip beside the panel.
const SIDER_WIDTH = 200;

// Screens whose name, or whose group's name, contains the search text.
export const filterTabGroups = (query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) return TAB_GROUP_LIST;
  return TAB_GROUP_LIST.map((group) => ({
    ...group,
    children: group.name.toLowerCase().includes(q)
      ? group.children
      : group.children.filter((item) => item.name.toLowerCase().includes(q)),
  })).filter((group) => group.children.length > 0);
};

const SideBar = () => {
  const dispatch = useAppDispatch();

  const { token } = theme.useToken();

  const selectedSideBar = useAppSelector(
    (state) => state.UIState.selectedSideBar,
  );
  const isCollapsedSideBar = useAppSelector(
    (state) => state.UIState.isCollapsedSideBar,
  );
  const isKeepScreen = useAppSelector((state) => state.UIState.isKeepScreen);
  const hasUnsavedChanges = useAppSelector(
    (state) => state.UIState.hasUnsavedChanges,
  );

  const [modal, modalContextHolder] = Modal.useModal();
  const [isSmall, setIsSmall] = useState(() => matchesNow(BELOW_MD_QUERY));
  const [query, setQuery] = useState("");
  const shownGroups = useMemo(() => filterTabGroups(query), [query]);

  const goToTab = (item: SideBarTab) => {
    setQuery("");
    dispatch(setSelectedSideBar(item));
    if (isKeepScreen) {
      localStorage.setItem(LS_KEYS.last_screen, JSON.stringify(item));
    }
    // On small screens the sidebar overlays the content, so get it out of
    // the way once a screen is picked.
    setCollapse(true);
  };


  const openTab = (item: SideBarTab) => {
    if (hasUnsavedChanges && selectedSideBar.key !== item.key) {
      modal.confirm({
        title: "Discard unsaved changes?",
        content: "Your character changes have not been saved yet.",
        okText: "Discard",
        okButtonProps: { danger: true },
        cancelText: "Stay",
        onOk: () => goToTab(item),
      });
      return;
    }
    goToTab(item);
  };

  const iscollapsed = useMemo(() => {
    return isSmall ? isCollapsedSideBar : false;
  }, [isCollapsedSideBar, isSmall]);

  const setCollapse = (flag: boolean) => {
    if (isSmall) {
      dispatch(setIsCollapsedSideBar(flag));
    }
  };

  return (
    <Sider
      breakpoint="md"
      collapsedWidth="0"
      onBreakpoint={(broken) => {
        setIsSmall(broken);
      }}
      onCollapse={(collapsed, type) => {
        if (type === "clickTrigger" || type === "responsive") {
          dispatch(setIsCollapsedSideBar(collapsed));
        }
      }}
      collapsed={iscollapsed}
      // On phones the menu button sits in the header row, left of the screen
      // title (MainPage leaves room for it), rather than below the header
      // where a long, wrapped title ran into it.
      zeroWidthTriggerStyle={{ top: 12, borderRadius: "0 6px 6px 0" }}
      style={
        isSmall
          ? {
              position: "fixed",
              zIndex: 100,
              height: "100%",
            }
          : undefined
      }
      width={SIDER_WIDTH}
      // antd wraps the trigger in a plain clickable span; a real button inside
      // it gives screen readers and keyboards a named "menu" control.
      trigger={
        <button
          type="button"
          aria-label={iscollapsed ? "Open menu" : "Close menu"}
          aria-expanded={!iscollapsed}
          style={{
            // Sit above antd's ::after hover overlay so the button is what
            // gets clicked.
            position: "relative",
            zIndex: 1,
            width: "100%",
            height: "100%",
            padding: 0,
            border: "none",
            background: "none",
            color: "inherit",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          <BarsOutlined />
        </button>
      }
      tabIndex={0}
      onBlur={() => setCollapse(true)}
      onFocus={() => setCollapse(false)}
    >
      {modalContextHolder}
      <div
        style={{
          height: "100%",
          overflowY: "auto",
        }}
      >
        <Space
          size={"small"}
          direction="vertical"
          style={{
            width: "100%",
            padding: "10px 15px 30px 0px",
            marginBottom: 30,
            borderWidth: 1,
            maxWidth: 200,
            borderBottomRightRadius: token.borderRadiusLG,
            backgroundColor: token.colorBgContainer,
          }}
        >
          <div style={{ paddingLeft: 12 }}>
            <Input
              aria-label="Search screens"
              placeholder="Search screens"
              prefix={<SearchOutlined />}
              allowClear
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter opens the first match.
              onPressEnter={() => {
                const first = shownGroups[0]?.children[0];
                if (first) openTab(first);
              }}
            />
          </div>
          {shownGroups.length === 0 && (
            <Typography.Text
              type="secondary"
              style={{ display: "block", paddingLeft: 12 }}
            >
              No screen matches
            </Typography.Text>
          )}
          {shownGroups.map((group) => (
            <Card
              size="small"
              key={`card-${group.name}`}
              variant={"borderless"}
              style={{ paddingLeft: 0 }}
              styles={{ body: { paddingLeft: 0 } }}
            >
              <Divider style={{ margin: 0 }} orientation={"left"}>
                {group.name}
              </Divider>
              {group.children.map((item) => (
                <Button
                  key={`${group.name}-children-${item.key}`}
                  block
                  style={{
                    border: "none",
                    borderTopLeftRadius: 0,
                    borderBottomLeftRadius: 0,
                    justifyContent: "end",
                    wordWrap: "break-word",
                    whiteSpace: "normal",
                    textAlign: "right",
                    minHeight: 32,
                    height: "auto",
                  }}
                  type={
                    selectedSideBar.key === item.key ? "primary" : "default"
                  }
                  onClick={() => openTab(item)}
                  size={"middle"}
                >
                  <div style={{ margin: "2px 0px" }}>{item.name}</div>
                </Button>
              ))}
            </Card>
          ))}
        </Space>
      </div>
    </Sider>
  );
};

export default SideBar;
