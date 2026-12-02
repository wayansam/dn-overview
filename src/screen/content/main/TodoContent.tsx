import {
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
  MoreOutlined,
  SearchOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Checkbox,
  Col,
  Dropdown,
  Empty,
  Form,
  Grid,
  Input,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Tooltip,
  Typography,
  theme,
} from "antd";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import CharacterNameLabel from "../../../components/CharacterNameLabel";
import TodoTransfer from "../../../components/TodoTransfer";
import { TAB_GROUP_LIST } from "../../../constants/Common.constants";
import {
  TODO_LIMIT,
  TODO_NOTE_MAX,
  TODO_TITLE_MAX,
} from "../../../constants/Todo.constants";
import { getClassById } from "../../../data/character/ClassData";
import { useAppDispatch, useAppSelector } from "../../../hooks";
import useTodoNavigation from "../../../hooks/useTodoNavigation";
import { Character } from "../../../interface/Account.interface";
import { TodoEntry } from "../../../interface/Todo.interface";
import { deleteTodo, updateTodo } from "../../../slice/Todo.reducer";
import { formatDate } from "../../../utils/taskStorage.util";
import { sumTodoMaterials } from "../../../utils/todoStorage.util";
const { Text, Link } = Typography;
const { useBreakpoint } = Grid;

type StatusFilter = "active" | "done" | "all";
// "" = every character, NO_CHARACTER = todos without one (or whose
// character was deleted).
const NO_CHARACTER = "__none__";

// "Name ...... 1,234" on one line; the name wraps, the amount doesn't.
// `warnedBy` (the summary only): the todos with warnings that need this
// material, by name, marking the amount as one that may need to be higher.
const MaterialLine = ({
  name,
  amount,
  warnedBy = [],
}: {
  name: string;
  amount: number;
  warnedBy?: string[];
}) => {
  const { token } = theme.useToken();
  const total = (
    <Text style={{ whiteSpace: "nowrap" }}>{amount.toLocaleString()}</Text>
  );
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
      <Text type="secondary">{name}</Text>
      {warnedBy.length === 0 ? (
        total
      ) : (
        <Tooltip
          trigger={["hover", "click"]}
          title={`May need more for: ${countNames(warnedBy).join(", ")}`}
        >
          <Text
            aria-label={`${amount.toLocaleString()}, may need more`}
            style={{ whiteSpace: "nowrap", color: token.colorWarningText }}
          >
            <WarningOutlined /> {amount.toLocaleString()}
          </Text>
        </Tooltip>
      )}
    </div>
  );
};

// "Gold Dragon ×2" for names that repeat, in first-seen order.
const countNames = (names: string[]) => {
  const counts = new Map<string, number>();
  names.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1));
  return Array.from(counts, ([name, count]) =>
    count > 1 ? `${name} ×${count}` : name,
  );
};

// "Equipment · Ancient", plus the calculator within the tab when it has
// several.
const getCalculatorLabel = ({ tabKey, section }: TodoEntry) => {
  const group = TAB_GROUP_LIST.find((item) =>
    item.children.some((child) => child.key === tabKey),
  );
  return [group?.name, tabKey, section].filter(Boolean).join(" · ");
};

// Space kept under the wide-screen summary when it scrolls on its own.
const SUMMARY_BOTTOM_GAP = 16;

// The element the page scrolls in (the layout's content area).
const getScrollParent = (element: HTMLElement) => {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return undefined;
};

interface TodoEditValues {
  title: string;
  note?: string;
}

// Mounted only while open, so every open starts from the todo.
const TodoEditModal = ({
  entry,
  onClose,
}: {
  entry: TodoEntry;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();
  const [form] = Form.useForm<TodoEditValues>();
  const characters = useAppSelector((state) => state.Character.characters);
  // Outside the form, see TaskFormModal.
  const [characterId, setCharacterId] = useState(
    characters.some((item) => item.id === entry.characterId)
      ? entry.characterId
      : undefined,
  );

  const onSubmit = async () => {
    let values: TodoEditValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    dispatch(
      updateTodo(entry.id, {
        title: values.title.trim(),
        note: values.note?.trim() || undefined,
        characterId,
      }),
    );
    onClose();
  };

  return (
    <Modal open title="Edit Todo" okText="Save" onOk={onSubmit} onCancel={onClose}>
      <Form<TodoEditValues>
        form={form}
        layout="vertical"
        initialValues={{ title: entry.title, note: entry.note }}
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
        <Form.Item label="Character" htmlFor="todoEditCharacterId">
          <Select
            id="todoEditCharacterId"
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
        To change the materials, open it in the calculator, adjust it and
        save it again.
      </Text>
    </Modal>
  );
};

interface TodoCardProps {
  entry: TodoEntry;
  character?: Character;
  isMain: boolean;
  onEdit: () => void;
}

const TodoCard = ({
  entry,
  character,
  isMain,
  onEdit,
}: TodoCardProps) => {
  const dispatch = useAppDispatch();
  const openTodo = useTodoNavigation();
  const { token } = theme.useToken();
  const [modal, modalContextHolder] = Modal.useModal();

  const confirmDelete = () =>
    modal.confirm({
      title: `Delete "${entry.title}"?`,
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => dispatch(deleteTodo(entry.id)),
    });

  return (
    <Card
      size="small"
      aria-label={`Todo ${entry.title}`}
      style={{ opacity: entry.done ? 0.6 : 1 }}
    >
      {modalContextHolder}
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Checkbox
          aria-label={`Done ${entry.title}`}
          checked={!!entry.done}
          onChange={(e) =>
            dispatch(
              updateTodo(entry.id, { done: e.target.checked || undefined }),
            )
          }
          style={{ marginTop: 2 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text strong delete={entry.done}>
            {entry.title}
          </Text>
          {/* A text link, unlike a link Button, wraps long calculator names. */}
          <Tooltip title="Open in the calculator with these inputs">
            <Link
              role="button"
              tabIndex={0}
              aria-label={`Open ${entry.title} in calculator`}
              onClick={() => openTodo(entry)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openTodo(entry);
                }
              }}
              style={{ display: "block", fontSize: 12 }}
            >
              {getCalculatorLabel(entry)} <ExportOutlined />
            </Link>
          </Tooltip>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            {character && (
              <CharacterNameLabel
                name={character.name}
                classId={character.classId}
                isMain={isMain}
              />
            )}
            <Text type="secondary" style={{ fontSize: 12 }}>
              {formatDate(entry.updatedAt)}
            </Text>
          </div>
          {entry.details && (
            <Text style={{ display: "block", marginTop: 4, fontSize: 13 }}>
              {entry.details.join(" · ")}
            </Text>
          )}
          {entry.note && (
            <Text
              type="secondary"
              italic
              style={{ display: "block", marginTop: 4, whiteSpace: "pre-wrap" }}
            >
              {entry.note}
            </Text>
          )}
          {entry.warnings?.map((warning) => (
            <Text
              key={warning}
              style={{
                display: "block",
                marginTop: 4,
                fontSize: 12,
                color: token.colorWarningText,
              }}
            >
              <WarningOutlined /> {warning}
            </Text>
          ))}
        </div>
        <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                {
                  key: "open",
                  label: "Open in calculator",
                  icon: <ExportOutlined />,
                  onClick: () => openTodo(entry),
                },
                {
                  key: "edit",
                  label: "Edit",
                  icon: <EditOutlined />,
                  onClick: onEdit,
                },
                {
                  key: "delete",
                  label: "Delete",
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: confirmDelete,
                },
              ],
            }}
          >
            <Button
              size="small"
              type="text"
              aria-label={`More actions for ${entry.title}`}
              icon={<MoreOutlined />}
            />
          </Dropdown>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
          columnGap: 24,
          rowGap: 2,
          marginTop: 8,
          marginLeft: 28,
        }}
      >
        {Object.entries(entry.materials).map(([name, amount]) => (
          <MaterialLine key={name} name={name} amount={amount} />
        ))}
      </div>
    </Card>
  );
};

const TodoContent = () => {
  const entries = useAppSelector((state) => state.Todo.entries);
  const { characters, mainCharacterId } = useAppSelector(
    (state) => state.Character,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [characterFilter, setCharacterFilter] = useState("");
  const [editing, setEditing] = useState<TodoEntry>();
  const { token } = theme.useToken();
  // Small screens show the list or the summary, so the summary isn't
  // pushed below a long list.
  const isWide = !!useBreakpoint().lg;
  const [view, setView] = useState<"todos" | "items">("todos");
  // The filters stay pinned at the top while the page scrolls (one scroll
  // bar, whatever the screen size); on wide screens the summary stays in
  // view just below them.
  const filterBar = useRef<HTMLDivElement>(null);
  const [filterBarHeight, setFilterBarHeight] = useState(0);
  // Sticky elements stop below the page area's top padding, which would
  // leave a gap the cards show through, so the bar is pulled up by it.
  const [pageTopPadding, setPageTopPadding] = useState(0);
  // The page area's visible height, to fit a long summary beside the list.
  const [pageHeight, setPageHeight] = useState(0);
  useLayoutEffect(() => {
    // Re-measured after each render and resize, as the filters may wrap.
    const update = () => {
      const bar = filterBar.current;
      if (!bar) return;
      setFilterBarHeight(bar.offsetHeight);
      const scroller = getScrollParent(bar);
      setPageTopPadding(
        scroller ? parseFloat(getComputedStyle(scroller).paddingTop) || 0 : 0,
      );
      setPageHeight(scroller?.clientHeight ?? 0);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  });

  const getCharacter = (id?: string) =>
    characters.find((item) => item.id === id);
  // Title plus character, to tell same-titled todos apart.
  const getTodoName = (entry: TodoEntry) => {
    const character = getCharacter(entry.characterId);
    return character ? `${entry.title} (${character.name})` : entry.title;
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (status === "active" && entry.done) return false;
      if (status === "done" && !entry.done) return false;
      const character = characters.find((item) => item.id === entry.characterId);
      if (characterFilter === NO_CHARACTER && character) return false;
      if (
        characterFilter &&
        characterFilter !== NO_CHARACTER &&
        character?.id !== characterFilter
      ) {
        return false;
      }
      if (!query) return true;
      return [
        entry.title,
        entry.note,
        ...(entry.details ?? []),
        getCalculatorLabel(entry),
        character?.name,
        ...Object.keys(entry.materials),
      ].some((text) => text?.toLowerCase().includes(query));
    });
  }, [entries, characters, search, status, characterFilter]);

  // Done todos are already taken care of, so they never add to the total.
  const pending = useMemo(
    () => filtered.filter((entry) => !entry.done),
    [filtered],
  );
  const summary = useMemo(() => sumTodoMaterials(pending), [pending]);
  const warnedCount = pending.filter((entry) => entry.warnings).length;

  const todoList =
    filtered.length === 0 ? (
      <Empty description="No todo matches the search" />
    ) : (
      <Space direction="vertical" size={8} style={{ width: "100%" }}>
        {filtered.map((entry) => {
          const character = getCharacter(entry.characterId);
          return (
            <TodoCard
              key={entry.id}
              entry={entry}
              character={character}
              isMain={!!character && character.id === mainCharacterId}
              onEdit={() => setEditing(entry)}
            />
          );
        })}
      </Space>
    );

  const itemsNeeded = (
    <section
      aria-label="Items needed"
      style={{
        padding: 12,
        borderRadius: token.borderRadiusLG,
        background: token.colorFillQuaternary,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <Text strong>Items needed</Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {pending.length} active todo(s)
        </Text>
      </div>
      {summary.length === 0 ? (
        <Text type="secondary">Nothing needed</Text>
      ) : (
        <Space direction="vertical" size={4} style={{ width: "100%" }}>
          {summary.map(({ name, amount, warnedBy }) => (
            <MaterialLine
              key={name}
              name={name}
              amount={amount}
              warnedBy={warnedBy.map(getTodoName)}
            />
          ))}
        </Space>
      )}
      {warnedCount > 0 && (
        <Text
          style={{
            display: "block",
            marginTop: 8,
            fontSize: 12,
            color: token.colorWarningText,
          }}
        >
          <WarningOutlined /> Marked items may need more: {warnedCount}{" "}
          todo(s) have warnings, e.g. an attempt might fail. Tap an amount to
          see which.
        </Text>
      )}
    </section>
  );

  return (
    <div>
      <div
        ref={filterBar}
        style={{
          position: "sticky",
          top: -pageTopPadding,
          zIndex: 2,
          // Covers the cards scrolling underneath, with a little room above
          // once pinned.
          background: token.colorBgContainer,
          paddingTop: 8,
          marginTop: -8,
          paddingBottom: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Input
            allowClear
            aria-label="Search todo"
            prefix={<SearchOutlined />}
            placeholder="Search title, item, note, material..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={isWide ? { width: 320 } : { flex: "1 1 100%" }}
          />
          <Select
            aria-label="Filter by character"
            value={characterFilter}
            onChange={setCharacterFilter}
            style={isWide ? { width: 170 } : { flex: "1 1 120px", minWidth: 0 }}
            showSearch
            optionFilterProp="label"
            options={[
              { value: "", label: "All characters" },
              { value: NO_CHARACTER, label: "No character" },
              ...characters.map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
          <Segmented<StatusFilter>
            value={status}
            onChange={setStatus}
            options={[
              { label: "Active", value: "active" },
              { label: "Done", value: "done" },
              { label: "All", value: "all" },
            ]}
          />
          {isWide && <div style={{ flex: 1 }} />}
          {/* Kept together so a wrap doesn't split them. */}
          <Space size={8}>
            <Text type="secondary">
              {entries.length}/{TODO_LIMIT}
            </Text>
            <TodoTransfer compact={!isWide} />
          </Space>
        </div>
        {entries.length > 0 && !isWide && (
          <Segmented
            block
            value={view}
            onChange={setView}
            options={[
              { label: `Todos (${filtered.length})`, value: "todos" },
              {
                label: `Items needed (${summary.length})`,
                value: "items",
              },
            ]}
          />
        )}
      </div>

      {entries.length === 0 ? (
        <Empty
          description={
            <>
              No todo yet.
              <br />
              Fill in a calculator, then use Save to Todo at its Material List
              heading. The calculator name on the todo opens it again with the
              same inputs.
            </>
          }
        />
      ) : isWide ? (
        <Row gutter={[16, 16]}>
          <Col lg={16} xxl={17}>
            {todoList}
          </Col>
          <Col lg={8} xxl={7}>
            <div
              style={{
                position: "sticky",
                top: filterBarHeight - pageTopPadding,
                // A summary taller than the space under the filters scrolls
                // on its own, rather than only once the list ends.
                maxHeight: pageHeight
                  ? pageHeight - filterBarHeight - SUMMARY_BOTTOM_GAP
                  : undefined,
                overflowY: "auto",
              }}
            >
              {itemsNeeded}
            </div>
          </Col>
        </Row>
      ) : view === "todos" ? (
        todoList
      ) : (
        itemsNeeded
      )}
      {editing && (
        <TodoEditModal entry={editing} onClose={() => setEditing(undefined)} />
      )}
    </div>
  );
};

export default TodoContent;
