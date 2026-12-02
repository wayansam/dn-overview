import { CarryOutOutlined, WarningOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Radio,
  Select,
  Tooltip,
  Typography,
  message,
} from "antd";
import { createContext, useContext, useState } from "react";
import {
  TODO_LIMIT,
  TODO_NOTE_MAX,
  TODO_TITLE_MAX,
} from "../constants/Todo.constants";
import { getClassById } from "../data/character/ClassData";
import { useAppDispatch, useAppSelector } from "../hooks";
import { TodoCalculatorState, TodoEntry } from "../interface/Todo.interface";
import { addTodo, updateTodo } from "../slice/Todo.reducer";
import {
  toDetails,
  toMaterials,
  toWarnings,
} from "../utils/todoStorage.util";
const { Text } = Typography;

// What the calculator around the button is showing, saved with the todo:
// its visible warnings (flags, rate tags) and what it is set to (rows,
// range, options). Provided by the calculator panels so each screen doesn't
// have to repeat them.
export const TodoPanelContext = createContext<{
  warnings: string[];
  details: string[];
}>({ warnings: [], details: [] });

interface TodoFormValues {
  title: string;
  note?: string;
}

interface TodoSaveModalProps {
  tabKey: string;
  section?: string;
  materials: Record<string, number>;
  warnings?: string[];
  details?: string[];
  state: TodoCalculatorState;
  // The todo this calculator was loaded from or last saved to, offered for
  // updating instead of adding a new one.
  linked?: TodoEntry;
  defaultTitle: string;
  onSaved: (id: string) => void;
  onClose: () => void;
}

// Mounted only while open, so every open starts from the current inputs.
const TodoSaveModal = ({
  tabKey,
  section,
  materials,
  warnings,
  details,
  state,
  linked,
  defaultTitle,
  onSaved,
  onClose,
}: TodoSaveModalProps) => {
  const dispatch = useAppDispatch();
  const [form] = Form.useForm<TodoFormValues>();
  const characters = useAppSelector((root) => root.Character.characters);
  const count = useAppSelector((root) => root.Todo.entries.length);
  const [mode, setMode] = useState<"update" | "new">(
    linked ? "update" : "new",
  );
  // Outside the form, like TaskFormModal: setting form fields from code
  // trips a false "circular references" warning in antd's form library.
  const [characterId, setCharacterId] = useState(
    characters.some((item) => item.id === linked?.characterId)
      ? linked?.characterId
      : undefined,
  );
  const isFull = mode === "new" && count >= TODO_LIMIT;

  const onSubmit = async () => {
    let values: TodoFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const fields = {
      title: values.title.trim(),
      characterId,
      note: values.note?.trim() || undefined,
      materials,
      warnings,
      details,
      state,
    };
    if (mode === "update" && linked) {
      dispatch(updateTodo(linked.id, fields));
      onSaved(linked.id);
    } else {
      const action = dispatch(addTodo({ ...fields, tabKey, section }));
      onSaved(action.payload.id);
    }
    onClose();
  };

  return (
    <Modal
      open
      title="Save to Todo"
      okText={mode === "update" ? "Update" : "Save"}
      okButtonProps={{ disabled: isFull }}
      onOk={onSubmit}
      onCancel={onClose}
    >
      {linked && (
        <Radio.Group
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          style={{ marginBottom: 12 }}
        >
          <Radio value="update">Update "{linked.title}"</Radio>
          <Radio value="new">Save as new</Radio>
        </Radio.Group>
      )}
      {details && (
        <Text
          type="secondary"
          style={{ display: "block", marginBottom: 12 }}
        >
          {details.join(" · ")}
        </Text>
      )}
      {warnings && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message="Saved with the todo"
          description={warnings.join(" · ")}
          style={{ marginBottom: 12 }}
        />
      )}
      {isFull && (
        <Alert
          type="warning"
          message={`Up to ${TODO_LIMIT} todos, delete one in the Todo screen first.`}
          style={{ marginBottom: 12 }}
        />
      )}
      <Form<TodoFormValues>
        form={form}
        layout="vertical"
        initialValues={{
          title: linked?.title ?? defaultTitle,
          note: linked?.note,
        }}
      >
        <Form.Item
          label="Title"
          name="title"
          rules={[
            { required: true, whitespace: true, message: "Title is required" },
          ]}
        >
          <Input maxLength={TODO_TITLE_MAX} showCount />
        </Form.Item>
        <Form.Item label="Character" htmlFor="todoCharacterId">
          <Select
            id="todoCharacterId"
            allowClear
            value={characterId}
            onChange={setCharacterId}
            showSearch
            optionFilterProp="label"
            placeholder="Select character (optional)"
            options={characters.map((item) => ({
              value: item.id,
              label: `${item.name} - Lv.${item.level} ${
                getClassById(item.classId)?.name ?? ""
              }`,
            }))}
            notFoundContent="No character yet, add one in the Character screen"
          />
        </Form.Item>
        <Form.Item label="Note" name="note">
          <Input.TextArea
            maxLength={TODO_NOTE_MAX}
            showCount
            autoSize={{ minRows: 2, maxRows: 4 }}
          />
        </Form.Item>
      </Form>
      <Text type="secondary">
        {Object.keys(materials).length} material(s) and the calculator inputs
        are saved. Load it from the Todo screen to see the details again.
      </Text>
    </Modal>
  );
};

interface TodoSaveButtonProps {
  tabKey: string;
  // Which of the tab's calculators, for tabs that have several.
  section?: string;
  // The calculator's result, e.g. what MaterialListTable shows.
  materials: object;
  // The calculator's inputs, read back by the same calculator on Load.
  state: TodoCalculatorState;
  // The todo the calculator was opened with (useTodoLoad).
  loaded?: TodoEntry;
  defaultTitle?: string;
  disabled?: boolean;
  // Warnings and details not already given through TodoPanelContext, from
  // screens that don't use a calculator panel.
  warnings?: string[];
  details?: string[];
}

// "Save to Todo" for any calculator: keeps its inputs and material totals in
// the Todo screen, optionally for a character.
const TodoSaveButton = ({
  tabKey,
  section,
  materials,
  state,
  loaded,
  defaultTitle,
  disabled,
  warnings = [],
  details = [],
}: TodoSaveButtonProps) => {
  const panel = useContext(TodoPanelContext);
  const [messageApi, messageContextHolder] = message.useMessage();
  const [isOpen, setIsOpen] = useState(false);
  const [linkedId, setLinkedId] = useState(loaded?.id);
  // Looked up live: the todo may have been renamed or deleted since.
  const linked = useAppSelector((root) =>
    root.Todo.entries.find((item) => item.id === linkedId),
  );
  const totals = toMaterials(materials);
  const isEmpty = Object.keys(totals).length === 0;

  // Inline, to sit in a Material List header (MaterialListHeader).
  return (
    <>
      {messageContextHolder}
      <Tooltip title={isEmpty ? "Nothing to save yet" : undefined}>
        <Button
          type="primary"
          size="small"
          icon={<CarryOutOutlined />}
          disabled={disabled || isEmpty}
          onClick={() => setIsOpen(true)}
        >
          Save to Todo
        </Button>
      </Tooltip>
      {isOpen && (
        <TodoSaveModal
          tabKey={tabKey}
          section={section}
          materials={totals}
          warnings={toWarnings([...panel.warnings, ...warnings])}
          details={toDetails([...panel.details, ...details])}
          state={state}
          linked={linked}
          defaultTitle={defaultTitle ?? (section ? `${tabKey} - ${section}` : tabKey)}
          onSaved={(id) => {
            setLinkedId(id);
            messageApi.success("Saved to Todo");
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default TodoSaveButton;
