import { useState } from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Modal,
  Form,
  Dropdown,
  message,
  Popconfirm,
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  HomeOutlined,
  EditOutlined,
  DownOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { useHousingStore } from '@/stores/housingStore'
import { communities } from '@/mock'
import { formatCurrency } from '@/utils'
import type { HousingUnit, HousingUnitStatus, HousingType } from '@/types'

const statusLabelMap: Record<HousingUnitStatus, string> = {
  vacant: '空置',
  locked: '已锁定',
  occupied: '已入住',
  maintenance: '维修中',
}

const statusColorMap: Record<HousingUnitStatus, string> = {
  vacant: 'green',
  locked: 'orange',
  occupied: 'blue',
  maintenance: 'red',
}

const housingTypeOptions: { value: HousingType; label: string }[] = [
  { value: 'single', label: '单间' },
  { value: 'one_bedroom', label: '一居室' },
  { value: 'two_bedroom', label: '两居室' },
  { value: 'three_bedroom', label: '三居室' },
]

const housingTypeLabelMap: Record<HousingType, string> = {
  single: '单间',
  one_bedroom: '一居室',
  two_bedroom: '两居室',
  three_bedroom: '三居室',
}

const statusOptions: { value: HousingUnitStatus; label: string }[] = [
  { value: 'vacant', label: '空置' },
  { value: 'locked', label: '已锁定' },
  { value: 'occupied', label: '已入住' },
  { value: 'maintenance', label: '维修中' },
]

const statusChangeOptions: { value: HousingUnitStatus; label: string }[] = [
  { value: 'vacant', label: '空置' },
  { value: 'locked', label: '已锁定' },
  { value: 'maintenance', label: '维修中' },
]

export default function Housing() {
  const { housingUnits, updateUnitStatus, addHousingUnit, updateHousingUnit, deleteHousingUnits, batchUpdateStatus } = useHousingStore()
  const [districtFilter, setDistrictFilter] = useState<string | undefined>()
  const [typeFilter, setTypeFilter] = useState<HousingType | undefined>()
  const [statusFilter, setStatusFilter] = useState<HousingUnitStatus | undefined>()
  const [searchText, setSearchText] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUnit, setEditingUnit] = useState<HousingUnit | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [form] = Form.useForm()

  const districts = [...new Set(communities.map((c) => c.district))]
  const communityOptions = communities.map((c) => ({ value: c.id, label: c.name }))

  const filtered = housingUnits.filter((unit) => {
    if (districtFilter) {
      const community = communities.find((c) => c.id === unit.communityId)
      if (community?.district !== districtFilter) return false
    }
    if (typeFilter && unit.type !== typeFilter) return false
    if (statusFilter && unit.status !== statusFilter) return false
    if (searchText) {
      const text = `${unit.communityName}${unit.building}${unit.unit}${unit.room}${unit.id}`.toLowerCase()
      if (!text.includes(searchText.toLowerCase())) return false
    }
    return true
  })

  const total = housingUnits.length
  const occupied = housingUnits.filter((u) => u.status === 'occupied').length
  const vacant = housingUnits.filter((u) => u.status === 'vacant').length
  const maintenance = housingUnits.filter((u) => u.status === 'maintenance').length

  const handleStatusChange = (unitId: string, newStatus: HousingUnitStatus) => {
    updateUnitStatus(unitId, newStatus)
    message.success('状态变更成功')
  }

  const handleAdd = () => {
    setEditingUnit(null)
    form.resetFields()
    setModalOpen(true)
  }

  const handleEdit = (unit: HousingUnit) => {
    setEditingUnit(unit)
    form.setFieldsValue({
      communityId: unit.communityId,
      building: unit.building,
      unit: unit.unit,
      room: unit.room,
      type: unit.type,
      area: unit.area,
      monthlyRent: unit.monthlyRent,
    })
    setModalOpen(true)
  }

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields()
      const community = communities.find((c) => c.id === values.communityId)
      if (editingUnit) {
        updateHousingUnit(editingUnit.id, {
          communityId: values.communityId,
          communityName: community?.name || editingUnit.communityName,
          building: values.building,
          unit: values.unit,
          room: values.room,
          type: values.type as HousingType,
          area: Number(values.area),
          monthlyRent: Number(values.monthlyRent),
        })
        message.success('房源信息已更新')
      } else {
        const duplicate = housingUnits.some(
          (h) =>
            h.communityId === values.communityId &&
            h.building === values.building &&
            h.unit === values.unit &&
            h.room === values.room
        )
        if (duplicate) {
          message.error('该小区同栋同单元同房号的房源已存在')
          return
        }
        const newUnit: HousingUnit = {
          id: `HU${Date.now()}`,
          communityId: values.communityId,
          communityName: community?.name || '',
          building: values.building,
          unit: values.unit,
          room: values.room,
          floor: 1,
          orientation: '南',
          area: Number(values.area),
          type: values.type as HousingType,
          monthlyRent: Number(values.monthlyRent),
          status: 'vacant',
          floorPlanImage: '',
        }
        addHousingUnit(newUnit)
        message.success('新增房源成功')
      }
      setModalOpen(false)
      form.resetFields()
    } catch {
      // validation failed
    }
  }

  const handleBatchDelete = () => {
    deleteHousingUnits(selectedRowKeys as string[])
    message.success(`已删除 ${selectedRowKeys.length} 条房源记录`)
    setSelectedRowKeys([])
  }

  const handleBatchStatus = (status: HousingUnitStatus) => {
    batchUpdateStatus(selectedRowKeys as string[], status)
    message.success(`已将 ${selectedRowKeys.length} 套房源状态变更为${statusLabelMap[status]}`)
    setSelectedRowKeys([])
  }

  const columns: ColumnsType<HousingUnit> = [
    {
      title: '房源编号',
      dataIndex: 'id',
      key: 'id',
      width: 100,
    },
    {
      title: '小区',
      dataIndex: 'communityName',
      key: 'communityName',
      width: 160,
    },
    {
      title: '栋/单元/房号',
      key: 'location',
      width: 160,
      render: (_, record) => `${record.building} ${record.unit} ${record.room}`,
    },
    {
      title: '户型',
      dataIndex: 'type',
      key: 'type',
      width: 90,
      render: (type: HousingType) => housingTypeLabelMap[type],
    },
    {
      title: '面积(㎡)',
      dataIndex: 'area',
      key: 'area',
      width: 100,
    },
    {
      title: '月租',
      dataIndex: 'monthlyRent',
      key: 'monthlyRent',
      width: 110,
      render: (rent: number) => formatCurrency(rent),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: HousingUnitStatus) => (
        <Tag color={statusColorMap[status]}>{statusLabelMap[status]}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Dropdown
            menu={{
              items: statusChangeOptions
                .filter((opt) => opt.value !== record.status)
                .map((opt) => ({
                  key: opt.value,
                  label: opt.label,
                })),
              onClick: ({ key }) => handleStatusChange(record.id, key as HousingUnitStatus),
            }}
          >
            <Button type="link" size="small">
              状态变更 <DownOutlined />
            </Button>
          </Dropdown>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="总房源" value={total} prefix={<HomeOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="已入住" value={occupied} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="空置" value={vacant} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="维修中" value={maintenance} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
      </Row>

      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Select
            placeholder="区域筛选"
            allowClear
            style={{ width: 150 }}
            value={districtFilter}
            onChange={setDistrictFilter}
            options={districts.map((d) => ({ value: d, label: d }))}
          />
          <Select
            placeholder="户型筛选"
            allowClear
            style={{ width: 130 }}
            value={typeFilter}
            onChange={setTypeFilter}
            options={housingTypeOptions}
          />
          <Select
            placeholder="状态筛选"
            allowClear
            style={{ width: 130 }}
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
          />
          <Input
            placeholder="搜索房源编号/小区/房号"
            prefix={<SearchOutlined />}
            style={{ width: 240 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增房源
          </Button>
        </Space>

        {selectedRowKeys.length > 0 && (
          <div style={{ marginBottom: 16, padding: '8px 12px', background: '#e6f7ff', borderRadius: 4 }}>
            <Space>
              <span>已选择 {selectedRowKeys.length} 项</span>
              <Dropdown
                menu={{
                  items: statusChangeOptions.map((opt) => ({
                    key: opt.value,
                    label: `变更为${opt.label}`,
                  })),
                  onClick: ({ key }) => handleBatchStatus(key as HousingUnitStatus),
                }}
              >
                <Button size="small">批量状态变更 <DownOutlined /></Button>
              </Dropdown>
              <Popconfirm title="确认删除所选房源？" onConfirm={handleBatchDelete}>
                <Button size="small" danger icon={<DeleteOutlined />}>批量删除</Button>
              </Popconfirm>
              <Button size="small" onClick={() => setSelectedRowKeys([])}>取消选择</Button>
            </Space>
          </div>
        )}

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条` }}
          scroll={{ x: 980 }}
        />
      </Card>

      <Modal
        title={editingUnit ? '编辑房源' : '新增房源'}
        open={modalOpen}
        onOk={handleModalOk}
        onCancel={() => {
          setModalOpen(false)
          form.resetFields()
        }}
        width={560}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="communityId" label="小区" rules={[{ required: true, message: '请选择小区' }]}>
            <Select placeholder="请选择小区" options={communityOptions} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="building" label="栋" rules={[{ required: true, message: '请输入' }]}>
                <Input placeholder="如：1栋" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="unit" label="单元" rules={[{ required: true, message: '请输入' }]}>
                <Input placeholder="如：1单元" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="room" label="房号" rules={[{ required: true, message: '请输入' }]}>
                <Input placeholder="如：101" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="type" label="户型" rules={[{ required: true, message: '请选择户型' }]}>
            <Select placeholder="请选择户型" options={housingTypeOptions} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="area" label="面积(㎡)" rules={[{ required: true, message: '请输入面积' }]}>
                <Input type="number" placeholder="请输入面积" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="monthlyRent" label="月租(元)" rules={[{ required: true, message: '请输入月租' }]}>
                <Input type="number" placeholder="请输入月租" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}
