import {
  CopyOutlined,
  DownloadOutlined,
  DownOutlined,
  FileTextOutlined,
  SwapOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Dropdown,
  Input,
  Modal,
  Space,
  Typography,
  message,
} from "antd";
import { ChangeEvent, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../hooks";
import { importTodos } from "../slice/Todo.reducer";
import { formatDate, getToday } from "../utils/taskStorage.util";
import {
  TodoExport,
  parseTodoExport,
  todoExportToText,
} from "../utils/todoStorage.util";
const { Text } = Typography;

// Export / import of the todo list only. The full backup in Setting also
// carries it, along with everything else.
// `compact` shows an icon-only button, for small screens.
const TodoTransfer = ({ compact = false }: { compact?: boolean }) => {
  const dispatch = useAppDispatch();
  const entries = useAppSelector((state) => state.Todo.entries);
  const [modal, modalContextHolder] = Modal.useModal();
  const [messageApi, messageContextHolder] = message.useMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [exportText, setExportText] = useState<string>();
  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string>();
  const isEmpty = entries.length === 0;

  const downloadFile = () => {
    const blob = new Blob([todoExportToText(entries)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dn-overview-todo-${getToday()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      messageApi.success("Copied");
    } catch {
      messageApi.warning(
        "Copy blocked by the browser, select the text instead",
      );
    }
  };

  // Asks whether to add to or replace this list.
  const confirmImport = (data: TodoExport) => {
    const apply = (mode: "merge" | "replace") => {
      dispatch(importTodos({ entries: data.entries, mode }));
      messageApi.success(`Imported ${data.entries.length} todo(s)`);
      instance.destroy();
    };
    const instance = modal.info({
      title: "Import todos",
      closable: true,
      content: (
        <Space direction="vertical" size={4}>
          <Text>
            Export from {formatDate(data.exportedAt)}: {data.entries.length}{" "}
            todo(s).
          </Text>
          <Text type="secondary">
            Add keeps your {entries.length} todo(s); one with the same id is
            replaced by the imported one. Replace removes them first.
          </Text>
        </Space>
      ),
      footer: (
        <Space style={{ marginTop: 16, width: "100%", justifyContent: "end" }}>
          <Button onClick={() => instance.destroy()}>Cancel</Button>
          <Button danger onClick={() => apply("replace")}>
            Replace
          </Button>
          <Button type="primary" onClick={() => apply("merge")}>
            Add
          </Button>
        </Space>
      ),
    });
  };

  const onFileChosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      confirmImport(parseTodoExport(await file.text()));
    } catch (error) {
      messageApi.error((error as Error).message);
    }
  };

  const onPasteImport = () => {
    try {
      const data = parseTodoExport(pasteText);
      setIsPasteOpen(false);
      confirmImport(data);
    } catch (error) {
      setPasteError((error as Error).message);
    }
  };

  return (
    <>
      {modalContextHolder}
      {messageContextHolder}
      <Dropdown
        trigger={["click"]}
        menu={{
          items: [
            {
              key: "exportFile",
              label: "Export file",
              icon: <DownloadOutlined />,
              disabled: isEmpty,
              onClick: downloadFile,
            },
            {
              key: "exportText",
              label: "Export as text",
              icon: <FileTextOutlined />,
              disabled: isEmpty,
              onClick: () => setExportText(todoExportToText(entries)),
            },
            { type: "divider" },
            {
              key: "importFile",
              label: "Import file",
              icon: <UploadOutlined />,
              onClick: () => fileInput.current?.click(),
            },
            {
              key: "importText",
              label: "Import text",
              icon: <CopyOutlined />,
              onClick: () => {
                setPasteText("");
                setPasteError(undefined);
                setIsPasteOpen(true);
              },
            },
          ],
        }}
      >
        {compact ? (
          <Button aria-label="Export / Import" icon={<SwapOutlined />} />
        ) : (
          <Button icon={<SwapOutlined />}>
            Export / Import <DownOutlined />
          </Button>
        )}
      </Dropdown>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        aria-label="Import todo file"
        style={{ display: "none" }}
        onChange={onFileChosen}
      />

      <Modal
        open={exportText !== undefined}
        title="Export as text"
        onCancel={() => setExportText(undefined)}
        footer={
          <Button
            type="primary"
            icon={<CopyOutlined />}
            onClick={() => copyText(exportText ?? "")}
          >
            Copy
          </Button>
        }
      >
        <Text type="secondary">
          Copy this and use Import text in the Todo screen on the other browser
          or device.
        </Text>
        <Input.TextArea
          aria-label="Todo text"
          value={exportText}
          readOnly
          autoSize={{ minRows: 4, maxRows: 10 }}
          style={{ marginTop: 8, fontFamily: "monospace", fontSize: 12 }}
        />
      </Modal>

      <Modal
        open={isPasteOpen}
        title="Import text"
        okText="Import"
        okButtonProps={{ disabled: !pasteText.trim() }}
        onOk={onPasteImport}
        onCancel={() => setIsPasteOpen(false)}
      >
        <Text type="secondary">Paste the text from Export as text.</Text>
        <Input.TextArea
          aria-label="Todo text to import"
          value={pasteText}
          onChange={(e) => {
            setPasteText(e.target.value);
            setPasteError(undefined);
          }}
          autoSize={{ minRows: 4, maxRows: 10 }}
          style={{ marginTop: 8, fontFamily: "monospace", fontSize: 12 }}
        />
        {pasteError && (
          <Alert type="error" message={pasteError} style={{ marginTop: 8 }} />
        )}
      </Modal>
    </>
  );
};

export default TodoTransfer;
