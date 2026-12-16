import { Button, Progress, Tooltip, theme } from "antd";
import { TAB_KEY } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import { useAppDispatch, useAppSelector } from "../hooks";
import { setSelectedSideBar } from "../slice/UIState.reducer";
import {
  LEVEL_COLOR,
  STORAGE_LIMIT,
  formatPercent,
  formatSize,
  getStorageUsage,
} from "../utils/storageUsage.util";

const SETTING_TAB = { key: TAB_KEY.setting, name: TAB_KEY.setting };

// Small storage bar that opens Setting, where the details are.
const StorageUsageMini = () => {
  const { token } = theme.useToken();
  const dispatch = useAppDispatch();
  const isKeepScreen = useAppSelector((state) => state.UIState.isKeepScreen);
  // Only read to render, and so measure, again when saved data changes.
  useAppSelector((state) => state.Character);
  useAppSelector((state) => state.Task);
  useAppSelector((state) => state.Todo);

  const usage = getStorageUsage();
  // Storage is blocked: Setting explains it.
  if (!usage) return null;
  const { used, percent, level } = usage;

  const openSetting = () => {
    dispatch(setSelectedSideBar(SETTING_TAB));
    if (isKeepScreen) {
      localStorage.setItem(LS_KEYS.last_screen, JSON.stringify(SETTING_TAB));
    }
  };

  return (
    <Tooltip
      title={`${formatSize(used)} of about ${STORAGE_LIMIT / 1024 / 1024} MB used`}
    >
      <Button onClick={openSetting}>
        Storage
        <Progress
          aria-hidden
          percent={percent}
          showInfo={false}
          size="small"
          status="normal"
          strokeColor={token[LEVEL_COLOR[level]]}
          style={{ width: 60, margin: 0, lineHeight: 1 }}
        />
        {formatPercent(percent)}
      </Button>
    </Tooltip>
  );
};

export default StorageUsageMini;
