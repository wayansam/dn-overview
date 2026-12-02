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
  Skeleton,
  Space,
  Spin,
  Tooltip,
  Typography,
  theme,
} from "antd";
import {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
// Plain spans rather than Typography: a long list has hundreds of these.
// Colours come from --todo-text(-secondary), set by the screen.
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
  const total = (
    <span style={{ whiteSpace: "nowrap", color: "var(--todo-text)" }}>
      {amount.toLocaleString()}
    </span>
  );
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
      <span style={{ color: "var(--todo-text-secondary)" }}>{name}</span>
      {warnedBy.length === 0 ? (
        total
      ) : (
        <Tooltip
          trigger={["hover", "click"]}
          title={`May need more for: ${countNames(warnedBy).join(", ")}`}
        >
          <Text
            type="warning"
            aria-label={`${amount.toLocaleString()}, may need more`}
            style={{ whiteSpace: "nowrap" }}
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

// Space kept under the screen inside the page area: the content card's
// bottom padding and margin (MainContent).
const PAGE_BOTTOM_GAP = 44;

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

// Placeholder cards shown while the list renders for the first time.
const TodoListSkeleton = () => (
  <Space
    direction="vertical"
    size={8}
    aria-label="Loading todos"
    style={{ width: "100%" }}
  >
    {[0, 1, 2].map((key) => (
      <Card size="small" key={key}>
        <Skeleton active title={{ width: "40%" }} paragraph={{ rows: 3 }} />
      </Card>
    ))}
  </Space>
);

// The actions take the todo, so the screen passes the same functions to
// every card and a memoized card only re-renders when its own todo changes.
interface TodoCardProps {
  entry: TodoEntry;
  character?: Character;
  isMain: boolean;
  onOpen: (entry: TodoEntry) => void;
  onEdit: (entry: TodoEntry) => void;
  onDelete: (entry: TodoEntry) => void;
}

const TodoCard = memo(function TodoCard({
  entry,
  character,
  isMain,
  onOpen,
  onEdit,
  onDelete,
}: TodoCardProps) {
  const dispatch = useAppDispatch();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButton = (
    <Button
      size="small"
      type="text"
      aria-label={`More actions for ${entry.title}`}
      icon={<MoreOutlined />}
      // Once mounted, the Dropdown opens and closes it.
      onClick={isMenuOpen ? undefined : () => setIsMenuOpen(true)}
    />
  );

  return (
    <Card
      size="small"
      aria-label={`Todo ${entry.title}`}
      style={{ opacity: entry.done ? 0.6 : 1 }}
    >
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
          {/* The browser's own tooltip (title) is far lighter than an antd
              Tooltip per card. */}
          <Link
            role="button"
            tabIndex={0}
            title="Open in the calculator with these inputs"
            aria-label={`Open ${entry.title} in calculator`}
            onClick={() => onOpen(entry)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen(entry);
              }
            }}
            style={{ display: "block", fontSize: 12 }}
          >
            {getCalculatorLabel(entry)} <ExportOutlined />
          </Link>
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
            <span style={{ fontSize: 12, color: "var(--todo-text-secondary)" }}>
              {formatDate(entry.updatedAt)}
            </span>
          </div>
          {entry.details && (
            <div style={{ marginTop: 4, fontSize: 13, color: "var(--todo-text)" }}>
              {entry.details.join(" · ")}
            </div>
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
              type="warning"
              style={{ display: "block", marginTop: 4, fontSize: 12 }}
            >
              <WarningOutlined /> {warning}
            </Text>
          ))}
        </div>
        {/* The menu mounts on first use: a Dropdown per card adds up on a
            long list. */}
        {isMenuOpen ? (
          <Dropdown
            open
            onOpenChange={setIsMenuOpen}
            trigger={["click"]}
            menu={{
              items: [
                {
                  key: "open",
                  label: "Open in calculator",
                  icon: <ExportOutlined />,
                  onClick: () => onOpen(entry),
                },
                {
                  key: "edit",
                  label: "Edit",
                  icon: <EditOutlined />,
                  onClick: () => onEdit(entry),
                },
                {
                  key: "delete",
                  label: "Delete",
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: () => onDelete(entry),
                },
              ],
            }}
          >
            {menuButton}
          </Dropdown>
        ) : (
          menuButton
        )}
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
});

const TodoContent = () => {
  const entries = useAppSelector((state) => state.Todo.entries);
  const { characters, mainCharacterId } = useAppSelector(
    (state) => state.Character,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [characterFilter, setCharacterFilter] = useState("");
  const [editing, setEditing] = useState<TodoEntry>();
  const dispatch = useAppDispatch();
  const openTodo = useTodoNavigation();
  const [modal, modalContextHolder] = Modal.useModal();
  const confirmDelete = useCallback(
    (entry: TodoEntry) =>
      modal.confirm({
        title: `Delete "${entry.title}"?`,
        okText: "Delete",
        okButtonProps: { danger: true },
        onOk: () => dispatch(deleteTodo(entry.id)),
      }),
    [modal, dispatch],
  );
  // Filtering follows the search in the background, so typing never waits
  // for the cards; the box shows a spinner until the list catches up.
  const query = useDeferredValue(search);
  const isSearching = query !== search;
  // The first paint shows a skeleton, then the cards fill in, so opening
  // the screen responds at once even with a long list.
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    startTransition(() => setIsReady(true));
  }, []);
  const { token } = theme.useToken();
  // Small screens show the list or the summary, so the summary isn't
  // pushed below a long list.
  const isWide = !!useBreakpoint().lg;
  const [view, setView] = useState<"todos" | "items">("todos");
  // The screen fills the visible page area exactly, so the page itself
  // never scrolls: the filters stay put and only the list (and, on wide
  // screens, the summary) scrolls, each in its own box.
  const root = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const element = root.current;
    const scroller = element && getScrollParent(element);
    if (!element || !scroller) return;
    // Re-measured on resize; setting the same value doesn't re-render.
    const update = () => {
      const top =
        element.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      const available = Math.floor(
        scroller.clientHeight - top - PAGE_BOTTOM_GAP,
      );
      // No room measured (e.g. not laid out): keep the normal flow.
      setHeight(available > 0 ? available : undefined);
    };
    update();
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(update);
    observer?.observe(scroller);
    return () => {
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, []);
  // A box of the remaining height that scrolls its own content, with a thin
  // scroll bar (.thin-scroll in index.css) in the theme's colours.
  const scrollBox = {
    className: "thin-scroll",
    style: {
      height: "100%",
      overflowY: "auto",
      // Room for the scroll bar beside the cards.
      paddingRight: 6,
      "--thin-scroll-thumb": token.colorFillSecondary,
      "--thin-scroll-thumb-hover": token.colorTextQuaternary,
    } as React.CSSProperties,
  };

  const getCharacter = (id?: string) =>
    characters.find((item) => item.id === id);
  // Title plus character, to tell same-titled todos apart.
  const getTodoName = (entry: TodoEntry) => {
    const character = getCharacter(entry.characterId);
    return character ? `${entry.title} (${character.name})` : entry.title;
  };

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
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
      if (!text) return true;
      return [
        entry.title,
        entry.note,
        ...(entry.details ?? []),
        getCalculatorLabel(entry),
        character?.name,
        ...Object.keys(entry.materials),
      ].some((field) => field?.toLowerCase().includes(text));
    });
  }, [entries, characters, query, status, characterFilter]);

  // Done todos are already taken care of, so they never add to the total.
  const pending = useMemo(
    () => filtered.filter((entry) => !entry.done),
    [filtered],
  );
  const summary = useMemo(() => sumTodoMaterials(pending), [pending]);
  const warnedCount = pending.filter((entry) => entry.warnings).length;

  const todoList = !isReady ? (
    <TodoListSkeleton />
  ) : filtered.length === 0 ? (
    <Empty description="No todo matches the search" />
  ) : (
    <Space
      direction="vertical"
      size={8}
      aria-busy={isSearching}
      style={{
        width: "100%",
        // Dimmed while a search catches up, so it reads as loading.
        opacity: isSearching ? 0.6 : 1,
        transition: "opacity 0.15s",
      }}
    >
      {filtered.map((entry) => {
        const character = getCharacter(entry.characterId);
        return (
          <TodoCard
            key={entry.id}
            entry={entry}
            character={character}
            isMain={!!character && character.id === mainCharacterId}
            onOpen={openTodo}
            onEdit={setEditing}
            onDelete={confirmDelete}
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
    <div
      ref={root}
      style={
        {
          ...(height !== undefined && {
            height,
            display: "flex",
            flexDirection: "column",
          }),
          // Text colours for the plain material lines (MaterialLine).
          "--todo-text": token.colorText,
          "--todo-text-secondary": token.colorTextSecondary,
        } as React.CSSProperties
      }
    >
      <div style={{ flex: "none", paddingBottom: 12 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            // Room for the small-screen switch below it.
            marginBottom: isWide ? 0 : 12,
          }}
        >
          <Input
            allowClear
            aria-label="Search todo"
            prefix={<SearchOutlined />}
            placeholder="Search title, item, note, material..."
            value={search}
            suffix={isSearching ? <Spin size="small" /> : <span />}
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
      ) : (
        <div style={{ flex: 1, minHeight: 0 }}>
          {isWide ? (
            <Row gutter={16} style={{ height: "100%" }}>
              <Col lg={16} xxl={17} style={{ height: "100%" }}>
                <div {...scrollBox}>{todoList}</div>
              </Col>
              <Col lg={8} xxl={7} style={{ height: "100%" }}>
                <div {...scrollBox}>{itemsNeeded}</div>
              </Col>
            </Row>
          ) : (
            <div {...scrollBox}>
              {view === "todos" ? todoList : itemsNeeded}
            </div>
          )}
        </div>
      )}
      {modalContextHolder}
      {editing && (
        <TodoEditModal entry={editing} onClose={() => setEditing(undefined)} />
      )}
    </div>
  );
};

export default TodoContent;
