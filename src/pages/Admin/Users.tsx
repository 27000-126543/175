import { useState } from 'react'
import {
  Card,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Modal,
  Form,
  Drawer,
  Descriptions,
  Popconfirm,
  message,
  Result,
} from 'antd'
import { PlusOutlined, SearchOutlined, SafetyOutlined, EyeOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { users as mockUsers } from '@/mock'
import { communities } from '@/mock'
import { getRoleLabel } from '@/utils'
import { useAuthStore } from '@/stores/authStore'
import type { UserRole } from '@/types'

interface UserRecord {
  id: string
  name: string
  phone: string
  role: UserRole
  communityId: string
  avatar: string
  status: 'active' | 'disabled'
}

function toUserRecords(users: { id: string; name: string; phone: string; role: UserRole; communityId: string; avatar: string }[]): UserRecord[] {
  return users.map((u) => ({ ...u, status: 'active' as const }))
}

const roleColorMap: Record<UserRole, string> = {
  resident: 'blue',
  community_admin: 'green',
  district_admin: 'orange',
  city_admin: 'red',
}

const roleOptions: { value: UserRole; label: string }[] = [
  { value: 'resident', label: '住户' },
  { value: 'community_admin', label: '小区管理员' },
  { value: 'district_admin', label: '区级管理员' },
  { value: 'city_admin', label: '市级管理员' },
]

const permissionDetails: Record<UserRole, { module: string; permissions: string[] }[]> = {
  resident: [
    { module: '个人中心', permissions: ['查看个人信息', '修改联系方式'] },
    { module: '申请管理', permissions: ['提交申请', '查看申请进度'] },
    { module: '合同管理', permissions: ['查看合同', '续签申请'] },
    { module: '缴费管理', permissions: ['查看账单', '在线缴费'] },
    { module: '报修管理', permissions: ['提交报修', '查看进度', '评价维修'] },
  ],
  community_admin: [
    { module: '个人中心', permissions: ['查看个人信息', '修改联系方式'] },
    { module: '房源管理', permissions: ['查看本小区房源', '变更房源状态'] },
    { module: '申请审核', permissions: ['查看申请', '审核意见'] },
    { module: '合同管理', permissions: ['查看合同', '合同签署'] },
    { module: '缴费管理', permissions: ['查看账单', '催缴通知'] },
    { module: '报修管理', permissions: ['查看报修', '派单分配', '标记完成'] },
    { module: '违规管理', permissions: ['查看违规记录'] },
  ],
  district_admin: [
    { module: '个人中心', permissions: ['查看个人信息', '修改联系方式'] },
    { module: '房源管理', permissions: ['查看辖区房源', '变更房源状态'] },
    { module: '申请审核', permissions: ['查看申请', '区级复审', '驳回申请'] },
    { module: '合同管理', permissions: ['查看合同', '合同签署', '终止合同'] },
    { module: '缴费管理', permissions: ['查看账单', '催缴通知', '欠费处理'] },
    { module: '报修管理', permissions: ['查看报修', '派单分配', '监督维修'] },
    { module: '违规管理', permissions: ['查看违规', '处理违规', '清退审核'] },
    { module: '数据统计', permissions: ['查看辖区报表'] },
  ],
  city_admin: [
    { module: '个人中心', permissions: ['查看个人信息', '修改联系方式'] },
    { module: '房源管理', permissions: ['查看所有房源', '新增房源', '编辑房源', '变更状态'] },
    { module: '申请审核', permissions: ['查看申请', '市级终审', '驳回申请'] },
    { module: '合同管理', permissions: ['查看合同', '合同签署', '终止合同'] },
    { module: '缴费管理', permissions: ['查看账单', '催缴通知', '欠费处理', '滞纳金设置'] },
    { module: '报修管理', permissions: ['查看报修', '派单分配', '监督维修', '评价考核'] },
    { module: '违规管理', permissions: ['查看违规', '处理违规', '清退审核', '清退执行'] },
    { module: '数据统计', permissions: ['查看全市报表', '导出数据'] },
    { module: '系统管理', permissions: ['规则配置', '用户管理', '权限管理'] },
  ],
}

export default function Users() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const [userList, setUserList] = useState<UserRecord[]>(toUserRecords(mockUsers))
  const [roleFilter, setRoleFilter] = useState<UserRole | undefined>()
  const [searchText, setSearchText] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null)
  const [drawerRole, setDrawerRole] = useState<UserRole>('resident')
  const [form] = Form.useForm()

  const isCityAdmin = currentUser?.role === 'city_admin'
  const isDistrictAdmin = currentUser?.role === 'district_admin'
  const isCommunityAdmin = currentUser?.role === 'community_admin'
  const isResident = currentUser?.role === 'resident'
  const canManage = isCityAdmin || isDistrictAdmin || isCommunityAdmin

  const getVisibleUsers = (): UserRecord[] => {
    if (!currentUser) return []
    switch (currentUser.role) {
      case 'city_admin':
        return userList
      case 'district_admin': {
        const adminDistrict = currentUser.communityId
        return userList.filter((user) => {
          if (user.role === 'city_admin') return false
          if (user.role === 'district_admin') return user.communityId === adminDistrict
          const community = communities.find((c) => c.id === user.communityId)
          return community?.district === adminDistrict
        })
      }
      case 'community_admin':
        return userList.filter((user) => user.communityId === currentUser.communityId)
      case 'resident':
        return []
      default:
        return []
    }
  }

  const visibleUsers = getVisibleUsers()

  const filtered = visibleUsers.filter((user) => {
    if (roleFilter && user.role !== roleFilter) return false
    if (searchText) {
      const text = `${user.name}${user.phone}`.toLowerCase()
      if (!text.includes(searchText.toLowerCase())) return false
    }
    return true
  })

  const getAreaLabel = (user: UserRecord) => {
    if (user.role === 'city_admin') return '全市'
    if (user.role === 'district_admin') {
      const community = communities.find((c) => c.id === user.communityId)
      return community ? community.district : user.communityId || '-'
    }
    const community = communities.find((c) => c.id === user.communityId)
    return community ? community.name : user.communityId || '-'
  }

  const getCommunityOptions = () => {
    if (isCommunityAdmin && currentUser) {
      return communities
        .filter((c) => c.id === currentUser.communityId)
        .map((c) => ({ value: c.id, label: `${c.district} - ${c.name}` }))
    }
    if (isDistrictAdmin && currentUser) {
      return communities
        .filter((c) => c.district === currentUser.communityId)
        .map((c) => ({ value: c.id, label: `${c.district} - ${c.name}` }))
    }
    return communities.map((c) => ({ value: c.id, label: `${c.district} - ${c.name}` }))
  }

  const getRoleOptionsForEdit = () => {
    if (isCommunityAdmin) {
      return roleOptions.filter((opt) => opt.value === 'resident' || opt.value === 'community_admin')
    }
    if (isDistrictAdmin) {
      return roleOptions.filter((opt) => opt.value !== 'city_admin')
    }
    return roleOptions
  }

  const phoneValidator = async (_: unknown, value: string) => {
    if (!value) return
    const existing = userList.find((u) => u.phone === value)
    if (existing && (!editingUser || existing.id !== editingUser.id)) {
      throw new Error('该手机号已存在')
    }
  }

  const handleAdd = () => {
    setEditingUser(null)
    form.resetFields()
    if (isCommunityAdmin && currentUser) {
      form.setFieldsValue({ communityId: currentUser.communityId })
    }
    setModalOpen(true)
  }

  const handleEdit = (user: UserRecord) => {
    setEditingUser(user)
    form.setFieldsValue({
      name: user.name,
      phone: user.phone,
      role: user.role,
      communityId: user.communityId,
    })
    setModalOpen(true)
  }

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields()
      if (editingUser) {
        if (isDistrictAdmin && currentUser) {
          const targetUser = userList.find((u) => u.id === editingUser.id)
          if (targetUser) {
            let isOutsideDistrict = false
            if (targetUser.role === 'district_admin') {
              isOutsideDistrict = targetUser.communityId !== currentUser.communityId
            } else {
              const community = communities.find((c) => c.id === targetUser.communityId)
              isOutsideDistrict = community?.district !== currentUser.communityId
            }
            if (isOutsideDistrict) {
              message.error('无权修改辖区外用户')
              return
            }
          }
        }
        const updatedRole = values.role
        let updatedCommunityId = values.communityId || editingUser.communityId
        if (updatedRole === 'district_admin') {
          const community = communities.find(c => c.id === updatedCommunityId)
          if (community) updatedCommunityId = community.district
        }
        setUserList((prev) =>
          prev.map((u) =>
            u.id === editingUser.id
              ? { ...u, role: updatedRole, communityId: updatedCommunityId }
              : u
          )
        )
        message.success('用户权限已更新')
      } else {
        const phoneExists = userList.some((u) => u.phone === values.phone)
        if (phoneExists) {
          message.error('该手机号已存在')
          return
        }
        let communityId = values.communityId || ''
        if (isCommunityAdmin && currentUser && !communityId) {
          communityId = currentUser.communityId
        }
        if (values.role === 'district_admin') {
          if (isDistrictAdmin && currentUser && !communityId) {
            communityId = currentUser.communityId
          }
          const community = communities.find(c => c.id === communityId)
          if (community) communityId = community.district
        }
        const newUser: UserRecord = {
          id: `U${Date.now()}`,
          name: values.name,
          phone: values.phone,
          role: values.role,
          communityId,
          avatar: '',
          status: 'active',
        }
        setUserList((prev) => [...prev, newUser])
        message.success('新增用户成功')
      }
      setModalOpen(false)
      form.resetFields()
      setEditingUser(null)
    } catch {
      // validation failed
    }
  }

  const handleToggleDisable = (userId: string) => {
    setUserList((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: u.status === 'disabled' ? 'active' : 'disabled' } : u))
    )
    message.success('操作成功')
  }

  const handleShowPermissions = (userId: string) => {
    setDrawerUserId(userId)
    const user = userList.find((u) => u.id === userId)
    if (user) setDrawerRole(user.role)
    setDrawerOpen(true)
  }

  const handleShowPermissionOverview = () => {
    setDrawerUserId(null)
    setDrawerRole('resident')
    setDrawerOpen(true)
  }

  const drawerUser = drawerUserId ? userList.find((u) => u.id === drawerUserId) ?? null : null

  const columns: ColumnsType<UserRecord> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100,
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 130,
      render: (role: UserRole) => (
        <Tag color={roleColorMap[role]}>{getRoleLabel(role)}</Tag>
      ),
    },
    {
      title: '所属区域/小区',
      key: 'area',
      width: 180,
      render: (_, record) => getAreaLabel(record),
    },
    {
      title: '状态',
      key: 'status',
      width: 90,
      render: (_, record) => (
        <Tag color={record.status === 'disabled' ? 'red' : 'green'}>
          {record.status === 'disabled' ? '已禁用' : '正常'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: canManage ? 280 : 120,
      render: (_, record) => {
        const canEditThisUser = isCityAdmin
          || (isDistrictAdmin && (() => {
            if (record.role === 'city_admin') return false
            if (record.role === 'district_admin') return record.communityId === currentUser!.communityId
            const community = communities.find(c => c.id === record.communityId)
            return community?.district === currentUser!.communityId
          })())
          || (isCommunityAdmin && record.communityId === currentUser!.communityId)
        return (
          <Space>
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleShowPermissions(record.id)}>
              查看权限
            </Button>
            {canEditThisUser && (
              <Button type="link" size="small" onClick={() => handleEdit(record)}>
                编辑权限
              </Button>
            )}
            {canEditThisUser && (
              <Popconfirm
                title={`确认${record.status === 'disabled' ? '启用' : '禁用'}该用户？`}
                onConfirm={() => handleToggleDisable(record.id)}
              >
                <Button type="link" size="small" danger={record.status !== 'disabled'}>
                  {record.status === 'disabled' ? '启用' : '禁用'}
                </Button>
              </Popconfirm>
            )}
          </Space>
        )
      },
    },
  ]

  if (isResident) {
    return (
      <div style={{ padding: 24 }}>
        <Result status="403" title="无权限" subTitle="您没有访问此页面的权限" />
      </div>
    )
  }

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Select
            placeholder="角色筛选"
            allowClear
            style={{ width: 150 }}
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleOptions}
          />
          <Input
            placeholder="搜索姓名/手机号"
            prefix={<SearchOutlined />}
            style={{ width: 220 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          {canManage && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增用户
            </Button>
          )}
          <Button icon={<SafetyOutlined />} onClick={handleShowPermissionOverview}>
            查看权限说明
          </Button>
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条` }}
        />
      </Card>

      <Modal
        title={editingUser ? '编辑权限' : '新增用户'}
        open={modalOpen}
        onOk={handleModalOk}
        onCancel={() => {
          setModalOpen(false)
          form.resetFields()
          setEditingUser(null)
        }}
        width={480}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="姓名" rules={editingUser ? [] : [{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入姓名" disabled={!!editingUser} />
          </Form.Item>
          <Form.Item
            name="phone"
            label="手机号"
            rules={
              editingUser
                ? [{ validator: phoneValidator }]
                : [
                    { required: true, message: '请输入手机号' },
                    { validator: phoneValidator },
                  ]
            }
          >
            <Input placeholder="请输入手机号" maxLength={11} disabled={!!editingUser} />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
            <Select placeholder="请选择角色" options={getRoleOptionsForEdit()} />
          </Form.Item>
          <Form.Item name="communityId" label="所属区域/小区">
            <Select
              placeholder="请选择所属区域/小区"
              options={getCommunityOptions()}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={drawerUser ? `${drawerUser.name} - 权限详情` : `${getRoleLabel(drawerRole)} - 权限详情`}
        placement="right"
        width={480}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
      >
        {drawerUser && (
          <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
            <Descriptions.Item label="姓名">{drawerUser.name}</Descriptions.Item>
            <Descriptions.Item label="角色">
              <Tag color={roleColorMap[drawerUser.role]}>{getRoleLabel(drawerUser.role)}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="所属区域/小区">{getAreaLabel(drawerUser)}</Descriptions.Item>
          </Descriptions>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {permissionDetails[drawerRole]?.map((item) => (
            <Card key={item.module} size="small" title={item.module}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {item.permissions.map((perm) => (
                  <Tag key={perm} color="blue">{perm}</Tag>
                ))}
              </div>
            </Card>
          ))}
        </div>
        <div style={{ marginTop: 16 }}>
          <Descriptions column={1} size="small" bordered>
            {roleOptions.map((opt) => (
              <Descriptions.Item key={opt.value} label={opt.label}>
                <Button
                  type="link"
                  size="small"
                  onClick={() => setDrawerRole(opt.value)}
                  style={drawerRole === opt.value ? { fontWeight: 'bold' } : {}}
                >
                  {drawerRole === opt.value ? '当前' : '查看'}
                </Button>
              </Descriptions.Item>
            ))}
          </Descriptions>
        </div>
      </Drawer>
    </div>
  )
}
