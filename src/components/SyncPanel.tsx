import {
  CloudSyncOutlined,
  DiscordOutlined,
  GoogleOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { Alert, Button, Input, Modal, Space, Spin, Typography } from "antd";
import { useEffect, useState } from "react";
import { useAppSelector } from "../hooks";
import { describeKeys } from "../utils/sync.util";
import {
  SyncErrorCode,
  SyncProvider,
  SyncUser,
  syncClient,
} from "../utils/syncClient.util";
import { getChangedKeys, loadSyncState } from "../utils/syncState.util";
import { useCloudSync } from "./CloudSync";
const { Text, Paragraph } = Typography;

const ERROR_TEXT: Record<SyncErrorCode, string> = {
  offline: "Can't reach the sync server. Check your connection and try again.",
  signed_out: "Your sign-in has expired. Sign in again to sync.",
  blocked: "Sync is turned off for this account.",
  limit: "You've reached the sync limit for now. Try again later.",
  sign_in_failed: "Sign-in was cancelled or didn't work. Try again.",
  storage_full:
    "This browser's storage is full, so not everything was saved. Delete what you no longer need and sync again.",
  unavailable: "Sync is unavailable right now. Try again later.",
};

// Setting's view of cloud sync, which runs app-wide (CloudSync.tsx).
const SyncPanel = () => {
  const cloud = useCloudSync();
  const { user, error, refused, pending } = cloud;
  // The provider being opened, until the browser leaves the page.
  const [leavingFor, setLeavingFor] = useState<SyncProvider>();
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [testEmail, setTestEmail] = useState("test@example.com");

  // Changes made on this same screen show up under "Not synced yet".
  useAppSelector((state) => state.UIState);

  // Going back from the provider's page can restore this one as it was left.
  useEffect(() => {
    const onShow = () => setLeavingFor(undefined);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const signIn = async (provider: SyncProvider) => {
    cloud.clearError();
    setLeavingFor(provider);
    try {
      await syncClient.signIn(provider);
    } catch (reason) {
      setLeavingFor(undefined);
      setIsSignInOpen(false);
      cloud.fail(reason);
    }
  };

  const signInWithTestEmail = () => {
    setIsSignInOpen(false);
    void cloud.signInWithTestEmail(testEmail.trim());
  };

  const renderSignedIn = ({ id, name }: SyncUser) => {
    const state = loadSyncState(id);
    const changed = getChangedKeys(state);
    return (
      <>
        <Text style={{ display: "block" }}>
          Signed in as <Text strong>{name}</Text>
        </Text>
        <Text type="secondary" style={{ display: "block" }}>
          Changes sync by themselves while the app is open.
        </Text>
        <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
          {state.lastSyncedAt
            ? `Last synced on this device: ${new Date(
                state.lastSyncedAt,
              ).toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
              })}`
            : "Not synced on this device yet"}
          {changed.length > 0 && ` · Not synced yet: ${describeKeys(changed)}`}
        </Text>
        <Space wrap>
          <Button
            type="primary"
            icon={<CloudSyncOutlined />}
            loading={cloud.isBusy}
            onClick={cloud.syncNow}
          >
            Sync now
          </Button>
          <Button
            icon={<LogoutOutlined />}
            disabled={cloud.isBusy}
            onClick={cloud.signOut}
          >
            Sign out
          </Button>
        </Space>
      </>
    );
  };

  return (
    <div style={{ maxWidth: 600 }}>
      {cloud.isLoading ? (
        <Space role="status">
          <Spin size="small" />
          <Text>Signing in…</Text>
        </Space>
      ) : user ? (
        renderSignedIn(user)
      ) : (
        <>
          <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
            Sign in to use the same characters, tasks, todos and settings on
            all your devices. Optional: everything works without it.
          </Text>
          <Button
            type="primary"
            icon={<CloudSyncOutlined />}
            onClick={() => setIsSignInOpen(true)}
          >
            Sign in to sync
          </Button>
        </>
      )}

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginTop: 8 }}
          message={ERROR_TEXT[error]}
          description="Your data is safe in this browser."
        />
      )}
      {user && pending.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 8 }}
          message={`Waiting for your choice: ${describeKeys(pending)}`}
          description="Changed on this device and on another one. Everything else keeps syncing."
          action={
            <Button size="small" onClick={cloud.syncNow}>
              Choose
            </Button>
          }
        />
      )}
      {refused.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 8 }}
          message={`Could not upload: ${describeKeys(refused)}`}
          description="It may be too large to sync. It's still saved in this browser."
        />
      )}

      <Modal
        open={isSignInOpen}
        title="Sign in to sync your data across devices"
        footer={null}
        onCancel={() => setIsSignInOpen(false)}
      >
        <Alert
          type="warning"
          showIcon
          message="We never ask for your Dragon Nest login"
          description="Never enter your game password here, or on any site claiming to be DN Overview."
        />
        <Paragraph type="secondary" style={{ marginTop: 12 }}>
          Tip: any Discord or Google account works. Using a different one from
          your game account keeps them separate.
        </Paragraph>
        <Space wrap>
          <Button
            icon={<DiscordOutlined />}
            loading={leavingFor === "discord"}
            disabled={!!leavingFor}
            onClick={() => signIn("discord")}
          >
            Continue with Discord
          </Button>
          <Button
            icon={<GoogleOutlined />}
            loading={leavingFor === "google"}
            disabled={!!leavingFor}
            onClick={() => signIn("google")}
          >
            Continue with Google
          </Button>
        </Space>
        {/* Removed from the production build. */}
        {import.meta.env.DEV && (
          <div style={{ marginTop: 16 }}>
            <Text type="secondary">Local testing only:</Text>
            <Space.Compact style={{ width: "100%" }}>
              <Input
                aria-label="Test email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <Button onClick={signInWithTestEmail}>Use test account</Button>
            </Space.Compact>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SyncPanel;
