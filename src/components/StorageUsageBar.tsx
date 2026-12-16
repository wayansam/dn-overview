import { Alert, Progress, Typography, theme } from "antd";
import {
  LEVEL_COLOR,
  STORAGE_LIMIT,
  formatPercent,
  formatSize,
  getStorageUsage,
} from "../utils/storageUsage.util";
const { Text } = Typography;

// How full this browser's storage is. Measured on every render, so it follows
// the settings changed on the same screen.
const StorageUsageBar = () => {
  const { token } = theme.useToken();
  const usage = getStorageUsage();

  if (!usage) {
    return (
      <Alert
        type="warning"
        showIcon
        message="Storage is blocked by this browser, so changes are lost on reload."
      />
    );
  }

  const { used, percent, level, parts } = usage;

  return (
    <div style={{ maxWidth: 600 }}>
      <Text>
        {formatSize(used)} of about {STORAGE_LIMIT / 1024 / 1024} MB used
      </Text>
      <Progress
        aria-label="Storage used"
        percent={percent}
        strokeColor={token[LEVEL_COLOR[level]]}
        status="normal"
        format={() => formatPercent(percent)}
      />
      <Text type="secondary">
        {parts
          // Wrap between parts only, not inside "1.5 KB".
          .map(({ label, size }) =>
            `${label}: ${formatSize(size)}`.replace(/ /g, "\u00a0"),
          )
          .join(" · ")}
      </Text>
      {level !== "ok" && (
        <Alert
          type={level === "critical" ? "error" : "warning"}
          showIcon
          style={{ marginTop: 8 }}
          message={
            level === "critical"
              ? "Storage is almost full, new changes may not be saved"
              : "Storage is getting full"
          }
          description="Export a backup below, then delete the todos, tasks or characters you no longer need."
        />
      )}
    </div>
  );
};

export default StorageUsageBar;
