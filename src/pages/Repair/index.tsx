import { useState } from 'react'
import { Card, Button, Modal, Select, Input, Upload, Steps, Rate, Row, Col, Typography, Statistic, Tag, message } from 'antd'
import { Wrench, Plus, Clock, AlertTriangle, Star } from 'lucide-react'
import { useRepairStore } from '@/stores/repairStore'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency, formatDate, getRepairTypeLabel, getRepairStatusLabel, getStatusTagColor } from '@/utils'
import type { RepairOrder, RepairType } from '@/types'

const { Title, Text } = Typography
const { TextArea } = Input

const repairTypeOptions: { value: RepairType; label: string }[] = [
  { value: 'plumbing', label: '水管' },
  { value: 'electrical', label: '电路' },
  { value: 'door_window', label: '门窗' },
  { value: 'appliance', label: '家电' },
  { value: 'wall', label: '墙面' },
  { value: 'other', label: '其他' },
]

const statusSteps = ['submitted', 'assigned', 'in_progress', 'completed', 'rated']

function getStepIndex(status: string): number {
  return statusSteps.indexOf(status)
}

function RepairTimeline({ repair }: { repair: RepairOrder }) {
  const current = getStepIndex(repair.status)

  return (
    <Steps
      current={current}
      size="small"
      items={statusSteps.map((step) => ({
        title: getRepairStatusLabel(step as RepairOrder['status']),
        description: step === 'submitted'
          ? formatDate(repair.createdAt)
          : step === 'assigned' && repair.assignedAt
            ? formatDate(repair.assignedAt)
            : undefined,
      }))}
    />
  )
}

function RateModal({ repair, open, onClose }: { repair: RepairOrder | null; open: boolean; onClose: () => void }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const { rateRepair } = useRepairStore()

  const handleSubmit = () => {
    if (!repair) return
    rateRepair(repair.id, rating, comment)
    message.success('评价提交成功')
    onClose()
  }

  return (
    <Modal
      title="评价维修服务"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText="提交评价"
      okButtonProps={{ style: { background: '#10B981', borderColor: '#10B981' } }}
    >
      {repair && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <Text type="secondary">报修单号：</Text>
            <Text strong>{repair.id}</Text>
          </div>
          <div style={{ marginBottom: 16 }}>
            <Text type="secondary">故障类型：</Text>
            <Text strong>{getRepairTypeLabel(repair.type)}</Text>
          </div>
          <div style={{ marginBottom: 16 }}>
            <Text type="secondary">维修团队：</Text>
            <Text strong>{repair.assignedTeam}</Text>
          </div>
          <div style={{ marginBottom: 24, textAlign: 'center' }}>
            <Text style={{ display: 'block', marginBottom: 8 }}>服务评分</Text>
            <Rate value={rating} onChange={setRating} style={{ fontSize: 36 }} />
          </div>
          <div>
            <Text style={{ display: 'block', marginBottom: 8 }}>评价内容</Text>
            <TextArea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="请输入您对本次维修服务的评价..."
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function RepairPage() {
  const { repairs, addRepair } = useRepairStore()
  const { currentUser } = useAuthStore()
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [rateModalOpen, setRateModalOpen] = useState(false)
  const [selectedRepair, setSelectedRepair] = useState<RepairOrder | null>(null)
  const [formType, setFormType] = useState<RepairType>('plumbing')
  const [formDesc, setFormDesc] = useState('')
  const [fileList, setFileList] = useState<any[]>([])

  const myRepairs = currentUser
    ? repairs.filter((r) => r.applicantId === currentUser.id)
    : repairs

  const thisMonthCount = myRepairs.filter((r) => {
    const d = new Date(r.createdAt)
    const now = new Date()
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length

  const completedRepairs = myRepairs.filter((r) => r.status === 'completed' || r.status === 'rated')
  const avgResponseHours = completedRepairs.length > 0 ? 18.5 : 0

  const handleSubmitRepair = () => {
    if (!formDesc.trim()) {
      message.warning('请填写故障描述')
      return
    }
    const newRepair: RepairOrder = {
      id: `r${Date.now()}`,
      applicantId: currentUser?.id || 'a1',
      applicantName: currentUser?.name || '张明',
      housingUnitId: 'h3',
      unitName: '江北城公租房小区 2栋2单元504',
      type: formType,
      description: formDesc,
      images: fileList.map((f) => f.url || f.name),
      status: 'submitted',
      assignedTeam: '',
      assignedAt: '',
      escalated: false,
      rating: 0,
      ratingComment: '',
      createdAt: new Date().toISOString(),
    }
    addRepair(newRepair)
    setFormType('plumbing')
    setFormDesc('')
    setFileList([])
    setFormModalOpen(false)
    message.success('报修提交成功')
  }

  const isEscalated = (repair: RepairOrder) => {
    if (repair.status !== 'submitted') return false
    const submittedAt = new Date(repair.createdAt).getTime()
    const now = Date.now()
    const hoursDiff = (now - submittedAt) / (1000 * 60 * 60)
    return hoursDiff > 2 && !repair.assignedTeam
  }

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ color: '#1B3A5C', margin: 0 }}>
            <Wrench size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            维修管理
          </Title>
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<Plus size={16} />}
            style={{ background: '#10B981', borderColor: '#10B981' }}
            onClick={() => setFormModalOpen(true)}
          >
            我要报修
          </Button>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>本月报修</Text>}
              value={thisMonthCount}
              suffix="次"
              prefix={<Wrench size={16} style={{ marginRight: 4, verticalAlign: 'middle', color: '#1B3A5C' }} />}
              prefixCls=""
              valueStyle={{ color: '#1B3A5C', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>平均响应</Text>}
              value={avgResponseHours}
              suffix="小时"
              prefix={<Clock size={16} style={{ marginRight: 4, verticalAlign: 'middle', color: '#10B981' }} />}
              prefixCls=""
              valueStyle={{ color: '#10B981', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
      </Row>

      <Title level={4} style={{ color: '#1B3A5C', marginBottom: 16 }}>我的报修</Title>

      {myRepairs.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无报修记录</div>
        </Card>
      ) : (
        myRepairs.map((repair) => (
          <Card
            key={repair.id}
            style={{
              marginBottom: 16,
              borderLeft: `4px solid ${repair.escalated || isEscalated(repair) ? '#ff4d4f' : '#1B3A5C'}`,
            }}
            bodyStyle={{ padding: 20 }}
          >
            <Row justify="space-between" align="top" style={{ marginBottom: 16 }}>
              <Col>
                <Row gutter={16} align="middle">
                  <Col>
                    <Text type="secondary">报修单号</Text><br />
                    <Text strong>{repair.id}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">故障类型</Text><br />
                    <Tag color="#1B3A5C">{getRepairTypeLabel(repair.type)}</Tag>
                  </Col>
                  <Col>
                    <Text type="secondary">房源</Text><br />
                    <Text strong>{repair.unitName}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">提交时间</Text><br />
                    <Text strong>{formatDate(repair.createdAt)}</Text>
                  </Col>
                  <Col>
                    <Tag color={getStatusTagColor(repair.status)}>{getRepairStatusLabel(repair.status)}</Tag>
                  </Col>
                </Row>
              </Col>
              <Col>
                {repair.status === 'completed' && (
                  <Button
                    type="primary"
                    icon={<Star size={14} />}
                    style={{ background: '#10B981', borderColor: '#10B981' }}
                    onClick={() => {
                      setSelectedRepair(repair)
                      setRateModalOpen(true)
                    }}
                  >
                    评价
                  </Button>
                )}
                {repair.status === 'rated' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Rate disabled value={repair.rating} style={{ fontSize: 14 }} />
                  </div>
                )}
              </Col>
            </Row>

            <div style={{ marginBottom: 12 }}>
              <Text type="secondary">故障描述：</Text>
              <Text>{repair.description}</Text>
            </div>

            {(repair.escalated || isEscalated(repair)) && (
              <div style={{ padding: '8px 12px', background: '#fff2f0', borderRadius: 6, border: '1px solid #ffccc7', marginBottom: 12 }}>
                <AlertTriangle size={14} style={{ color: '#ff4d4f', marginRight: 6, verticalAlign: 'middle' }} />
                <Text style={{ color: '#ff4d4f', fontSize: 13 }}>
                  该工单已超过2小时未派单，已自动升级催办
                </Text>
              </div>
            )}

            {repair.assignedTeam && (
              <div style={{ marginBottom: 12 }}>
                <Text type="secondary">维修团队：</Text>
                <Text strong style={{ color: '#10B981' }}>{repair.assignedTeam}</Text>
              </div>
            )}

            <RepairTimeline repair={repair} />
          </Card>
        ))
      )}

      <Modal
        title="我要报修"
        open={formModalOpen}
        onCancel={() => setFormModalOpen(false)}
        onOk={handleSubmitRepair}
        okText="提交报修"
        okButtonProps={{ style: { background: '#10B981', borderColor: '#10B981' } }}
        width={560}
      >
        <div style={{ marginBottom: 16 }}>
          <Text style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>故障类型</Text>
          <Select
            style={{ width: '100%' }}
            value={formType}
            onChange={setFormType}
            options={repairTypeOptions}
            placeholder="请选择故障类型"
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Text style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>故障描述</Text>
          <TextArea
            rows={4}
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            placeholder="请详细描述故障情况，以便维修人员准备工具和配件..."
          />
        </div>
        <div>
          <Text style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>图片上传</Text>
          <Upload
            listType="picture-card"
            fileList={fileList}
            onChange={({ fileList: newFileList }) => setFileList(newFileList)}
            beforeUpload={() => false}
          >
            {fileList.length < 4 && '+ 上传'}
          </Upload>
        </div>
      </Modal>

      <RateModal repair={selectedRepair} open={rateModalOpen} onClose={() => setRateModalOpen(false)} />
    </div>
  )
}
