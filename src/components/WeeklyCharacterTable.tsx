import {
  DownOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Checkbox,
  Descriptions,
  Empty,
  Grid,
  Modal,
  Select,
  Space,
  Table,
  Typography,
} from "antd";
import { ColumnsType } from "antd/es/table";
import { memo, useState } from "react";
import { getTasksByCategory } from "../data/task/TaskData";
import { useAppDispatch, useAppSelector } from "../hooks";
import { Character } from "../interface/Account.interface";
import {
  resetCharacterActivities,
  saveWeeklyCharacterSetting,
  setActivityCleared,
  setActivityFloor,
} from "../slice/Task.reducer";
import { formatDate } from "../utils/taskStorage.util";
const { Text } = Typography;
const { useBreakpoint } = Grid;

const ACTIVITIES = getTasksByCategory("weeklyCharacter");
type Activity = (typeof ACTIVITIES)[number];

const FLOOR_WIDTH: Record<string, number> = { fissionMaze: 150 };

// A table of every character re-renders often (each tick), so the cells are
// memoized and kept light: a cell only re-renders when its own values change.

// The browser's own tooltip (title) shows the clear date: an antd Tooltip
// per checkbox adds up over every character and activity.
const ActivityCheckbox = memo(function ActivityCheckbox({
  activity,
  characterId,
  date,
  label,
}: {
  activity: Activity;
  characterId: string;
  date?: string;
  // Shows the activity name next to the box (card layout).
  label?: string;
}) {
  const dispatch = useAppDispatch();
  return (
    <span title={date ? `Cleared ${formatDate(date)}` : undefined}>
      <Checkbox
        aria-label={activity.name}
        checked={!!date}
        onChange={(e) =>
          dispatch(
            setActivityCleared(characterId, activity.id, e.target.checked),
          )
        }
      >
        {label}
      </Checkbox>
    </span>
  );
});

// Starts as a plain button showing the floor and becomes the antd Select,
// already open, when first used: a full account has dozens of floor
// dropdowns, and most are never touched in a visit.
const FloorSelect = memo(function FloorSelect({
  activity,
  characterId,
  floor,
}: {
  activity: Activity;
  characterId: string;
  floor?: string;
}) {
  const dispatch = useAppDispatch();
  const [isActive, setIsActive] = useState(false);
  const width = FLOOR_WIDTH[activity.id] ?? 80;
  const label = `${activity.name} floor`;
  if (!activity.floors) return null;
  if (!isActive) {
    const floorLabel = activity.floors.find(
      (item) => item.value === floor,
    )?.label;
    return (
      <Button
        size="small"
        role="combobox"
        aria-expanded={false}
        aria-label={label}
        onClick={() => setIsActive(true)}
        style={{ width, justifyContent: "space-between", paddingInline: 7 }}
      >
        {floorLabel ?? <Text type="secondary">Floor</Text>}
        <DownOutlined style={{ fontSize: 10, opacity: 0.5 }} />
      </Button>
    );
  }
  return (
    <Select
      size="small"
      allowClear
      showSearch
      defaultOpen
      autoFocus
      optionFilterProp="label"
      placeholder="Floor"
      aria-label={label}
      options={activity.floors}
      value={floor}
      onChange={(value?: string) =>
        dispatch(
          setActivityFloor({
            characterId,
            activityId: activity.id,
            floor: value,
          }),
        )
      }
      popupMatchSelectWidth={false}
      style={{ width }}
    />
  );
});

const RowActions = memo(function RowActions({
  character,
  hasClears,
  onDetails,
}: {
  character: Character;
  hasClears: boolean;
  onDetails: (character: Character) => void;
}) {
  const dispatch = useAppDispatch();
  return (
    <Space size={4}>
      <Button size="small" onClick={() => onDetails(character)}>
        Details
      </Button>
      <Button
        size="small"
        disabled={!hasClears}
        onClick={() => dispatch(resetCharacterActivities(character.id))}
      >
        Reset
      </Button>
    </Space>
  );
});

// Every character as a row, with a checkbox per activity. Excluded
// characters show "-" for that activity. Small screens show one card per
// character instead, with one line per activity.
const WeeklyCharacterTable = () => {
  const isCompact = !useBreakpoint().md;
  const characters = useAppSelector((state) => state.Character.characters);
  const {
    characterClears,
    characterFloors,
    excludedCharacters,
    hiddenActivities,
  } = useAppSelector((state) => state.Task);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [detailCharacter, setDetailCharacter] = useState<Character>();

  const isExcluded = (activityId: string, characterId: string) =>
    !!excludedCharacters[activityId]?.includes(characterId);

  const getFloorLabel = (activityId: string, characterId: string) => {
    const floor = characterFloors[characterId]?.[activityId];
    return ACTIVITIES.find((item) => item.id === activityId)?.floors?.find(
      (item) => item.value === floor,
    )?.label;
  };

  const shownActivities = ACTIVITIES.filter(
    (activity) => !hiddenActivities.includes(activity.id),
  );

  const renderCheckbox = (
    activity: Activity,
    characterId: string,
    label?: string,
  ) => (
    <ActivityCheckbox
      activity={activity}
      characterId={characterId}
      date={characterClears[characterId]?.[activity.id]}
      label={label}
    />
  );

  const renderFloor = (activity: Activity, id: string) =>
    activity.floors && (
      <FloorSelect
        activity={activity}
        characterId={id}
        floor={characterFloors[id]?.[activity.id]}
      />
    );

  const renderActions = (character: Character) => (
    <RowActions
      character={character}
      hasClears={!!characterClears[character.id]}
      onDetails={setDetailCharacter}
    />
  );

  // Name and actions stay pinned, so when the activities overflow (tablets)
  // the table shows a scroll shadow and each row stays readable.
  const columns: ColumnsType<Character> = [
    { title: "Character", dataIndex: "name", key: "name", fixed: "left" },
    ...shownActivities.map((activity): ColumnsType<Character>[number] => ({
      title: activity.name,
      key: activity.id,
      align: "center",
      render: (_, { id }) =>
        isExcluded(activity.id, id) ? (
          "-"
        ) : (
          <Space size={8}>
            {renderCheckbox(activity, id)}
            {renderFloor(activity, id)}
          </Space>
        ),
    })),
    {
      title: "Action",
      key: "action",
      fixed: "right",
      render: (_, character) => renderActions(character),
    },
  ];

  const cards = characters.length ? (
    <Space direction="vertical" size={8} style={{ width: "100%" }}>
      {characters.map((character) => (
        <Card
          key={character.id}
          size="small"
          title={character.name}
          extra={renderActions(character)}
        >
          {shownActivities.length ? (
            shownActivities.map((activity) => (
              <div
                key={activity.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  minHeight: 32,
                }}
              >
                {isExcluded(activity.id, character.id) ? (
                  <>
                    <Text type="secondary">{activity.name}</Text>
                    <Text type="secondary">-</Text>
                  </>
                ) : (
                  <>
                    {renderCheckbox(activity, character.id, activity.name)}
                    {renderFloor(activity, character.id)}
                  </>
                )}
              </div>
            ))
          ) : (
            <Text type="secondary">Every activity is hidden</Text>
          )}
        </Card>
      ))}
    </Space>
  ) : (
    <Empty description="No character yet, add one in the Character screen" />
  );

  return (
    <section aria-label="Weekly [Character]" style={{ marginBottom: 24 }}>
      <Space
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text strong>Weekly [Character]</Text>
        <Button
          icon={<SettingOutlined />}
          onClick={() => setIsCustomizeOpen(true)}
        >
          Customize
        </Button>
      </Space>
      {isCompact ? (
        cards
      ) : (
        <Table
          columns={columns}
          dataSource={characters}
          rowKey="id"
          scroll={{ x: true }}
          pagination={false}
          locale={{
            emptyText: "No character yet, add one in the Character screen",
          }}
          size={"small"}
        />
      )}
      {isCustomizeOpen && (
        <CustomizeModal onClose={() => setIsCustomizeOpen(false)} />
      )}
      <Modal
        open={!!detailCharacter}
        title={detailCharacter?.name}
        footer={null}
        onCancel={() => setDetailCharacter(undefined)}
      >
        {detailCharacter && (
          <Descriptions size="small" column={1} bordered>
            {ACTIVITIES.map((activity) => (
              <Descriptions.Item key={activity.id} label={activity.name}>
                {isExcluded(activity.id, detailCharacter.id) ? (
                  <Text type="secondary">Excluded</Text>
                ) : (
                  <>
                    {formatDate(
                      characterClears[detailCharacter.id]?.[activity.id],
                    )}
                    {getFloorLabel(activity.id, detailCharacter.id) && (
                      <Text type="secondary">
                        {" "}
                        ({getFloorLabel(activity.id, detailCharacter.id)})
                      </Text>
                    )}
                  </>
                )}
              </Descriptions.Item>
            ))}
          </Descriptions>
        )}
      </Modal>
    </section>
  );
};

// Mounted only while open, so it always starts from the saved exclusions.
const CustomizeModal = ({ onClose }: { onClose: () => void }) => {
  const dispatch = useAppDispatch();
  const characters = useAppSelector((state) => state.Character.characters);
  const { excludedCharacters, hiddenActivities } = useAppSelector(
    (state) => state.Task,
  );
  // Deleted characters are dropped from the lists.
  const [excluded, setExcluded] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      ACTIVITIES.map((activity) => [
        activity.id,
        (excludedCharacters[activity.id] ?? []).filter((id) =>
          characters.some((item) => item.id === id),
        ),
      ]),
    ),
  );
  const [hidden, setHidden] = useState<string[]>(hiddenActivities);
  const options = characters.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const setActivityExcluded = (activityId: string, ids: string[]) =>
    setExcluded({ ...excluded, [activityId]: ids });

  const toggleHidden = (activityId: string) =>
    setHidden(
      hidden.includes(activityId)
        ? hidden.filter((id) => id !== activityId)
        : [...hidden, activityId],
    );

  return (
    <Modal
      open
      title="Customize Weekly Character"
      okText="Save"
      onOk={() => {
        dispatch(
          saveWeeklyCharacterSetting({
            excludedCharacters: excluded,
            // Keep the table's column order.
            hiddenActivities: ACTIVITIES.map((item) => item.id).filter((id) =>
              hidden.includes(id),
            ),
          }),
        );
        onClose();
      }}
      onCancel={onClose}
    >
      <Text type="secondary">
        Excluded characters show "-" instead of a checkbox. Hidden activities
        are left out of the table.
      </Text>
      <Space
        direction="vertical"
        size={16}
        style={{ width: "100%", marginTop: 12 }}
      >
        {ACTIVITIES.map((activity) => {
          const isHidden = hidden.includes(activity.id);
          const ids = excluded[activity.id] ?? [];
          return (
            <div key={activity.id} data-activity={activity.id}>
              <Space
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  marginBottom: 4,
                }}
              >
                <label htmlFor={`exclude-${activity.id}`}>
                  {activity.name}: excluded characters
                  {isHidden && <Text type="secondary"> (hidden)</Text>}
                </label>
                <Space size={0}>
                  <Button
                    size="small"
                    type="link"
                    disabled={
                      !characters.length || ids.length === characters.length
                    }
                    onClick={() =>
                      setActivityExcluded(
                        activity.id,
                        characters.map((item) => item.id),
                      )
                    }
                  >
                    Add All
                  </Button>
                  <Button
                    size="small"
                    type="link"
                    icon={isHidden ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                    onClick={() => toggleHidden(activity.id)}
                  >
                    {isHidden ? "Show" : "Hide"}
                  </Button>
                </Space>
              </Space>
              <Select
                id={`exclude-${activity.id}`}
                mode="multiple"
                allowClear
                maxTagCount="responsive"
                placeholder="None excluded"
                optionFilterProp="label"
                options={options}
                value={ids}
                onChange={(value: string[]) =>
                  setActivityExcluded(activity.id, value)
                }
                style={{ width: "100%" }}
              />
            </div>
          );
        })}
      </Space>
    </Modal>
  );
};

export default WeeklyCharacterTable;
