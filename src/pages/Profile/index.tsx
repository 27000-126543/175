import { useState } from 'react'
import { Card, Tabs, Table, Tag, Descriptions, Row, Col, Typography, Avatar } from 'antd'
import { User, FileText, Wrench, Wallet } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useContractStore } from '@/stores/contractStore'
import { useRepairStore } from '@/stores/repairStore'
import { usePaymentStore } from '@/stores/paymentStore'
import { communities } from '@/mock'
import { formatCurrency, formatDate, getStatusTagColor, getRepairTypeLabel, getRepairStatusLabel, getRoleLabel } from '@/utils'

const { Title, Text } = Typography

const contractStatusLabels: Record<string, string> = {
  pending_sign: '待签署',
  active: '生效中',
  terminated: '已终止',
}

const paymentStatusLabels: Record<string, string> = {
  unpaid: '待缴费',
  paid: '已缴费',
  overdue: '逾期',
}

export default function ProfilePage() {
  const { currentUser } = useAuthStore()
  const { contracts } = useContractStore()
  const { repairs } = useRepairStore()
  const { payments } = usePaymentStore()
  const [activeTab, setActiveTab] = useState('contracts')

  const userId = currentUser?.id || 'u1'
  const applicantId = userId.replace('u', 'a')

  const myContracts = contracts.filter((c) => c.applicantId === applicantId)
  const myRepairs = repairs.filter((r) => r.applicantId === applicantId)
  const myContractIds = myContracts.map((c) => c.id)
  const myPayments = payments.filter((p) => myContractIds.includes(p.contractId))

  const userCommunity = communities.find((c) => c.id === currentUser?.communityId)

  const contractColumns = [
    {
      title: '合同编号',
      dataIndex: 'id',
      key: 'id',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '房源',
      dataIndex: 'unitName',
      key: 'unitName',
    },
    {
      title: '租期',
      key: 'period',
      render: (_: unknown, record: typeof myContracts[0]) =>
        `${formatDate(record.startDate)} ~ ${formatDate(record.endDate)}`,
    },
    {
      title: '月租',
      dataIndex: 'monthlyRent',
      key: 'monthlyRent',
      render: (val: number) => <Text strong style={{ color: '#1B3A5C' }}>{formatCurrency(val)}</Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusTagColor(status)}>{contractStatusLabels[status]}</Tag>
      ),
    },
  ]

  const repairColumns = [
    {
      title: '单号',
      dataIndex: 'id',
      key: 'id',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '故障类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color="#1B3A5C">{getRepairTypeLabel(type as 'plumbing')}</Tag>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (text: string) => formatDate(text),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusTagColor(status)}>{getRepairStatusLabel(status as 'submitted')}</Tag>
      ),
    },
  ]

  const paymentColumns = [
    {
      title: '月份',
      dataIndex: 'month',
      key: 'month',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (val: number) => <Text strong style={{ color: '#1B3A5C' }}>{formatCurrency(val)}</Text>,
    },
    {
      title: '滞纳金',
      dataIndex: 'lateFee',
      key: 'lateFee',
      render: (val: number) =>
        val > 0 ? <Text style={{ color: '#ff4d4f' }}>{formatCurrency(val)}</Text> : '—',
    },
    {
      title: '到期日',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (text: string) => formatDate(text),
    },
    {
      title: '缴费日期',
      dataIndex: 'paidDate',
      key: 'paidDate',
      render: (text: string) => text ? formatDate(text) : '—',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusTagColor(status)}>{paymentStatusLabels[status]}</Tag>
      ),
    },
  ]

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Title level={3} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <User size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        个人中心
      </Title>

      <Card
        style={{ marginBottom: 24, overflow: 'hidden' }}
        bodyStyle={{ padding: 0 }}
      >
        <div style={{ background: 'linear-gradient(135deg, #1B3A5C 0%, #2a5a8c 100%)', padding: '32px 24px' }}>
          <Row align="middle" gutter={24}>
            <Col>
              <Avatar
                size={80}
                style={{ background: '#10B981', fontSize: 32, fontWeight: 700 }}
              >
                {currentUser?.name?.charAt(0) || '用'}
              </Avatar>
            </Col>
            <Col>
              <Title level={3} style={{ color: '#fff', margin: 0, marginBottom: 8 }}>
                {currentUser?.name || '未知用户'}
              </Title>
              <div style={{ display: 'flex', gap: 16 }}>
                <Tag color="rgba(255,255,255,0.2)" style={{ color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
                  {getRoleLabel(currentUser?.role || 'resident')}
                </Tag>
                <Text style={{ color: 'rgba(255,255,255,0.8)' }}>
                  <Wallet size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  {currentUser?.phone || '—'}
                </Text>
              </div>
            </Col>
          </Row>
        </div>
        <div style={{ padding: '16px 24px' }}>
          <Descriptions column={3} size="small">
            <Descriptions.Item label="姓名">{currentUser?.name}</Descriptions.Item>
            <Descriptions.Item label="联系电话">{currentUser?.phone}</Descriptions.Item>
            <Descriptions.Item label="角色">{getRoleLabel(currentUser?.role || 'resident')}</Descriptions.Item>
            <Descriptions.Item label="所属小区">{userCommunity?.name || '—'}</Descriptions.Item>
            <Descriptions.Item label="小区地址">{userCommunity?.address || '—'}</Descriptions.Item>
            <Descriptions.Item label="所属区域">{userCommunity?.district || '—'}</Descriptions.Item>
          </Descriptions>
        </div>
      </Card>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'contracts',
              label: (
                <span>
                  <FileText size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  我的合同 ({myContracts.length})
                </span>
              ),
              children: (
                <Table
                  dataSource={myContracts}
                  columns={contractColumns}
                  rowKey="id"
                  pagination={false}
                  size="middle"
                  locale={{ emptyText: '暂无合同记录' }}
                />
              ),
            },
            {
              key: 'repairs',
              label: (
                <span>
                  <Wrench size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  我的报修 ({myRepairs.length})
                </span>
              ),
              children: (
                <Table
                  dataSource={myRepairs}
                  columns={repairColumns}
                  rowKey="id"
                  pagination={false}
                  size="middle"
                  locale={{ emptyText: '暂无报修记录' }}
                />
              ),
            },
            {
              key: 'payments',
              label: (
                <span>
                  <Wallet size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  缴费记录 ({myPayments.length})
                </span>
              ),
              children: (
                <Table
                  dataSource={myPayments}
                  columns={paymentColumns}
                  rowKey="id"
                  pagination={false}
                  size="middle"
                  locale={{ emptyText: '暂无缴费记录' }}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  )
}
