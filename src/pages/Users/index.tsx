import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Form,
  Input,
  Select,
  Button,
  Table,
  Tag,
  Space,
  Modal,
  Popconfirm,
  Alert,
  message,
} from 'antd';
import {
  UserAddOutlined,
  TeamOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AutoContext';
import Header from '../../components/Header';
import type { User } from '../../types';
import { getUsers, createUser, updateUser, deleteUser } from './service';
import './styles.less';

interface UserRecord extends User {
  phone?: string;
  createdAt?: string;
}

const Users = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    displayName: string;
    username: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();

  if (user?.userType !== 'sa') {
    return <Navigate to="/" replace />;
  }

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await getUsers();
      setUsers(Array.isArray(res) ? res : []);
    } catch {
      message.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (values: any) => {
    setSubmitting(true);
    setCreateError(null);
    try {
      await createUser({
        username: values.username.trim(),
        password: values.password,
        displayName: values.displayName.trim(),
        email: values.email.trim(),
        userType: values.userType || 'a',
        phone: values.phone?.trim() || undefined,
        upiId: values.upiId?.trim() || undefined,
      });
      setCreatedCreds({
        displayName: values.displayName.trim(),
        username: values.username.trim(),
        password: values.password,
      });
      setCopied(false);
      createForm.resetFields();
      fetchUsers();
    } catch (error: any) {
      let errMsg = error?.data?.message;
      if (!errMsg && error?.response) {
        try {
          const body = await error.response.clone().json();
          errMsg = body?.message;
        } catch {
          // ignore parse failure
        }
      }
      errMsg = errMsg || error?.message || 'Failed to create user';
      setCreateError(errMsg);
      message.error(errMsg);

      const lower = errMsg.toLowerCase();
      if (lower.includes('username')) {
        createForm.setFields([{ name: 'username', errors: [errMsg] }]);
      } else if (lower.includes('email')) {
        createForm.setFields([{ name: 'email', errors: [errMsg] }]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCreds) return;
    const shareText =
      `SplitPay Login Credentials for ${createdCreds.displayName}\n` +
      `URL: ${window.location.origin}/login\n` +
      `Username: ${createdCreds.username}\n` +
      `Password: ${createdCreds.password}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      message.success('Credentials copied to clipboard!');
    } catch {
      message.error('Failed to copy to clipboard');
    }
  };

  const openEditModal = (record: UserRecord) => {
    setEditingUser(record);
    editForm.setFieldsValue({
      displayName: record.displayName,
      email: record.email,
      userType: record.userType,
      phone: record.phone || '',
      upiId: record.upiId || '',
      password: '',
    });
  };

  const handleEditSave = async (values: any) => {
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      const payload: any = {
        displayName: values.displayName.trim(),
        email: values.email.trim(),
        userType: values.userType,
        phone: values.phone?.trim() || '',
        upiId: values.upiId?.trim() || '',
      };
      if (values.password) {
        payload.password = values.password;
      }
      await updateUser(editingUser.id, payload);
      message.success('User updated successfully');
      setEditingUser(null);
      fetchUsers();
    } catch (error: any) {
      message.error(error?.data?.message || 'Failed to update user');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteUser(userId);
      message.success('User deleted');
      fetchUsers();
    } catch (error: any) {
      message.error(error?.data?.message || 'Failed to delete user');
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'displayName',
      key: 'displayName',
      render: (text: string, record: UserRecord) => (
        <div>
          <div style={{ fontWeight: 600 }}>{text}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>@{record.username}</div>
        </div>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'userType',
      key: 'userType',
      render: (role: string) =>
        role === 'sa' ? <Tag color="cyan">Super Admin</Tag> : <Tag color="default">Member</Tag>,
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      render: (phone?: string) => phone || '—',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: UserRecord) => (
        <Space size="small">
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          />
          {record.id !== user?.id && (
            <Popconfirm
              title={`Delete ${record.username}?`}
              onConfirm={() => handleDeleteUser(record.id)}
              okText="Delete"
              cancelText="Cancel"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container users-page">
      <Header title="User Management" />

      <div className="users-card glass-card animate-fade-in-up">
        <h2 className="section-title">
          <UserAddOutlined style={{ color: '#00d4aa' }} /> Create New User Login
        </h2>

        <Form
          form={createForm}
          layout="vertical"
          initialValues={{ userType: 'a' }}
          onFinish={handleCreateUser}
        >
          <div className="form-grid">
            <Form.Item
              name="username"
              label="Username"
              rules={[{ required: true, message: 'Username is required' }]}
            >
              <Input placeholder="e.g. rahul" />
            </Form.Item>

            <Form.Item
              name="displayName"
              label="Display Name"
              rules={[{ required: true, message: 'Display name is required' }]}
            >
              <Input placeholder="e.g. Rahul" />
            </Form.Item>

            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: 'Email is required' },
                { type: 'email', message: 'Enter a valid email' },
              ]}
            >
              <Input placeholder="e.g. rahul@gmail.com" />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true, message: 'Password is required' },
                { min: 4, message: 'Minimum 4 characters' },
              ]}
            >
              <Input.Password placeholder="Set login password" />
            </Form.Item>

            <Form.Item name="userType" label="Role">
              <Select
                options={[
                  { value: 'a', label: 'Member (a)' },
                  { value: 'sa', label: 'Super Admin (sa)' },
                ]}
              />
            </Form.Item>

            <Form.Item name="phone" label="Phone (Optional)">
              <Input placeholder="e.g. 919876543210" />
            </Form.Item>
          </div>

          <Form.Item name="upiId" label="UPI ID (Optional)" style={{ marginBottom: 16 }}>
            <Input placeholder="e.g. rahul@okaxis" />
          </Form.Item>

          {createError && (
            <Alert
              type="error"
              showIcon
              closable
              message="Could not create user"
              description={createError}
              onClose={() => setCreateError(null)}
              style={{ marginBottom: 14 }}
            />
          )}

          <Button type="primary" htmlType="submit" loading={submitting} icon={<UserAddOutlined />} block>
            Create User Credentials
          </Button>
        </Form>
      </div>

      <div className="users-card glass-card animate-fade-in-up">
        <h2 className="section-title">
          <TeamOutlined style={{ color: '#00d4aa' }} /> Existing Users ({users.length})
        </h2>

        <div className="table-wrapper">
          <Table
            columns={columns}
            dataSource={users}
            rowKey="id"
            loading={loading}
            pagination={false}
            size="small"
            scroll={{ x: 'max-content' }}
          />
        </div>
      </div>

      <Modal
        title={`Edit User: ${editingUser?.username || ''}`}
        open={!!editingUser}
        onCancel={() => setEditingUser(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleEditSave} style={{ marginTop: 16 }}>
          <Form.Item
            name="displayName"
            label="Display Name"
            rules={[{ required: true, message: 'Display name is required' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Email is required' },
              { type: 'email', message: 'Enter a valid email' },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="userType" label="Role">
            <Select
              options={[
                { value: 'a', label: 'Member (a)' },
                { value: 'sa', label: 'Super Admin (sa)' },
              ]}
            />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input placeholder="91XXXXXXXXXX" />
          </Form.Item>
          <Form.Item name="upiId" label="UPI ID">
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="New Password (leave blank to keep current)"
            rules={[{ min: 4, message: 'Minimum 4 characters' }]}
          >
            <Input.Password placeholder="Leave blank to keep unchanged" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button onClick={() => setEditingUser(null)} style={{ marginRight: 8 }}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={savingEdit}>
              Save Changes
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircleOutlined style={{ color: '#00d4aa' }} />
            User Created Successfully
          </span>
        }
        open={!!createdCreds}
        onCancel={() => setCreatedCreds(null)}
        footer={[
          <Button
            key="copy"
            type="primary"
            icon={<CopyOutlined />}
            onClick={handleCopyCredentials}
          >
            {copied ? 'Copied!' : 'Copy Username & Password'}
          </Button>,
          <Button key="close" onClick={() => setCreatedCreds(null)}>
            Done
          </Button>,
        ]}
        destroyOnClose
      >
        {createdCreds && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              lineHeight: 1.8,
            }}
          >
            <div><strong>Name:</strong> {createdCreds.displayName}</div>
            <div><strong>Username:</strong> <code>{createdCreds.username}</code></div>
            <div><strong>Password:</strong> <code>{createdCreds.password}</code></div>
            <div><strong>Login URL:</strong> <code>{window.location.origin}/login</code></div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Users;
