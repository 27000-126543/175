import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Tag, Button, Modal, Card, Statistic, Row, Col } from 'antd'
import { QrCode, Clock, Users, Home } from 'lucide-react'
import { useApplicationStore } from '@/stores/applicationStore'
import { formatDate } from '@/utils'

type QueueStatus = 'waiting' | 'notified' | 'selected'

interface QueueItem {
  id: string
  rank: number
  applicantName: string
  familyCount: number
  priority: '高' | '中' | '低'
  createdAt: string
  waitDays: number
  status: QueueStatus
}

const priorityWeight: Record<string, number> = { '高': 3, '中': 2, '低': 1 }

function getPriorityTagColor(p: string) {
  if (p === '高') return 'red'
  if (p === '中') return 'orange'
  return 'blue'
}

const statusLabels: Record<QueueStatus, string> = {
  waiting: '等待中',
  notified: '已通知',
  selected: '已选房',
}

function getPriorityLevel(income: number, familyCount: number): '高' | '中' | '低' {
  if (income <= 4000 || familyCount >= 4) return '高'
  if (income <= 6000 || familyCount >= 3) return '中'
  return '低'
}

function calcWaitDays(createdAt: string): number {
  const created = new Date(createdAt).getTime()
  const now = Date.now()
  return Math.max(0, Math.floor((now - created) / (1000 * 60 * 60 * 24)))
}

export default function Queue() {
  const navigate = useNavigate()
  const { applications } = useApplicationStore()
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [countdown, setCountdown] = useState(15 * 60)
  const [selectedApplicant, setSelectedApplicant] = useState<QueueItem | null>(null)

  const approvedApps = applications.filter((a) => a.status === 'approved')

  const queueData: QueueItem[] = approvedApps
    .map((app) => {
      const familyCount = app.familyMembers.length + 1
      return {
        id: app.id,
        rank: 0,
        applicantName: app.applicantName,
        familyCount,
        priority: getPriorityLevel(app.monthlyIncome, familyCount),
        createdAt: app.createdAt,
        waitDays: calcWaitDays(app.createdAt),
        status: 'waiting' as QueueStatus,
      }
    })
    .sort((a, b) => {
      if (b.familyCount !== a.familyCount) return b.familyCount - a.familyCount
      if (priorityWeight[b.priority] !== priorityWeight[a.priority]) return priorityWeight[b.priority] - priorityWeight[a.priority]
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })
    .map((item, idx) => ({ ...item, rank: idx + 1 }))

  const waitingCount = queueData.filter((q) => q.status === 'waiting').length
  const monthlyAllocated = Math.min(3, queueData.length)

  const tick = useCallback(() => {
    setCountdown((prev) => {
      if (prev <= 0) {
        setQrModalOpen(false)
        return 0
      }
      return prev - 1
    })
  }, [])

  useEffect(() => {
    if (!qrModalOpen) {
      setCountdown(15 * 60)
      return
    }
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [qrModalOpen, tick])

  function handleGenerateQr(record: QueueItem) {
    setSelectedApplicant(record)
    setCountdown(15 * 60)
    setQrModalOpen(true)
  }

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const columns = [
    { title: '排序', dataIndex: 'rank', key: 'rank', width: 70, align: 'center' as const },
    { title: '申请人', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '家庭人数', dataIndex: 'familyCount', key: 'familyCount', width: 90, align: 'center' as const },
    {
      title: '优先等级',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      align: 'center' as const,
      render: (p: string) => <Tag color={getPriorityTagColor(p)}>{p}</Tag>,
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (d: string) => formatDate(d),
    },
    {
      title: '等待天数',
      dataIndex: 'waitDays',
      key: 'waitDays',
      width: 100,
      align: 'center' as const,
      render: (d: number) => `${d}天`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center' as const,
      render: (s: QueueStatus) => (
        <Tag color={s === 'waiting' ? 'default' : s === 'notified' ? 'processing' : 'success'}>
          {statusLabels[s]}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      align: 'center' as const,
      render: (_: unknown, record: QueueItem) =>
        record.rank === 1 && record.status === 'waiting' ? (
          <Button type="primary" size="small" icon={<QrCode size={14} />} onClick={() => handleGenerateQr(record)}>
            生成选房码
          </Button>
        ) : (
          <span style={{ color: '#999', fontSize: 13 }}>
            {record.status === 'selected' ? '已完成' : '排队中'}
          </span>
        ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 24, borderRadius: 8 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>配租队列</h2>
          </Col>
          <Col>
            <Row gutter={32}>
              <Col>
                <Statistic
                  title={<span style={{ color: '#666' }}><Users size={14} style={{ marginRight: 4, verticalAlign: -2 }} />队列中</span>}
                  value={waitingCount}
                  suffix="人"
                  valueStyle={{ color: '#1890ff', fontSize: 20, fontWeight: 600 }}
                />
              </Col>
              <Col>
                <Statistic
                  title={<span style={{ color: '#666' }}><Home size={14} style={{ marginRight: 4, verticalAlign: -2 }} />本月已配租</span>}
                  value={monthlyAllocated}
                  suffix="人"
                  valueStyle={{ color: '#52c41a', fontSize: 20, fontWeight: 600 }}
                />
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 8 }}>
        <Table
          columns={columns}
          dataSource={queueData}
          rowKey="id"
          pagination={false}
          size="middle"
          rowClassName={(_, index) =>
            index === 0 ? 'queue-first-row' : ''
          }
        />
      </Card>

      <Modal
        open={qrModalOpen}
        onCancel={() => setQrModalOpen(false)}
        footer={null}
        width={400}
        centered
        title="选房二维码"
      >
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div
            style={{
              width: 200,
              height: 200,
              margin: '0 auto 20px',
              background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px dashed #91caff',
            }}
          >
            <QrCode size={80} color="#1890ff" strokeWidth={1.5} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <span style={{ fontWeight: 600, fontSize: 16, color: '#1a1a2e' }}>
              {selectedApplicant?.applicantName}
            </span>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: countdown < 300 ? '#fff2f0' : '#f6ffed',
              border: `1px solid ${countdown < 300 ? '#ffccc7' : '#b7eb8f'}`,
              borderRadius: 8,
              padding: '8px 20px',
              marginBottom: 16,
            }}
          >
            <Clock size={16} color={countdown < 300 ? '#ff4d4f' : '#52c41a'} />
            <span style={{ fontSize: 22, fontWeight: 700, fontFamily: 'monospace', color: countdown < 300 ? '#ff4d4f' : '#52c41a' }}>
              {formatCountdown(countdown)}
            </span>
          </div>
          <div style={{ color: '#999', fontSize: 13, marginBottom: 20 }}>扫码进入选房</div>
          <Button
            type="primary"
            size="large"
            block
            onClick={() => {
              setQrModalOpen(false)
              navigate('/select-room')
            }}
          >
            直接进入选房
          </Button>
        </div>
      </Modal>

      <style>{`
        .queue-first-row td {
          background: #fafafa !important;
          font-weight: 500;
        }
      `}</style>
    </div>
  )
}
