import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  theme,
} from "antd";
import { ColumnsType } from "antd/es/table";
import { useState } from "react";
import ReorderListModal from "../../../components/ReorderListModal";
import {
  CHARACTER_GROUP_LIMIT,
  CHARACTER_GROUP_NAME_MAX_LENGTH,
} from "../../../constants/Character.constants";
import { getClassById } from "../../../data/character/ClassData";
import { useAppDispatch, useAppSelector } from "../../../hooks";
import useCharacterNavigation from "../../../hooks/useCharacterNavigation";
import {
  Character,
  CharacterGroup,
} from "../../../interface/Account.interface";
import {
  addCharacterGroup,
  deleteCharacterGroup,
  reorderCharacterGroups,
  updateCharacterGroup,
} from "../../../slice/Character.reducer";
import { isNameTaken } from "../../../utils/characterStorage.util";
const { Text } = Typography;

// An ID's characters, under its row. A plain table rather than an antd
// Table: every ID is expanded at once, and a nested antd Table each was most
// of this screen's render time.
const MemberTable = ({
  members,
  mainCharacterId,
  onDetails,
}: {
  members: Character[];
  mainCharacterId?: string;
  onDetails: (characterId: string) => void;
}) => {
  const { token } = theme.useToken();
  const cell: React.CSSProperties = {
    padding: "6px 8px",
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
    textAlign: "left",
  };
  const head: React.CSSProperties = {
    ...cell,
    fontWeight: 600,
    background: token.colorFillAlter,
  };
  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        color: token.colorText,
      }}
    >
      <thead>
        <tr>
          <th style={head}>Name</th>
          <th style={head}>Level</th>
          <th style={head}>Class</th>
          <th style={head}>Action</th>
        </tr>
      </thead>
      <tbody>
        {members.map(({ id, name, level, classId }) => (
          <tr key={id}>
            <td style={cell}>
              <Space size={4}>
                {name}
                {id === mainCharacterId && <Tag color="gold">Main</Tag>}
              </Space>
            </td>
            <td style={cell}>{level}</td>
            <td style={cell}>{getClassById(classId)?.name ?? classId}</td>
            <td style={cell}>
              <Button size="small" onClick={() => onDetails(id)}>
                Details
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

interface GroupFormValues {
  name: string;
}

const CharacterIdContent = () => {
  const dispatch = useAppDispatch();
  const openCharacterScreen = useCharacterNavigation();
  const [form] = Form.useForm<GroupFormValues>();
  const [modal, modalContextHolder] = Modal.useModal();

  const { characters, groups, mainCharacterId } = useAppSelector(
    (state) => state.Character,
  );
  // undefined: closed, null: adding, otherwise: renaming that group.
  const [editingGroup, setEditingGroup] = useState<
    CharacterGroup | null | undefined
  >(undefined);
  const [isReorderOpen, setIsReorderOpen] = useState(false);

  const isFull = groups.length >= CHARACTER_GROUP_LIMIT;
  const getMembers = (groupId: string) =>
    characters.filter((item) => item.groupId === groupId);
  const unassignedCount = characters.filter((item) => !item.groupId).length;

  const openForm = (group: CharacterGroup | null) => {
    form.resetFields();
    form.setFieldsValue({ name: group?.name ?? "" });
    setEditingGroup(group);
  };

  const onSubmit = async () => {
    let values: GroupFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const name = values.name.trim();
    if (editingGroup) {
      dispatch(updateCharacterGroup({ id: editingGroup.id, name }));
    } else {
      dispatch(addCharacterGroup(name));
    }
    setEditingGroup(undefined);
  };

  const onDelete = (group: CharacterGroup) => {
    const memberCount = getMembers(group.id).length;
    modal.confirm({
      title: `Delete ${group.name}?`,
      content: memberCount
        ? `${memberCount} character(s) are attached to this ID. Proceed anyway? They will be kept, but without an ID.`
        : "This ID has no character attached.",
      okText: memberCount ? "Yes" : "Delete",
      okButtonProps: { danger: true },
      cancelText: memberCount ? "No" : "Cancel",
      onOk: () => {
        dispatch(deleteCharacterGroup(group.id));
      },
    });
  };

  const groupColumns: ColumnsType<CharacterGroup> = [
    {
      title: "ID",
      dataIndex: "name",
      render: (name) => <Text strong>{name}</Text>,
    },
    {
      title: "Characters",
      key: "count",
      render: (_, { id }) => getMembers(id).length,
    },
    {
      title: "Action",
      key: "action",
      render: (_, group) => (
        <Space>
          <Button size="small" onClick={() => openForm(group)}>
            Rename
          </Button>
          <Button size="small" danger onClick={() => onDelete(group)}>
            Delete
          </Button>
        </Space>
      ),
    },
  ];


  return (
    <div style={{ overflowX: "auto" }}>
      {modalContextHolder}
      <Space
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text strong>
          IDs ({groups.length}/{CHARACTER_GROUP_LIMIT})
        </Text>
        <Space>
          <Tooltip title="Arrange ID order">
            <Button
              icon={<OrderedListOutlined />}
              disabled={groups.length < 2}
              onClick={() => setIsReorderOpen(true)}
            />
          </Tooltip>
          <Tooltip
            title={isFull ? `Limited to ${CHARACTER_GROUP_LIMIT} IDs` : ""}
          >
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={isFull}
              onClick={() => openForm(null)}
            >
              Add
            </Button>
          </Tooltip>
        </Space>
      </Space>
      <ReorderListModal
        title="Arrange IDs"
        open={isReorderOpen}
        items={groups.map((item) => ({
          id: item.id,
          content: (
            <>
              <Text>{item.name}</Text>
              <Text type="secondary">
                {getMembers(item.id).length} character(s)
              </Text>
            </>
          ),
        }))}
        onSave={(ids) => dispatch(reorderCharacterGroups(ids))}
        onClose={() => setIsReorderOpen(false)}
      />
      <Table
        columns={groupColumns}
        dataSource={groups}
        rowKey="id"
        pagination={false}
        locale={{ emptyText: "No ID yet, use Add to create one" }}
        expandable={{
          defaultExpandAllRows: true,
          expandedRowRender: (group) => {
            const members = getMembers(group.id);
            return members.length ? (
              <MemberTable
                members={members}
                mainCharacterId={mainCharacterId}
                onDetails={(id) => openCharacterScreen({ characterId: id })}
              />
            ) : (
              <Text type="secondary">No character attached</Text>
            );
          },
        }}
      />
      {unassignedCount > 0 && (
        <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
          {unassignedCount} character(s) have no ID. Attach one from the
          Character screen.
        </Text>
      )}

      <Modal
        title={editingGroup ? "Rename ID" : "Add ID"}
        open={editingGroup !== undefined}
        okText="Save"
        onOk={onSubmit}
        onCancel={() => setEditingGroup(undefined)}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item
            label="Name"
            name="name"
            rules={[
              { required: true, whitespace: true, message: "Name is required" },
              {
                validator: (_, value?: string) =>
                  value && isNameTaken(groups, value, editingGroup?.id)
                    ? Promise.reject(new Error("Name is already used"))
                    : Promise.resolve(),
              },
            ]}
          >
            <Input maxLength={CHARACTER_GROUP_NAME_MAX_LENGTH} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CharacterIdContent;
