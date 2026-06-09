import { useState, useEffect, useCallback } from 'react'
import {
  Tabs,
  Table,
  Tag,
  Button,
  Drawer,
  Descriptions,
  Timeline,
  Input,
  Space,
  Alert,
  Typography,
  Modal,
  Card,
  message,
} from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  RollbackOutlined,
  EyeOutlined,
  AuditOutlined,
} from '@ant-design/icons'
import { useApplicationStore } from '@/stores/applicationStore'
import { getApplicationStatusLabel, getHousingTypeLabel, formatDate, formatCurrency } from '@/utils'
import type { Application, ApplicationStatus } from '@/types'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { TextArea } = Input

interface ReviewRecord {
  level: string
  action: string
  comment: string
  time: string
}

function getLevelTag(status: ApplicationStatus) {
  const config: Record<string, { label: string; color: string }> = {
    street_review: { label: '街道初审', color: 'blue' },
    district_review: { label: '区级复审', color: 'orange' },
    city_review: { label: '市级终审', color: 'purple' },
  }
  const c = config[status]
  return c ? <Tag color={c.color}>{c.label}</Tag> : <Tag>{getApplicationStatusLabel(status)}</Tag>
}

function getRemainingHours(deadline: string): number {
  if (!deadline) return Infinity
  const now = new Date().getTime()
  const deadlineTime = new Date(deadline).getTime()
  return Math.max(0, (deadlineTime - now) / (1000 * 60 * 60))
}

function formatRemainingTime(deadline: string): string {
  const hours = getRemainingHours(deadline)
  if (hours === Infinity) return '-'
  if (hours <= 0) return '已超时'
  const d = Math.floor(hours / 24)
  const h = Math.floor(hours % 24)
  const m = Math.floor((hours % 1) * 60)
  if (d > 0) return `${d}天${h}小时`
  if (h > 0) return `${h}小时${m}分`
  return `${m}分钟`
}

function getRemainingColor(deadline: string): string {
  const hours = getRemainingHours(deadline)
  if (hours > 24) return '#52c41a'
  if (hours > 12) return '#faad14'
  return '#ff4d4f'
}

function isPending(status: ApplicationStatus): boolean {
  return ['street_review', 'district_review', 'city_review'].includes(status)
}

function isReviewed(status: ApplicationStatus): boolean {
  return ['approved', 'rejected'].includes(status)
}

function buildInitialReviewHistory(app: Application): ReviewRecord[] {
  const records: ReviewRecord[] = []
  if (app.status === 'district_review' || app.status === 'city_review' || app.status === 'approved') {
    records.push({
      level: '街道初审',
      action: '通过',
      comment: app.status === 'district_review' ? app.reviewComments : '审核通过',
      time: dayjs(app.createdAt).add(3, 'day').format('YYYY-MM-DD HH:mm'),
    })
  }
  if (app.status === 'city_review' || app.status === 'approved') {
    records.push({
      level: '区级复审',
      action: '通过',
      comment: app.status === 'city_review' ? app.reviewComments : '审核通过',
      time: dayjs(app.createdAt).add(7, 'day').format('YYYY-MM-DD HH:mm'),
    })
  }
  if (app.status === 'approved') {
    records.push({
      level: '市级终审',
      action: '通过',
      comment: app.reviewComments || '审核通过',
      time: dayjs(app.createdAt).add(12, 'day').format('YYYY-MM-DD HH:mm'),
    })
  }
  if (app.status === 'rejected') {
    const levelMap: Record<string, string> = {
      street: '街道初审',
      district: '区级复审',
      city: '市级终审',
    }
    records.push({
      level: levelMap[app.currentLevel] || '审核',
      action: '驳回',
      comment: app.reviewComments || '不符合条件',
      time: dayjs(app.reviewDeadline).subtract(1, 'day').format('YYYY-MM-DD HH:mm'),
    })
  }
  return records
}

export default function Review() {
  const { applications, updateApplicationStatus } = useApplicationStore()
  const [activeTab, setActiveTab] = useState('pending')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [currentApp, setCurrentApp] = useState<Application | null>(null)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewHistory, setReviewHistory] = useState<ReviewRecord[]>([])
  const [now, setNow] = useState(dayjs())

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 60000)
    return () => clearInterval(timer)
  }, [])

  const filteredApps = useCallback(() => {
    switch (activeTab) {
      case 'pending':
        return applications.filter((a) => isPending(a.status))
      case 'reviewed':
        return applications.filter((a) => isReviewed(a.status))
      default:
        return applications
    }
  }, [activeTab, applications])

  const openDrawer = (app: Application) => {
    setCurrentApp(app)
    setReviewComment('')
    setReviewHistory(buildInitialReviewHistory(app))
    setDrawerOpen(true)
  }

  const handleReview = (action: 'pass' | 'reject' | 'rollback') => {
    if (!currentApp) return

    const actionLabels = { pass: '通过', reject: '驳回', rollback: '退回' }
    const levelLabels: Record<string, string> = {
      street: '街道初审',
      district: '区级复审',
      city: '市级终审',
    }

    Modal.confirm({
      title: `确认${actionLabels[action]}`,
      content: `确定要${actionLabels[action]}该申请吗？`,
      onOk: () => {
        const newRecord: ReviewRecord = {
          level: levelLabels[currentApp.currentLevel] || '审核',
          action: actionLabels[action],
          comment: reviewComment || '无备注',
          time: dayjs().format('YYYY-MM-DD HH:mm'),
        }
        setReviewHistory((prev) => [...prev, newRecord])

        if (action === 'pass') {
          if (currentApp.currentLevel === 'street') {
            updateApplicationStatus(currentApp.id, 'district_review', 'district')
          } else if (currentApp.currentLevel === 'district') {
            updateApplicationStatus(currentApp.id, 'city_review', 'city')
          } else {
            updateApplicationStatus(currentApp.id, 'approved', 'city')
          }
          message.success('审核通过')
        } else if (action === 'reject') {
          updateApplicationStatus(currentApp.id, 'rejected')
          message.success('已驳回')
        } else {
          if (currentApp.currentLevel === 'district') {
            updateApplicationStatus(currentApp.id, 'street_review', 'street')
          } else if (currentApp.currentLevel === 'city') {
            updateApplicationStatus(currentApp.id, 'district_review', 'district')
          }
          message.success('已退回上一级')
        }

        setDrawerOpen(false)
      },
    })
  }

  const columns = [
    {
      title: '申请编号',
      dataIndex: 'id',
      key: 'id',
      width: 100,
    },
    {
      title: '申请人',
      dataIndex: 'applicantName',
      key: 'applicantName',
      width: 100,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      key: 'idCard',
      width: 180,
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (val: string) => formatDate(val),
    },
    {
      title: '当前环节',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: ApplicationStatus) => getLevelTag(status),
    },
    {
      title: '审核截止',
      dataIndex: 'reviewDeadline',
      key: 'reviewDeadline',
      width: 120,
      render: (val: string) => (val ? formatDate(val) : '-'),
    },
    {
      title: '剩余时间',
      dataIndex: 'reviewDeadline',
      key: 'remaining',
      width: 130,
      render: (deadline: string) => {
        if (!deadline) return '-'
        const color = getRemainingColor(deadline)
        return (
          <Text style={{ color, fontWeight: 600 }}>
            {formatRemainingTime(deadline)}
          </Text>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: Application) => (
        <Button
          type="link"
          icon={isPending(record.status) ? <AuditOutlined /> : <EyeOutlined />}
          onClick={() => openDrawer(record)}
        >
          {isPending(record.status) ? '审核' : '查看'}
        </Button>
      ),
    },
  ]

  const tabItems = [
    {
      key: 'pending',
      label: `待审核（${applications.filter((a) => isPending(a.status)).length}）`,
    },
    {
      key: 'reviewed',
      label: `已审核（${applications.filter((a) => isReviewed(a.status)).length}）`,
    },
    {
      key: 'all',
      label: `全部（${applications.length}）`,
    },
  ]

  const showUrgentBanner = currentApp && isPending(currentApp.status) && getRemainingHours(currentApp.reviewDeadline) <= 12

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <Card style={{ marginBottom: 0 }}>
        <Title level={4} style={{ marginBottom: 16 }}>
          审核管理
        </Title>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
        <Table
          columns={columns}
          dataSource={filteredApps()}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          size="middle"
        />
      </Card>

      <Drawer
        title={currentApp ? `申请详情 - ${currentApp.id}` : '申请详情'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={680}
        footer={
          currentApp && isPending(currentApp.status) ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary">请仔细审核后操作</Text>
              <Space>
                <Button icon={<RollbackOutlined />} onClick={() => handleReview('rollback')}>
                  退回
                </Button>
                <Button danger icon={<CloseCircleOutlined />} onClick={() => handleReview('reject')}>
                  驳回
                </Button>
                <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => handleReview('pass')}>
                  通过
                </Button>
              </Space>
            </div>
          ) : null
        }
      >
        {currentApp && (
          <>
            {showUrgentBanner && (
              <Alert
                message="即将超时自动越级"
                description="该申请审核即将超时，若未及时处理将自动越级至上级审核部门。"
                type="warning"
                showIcon
                banner
                style={{ marginBottom: 16 }}
              />
            )}

            <Descriptions title="申请人信息" bordered size="small" column={2} style={{ marginBottom: 24 }}>
              <Descriptions.Item label="姓名">{currentApp.applicantName}</Descriptions.Item>
              <Descriptions.Item label="身份证号">{currentApp.idCard}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{currentApp.phone}</Descriptions.Item>
              <Descriptions.Item label="工作单位">{currentApp.employer}</Descriptions.Item>
              <Descriptions.Item label="月收入">{formatCurrency(currentApp.monthlyIncome)}</Descriptions.Item>
              <Descriptions.Item label="申请时间">{formatDate(currentApp.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="当前状态">
                {getLevelTag(currentApp.status)}
              </Descriptions.Item>
              <Descriptions.Item label="推荐户型">
                {currentApp.recommendTypes.map((t) => (
                  <Tag key={t} color="blue">{getHousingTypeLabel(t)}</Tag>
                ))}
              </Descriptions.Item>
            </Descriptions>

            <Title level={5} style={{ marginBottom: 12 }}>家庭成员</Title>
            {currentApp.familyMembers.length > 0 ? (
              <Table
                dataSource={currentApp.familyMembers}
                rowKey={(_, idx) => String(idx)}
                size="small"
                pagination={false}
                style={{ marginBottom: 24 }}
                columns={[
                  { title: '姓名', dataIndex: 'name', key: 'name' },
                  { title: '与申请人关系', dataIndex: 'relationship', key: 'relationship' },
                  { title: '年龄', dataIndex: 'age', key: 'age' },
                  { title: '工作状态', dataIndex: 'employmentStatus', key: 'employmentStatus' },
                ]}
              />
            ) : (
              <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>无家庭成员信息</Text>
            )}

            <Title level={5} style={{ marginBottom: 12 }}>收入证明</Title>
            <Alert
              message="申请人已上传收入证明材料"
              description="详细材料请在档案系统中查看"
              type="info"
              showIcon
              style={{ marginBottom: 24 }}
            />

            {currentApp.reviewComments && (
              <>
                <Title level={5} style={{ marginBottom: 12 }}>审核备注</Title>
                <Text style={{ display: 'block', marginBottom: 24, padding: 12, background: '#fafafa', borderRadius: 6 }}>
                  {currentApp.reviewComments}
                </Text>
              </>
            )}

            <Title level={5} style={{ marginBottom: 12 }}>审核历史</Title>
            {reviewHistory.length > 0 ? (
              <Timeline
                style={{ marginBottom: 24 }}
                items={reviewHistory.map((r) => ({
                  color: r.action === '通过' ? 'green' : r.action === '驳回' ? 'red' : 'blue',
                  children: (
                    <div>
                      <Text strong>{r.level}</Text>
                      <Tag
                        color={r.action === '通过' ? 'green' : r.action === '驳回' ? 'red' : 'blue'}
                        style={{ marginLeft: 8 }}
                      >
                        {r.action}
                      </Tag>
                      <br />
                      <Text type="secondary">{r.time}</Text>
                      <br />
                      <Text>{r.comment}</Text>
                    </div>
                  ),
                }))}
              />
            ) : (
              <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>暂无审核记录</Text>
            )}

            {isPending(currentApp.status) && (
              <>
                <Title level={5} style={{ marginBottom: 12 }}>审核意见</Title>
                <TextArea
                  rows={4}
                  placeholder="请输入审核意见..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
              </>
            )}
          </>
        )}
      </Drawer>
    </div>
  )
}
