import { useState, useRef, useEffect } from 'react'
import { Tabs, Card, Tag, Button, Modal, Descriptions, Row, Col, Typography, message, InputNumber, Input, Table } from 'antd'
import { FileText, CheckCircle, Phone, MapPin, Building2 } from 'lucide-react'
import { useContractStore } from '@/stores/contractStore'
import type { RenewalRecord } from '@/stores/contractStore'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency, formatDate, getStatusTagColor } from '@/utils'
import type { Contract } from '@/types'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { TextArea } = Input

const contractStatusLabels: Record<string, string> = {
  pending_sign: '待签署',
  active: '生效中',
  terminated: '已终止',
}

const renewalStatusLabels: Record<string, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
}

const renewalStatusColors: Record<string, string> = {
  pending: 'orange',
  approved: 'green',
  rejected: 'red',
}

function SignModal({ contract, open, onClose }: { contract: Contract | null; open: boolean; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawing, setDrawing] = useState(false)
  const [signed, setSigned] = useState(false)
  const { updateContractStatus, activateDoorAccess } = useContractStore()

  useEffect(() => {
    if (open && canvasRef.current) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.strokeStyle = '#1B3A5C'
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
      }
    }
    setSigned(false)
  }, [open])

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      }
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top }
  }

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (signed) return
    setDrawing(true)
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const pos = getPos(e)
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing || signed) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const pos = getPos(e)
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
  }

  const stopDraw = () => {
    setDrawing(false)
  }

  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvasRef.current!.width, canvasRef.current!.height)
  }

  const handleSign = () => {
    if (!contract) return
    updateContractStatus(contract.id, 'active')
    activateDoorAccess(contract.id)
    setSigned(true)
    message.success('合同签署成功！门禁已激活')
  }

  if (!contract) return null

  return (
    <Modal
      title="签署合同"
      open={open}
      onCancel={onClose}
      width={680}
      footer={signed ? <Button type="primary" onClick={onClose}>关闭</Button> : null}
    >
      {signed ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <CheckCircle size={64} color="#10B981" style={{ marginBottom: 16 }} />
          <Title level={4} style={{ color: '#10B981' }}>合同签署成功</Title>
          <div style={{ background: '#f0fdf4', border: '1px solid #10B981', borderRadius: 8, padding: 16, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle size={20} color="#10B981" />
            <Text style={{ color: '#10B981', fontWeight: 600 }}>门禁已激活</Text>
          </div>
          <div style={{ marginTop: 24, color: '#666' }}>
            <Text>合同编号：{contract.id} 已生效，您可使用门禁卡正常出入小区</Text>
          </div>
        </div>
      ) : (
        <>
          <Descriptions column={1} bordered size="small" style={{ marginBottom: 24 }}>
            <Descriptions.Item label="合同编号">{contract.id}</Descriptions.Item>
            <Descriptions.Item label="住户">{contract.applicantName}</Descriptions.Item>
            <Descriptions.Item label="房源">{contract.unitName}</Descriptions.Item>
            <Descriptions.Item label="租期">{formatDate(contract.startDate)} 至 {formatDate(contract.endDate)}</Descriptions.Item>
            <Descriptions.Item label="月租金">{formatCurrency(contract.monthlyRent)}</Descriptions.Item>
            <Descriptions.Item label="押金">{formatCurrency(contract.deposit)}</Descriptions.Item>
          </Descriptions>
          <div style={{ background: '#f8f9fa', padding: 16, borderRadius: 8, marginBottom: 24 }}>
            <Title level={5} style={{ marginBottom: 12, color: '#1B3A5C' }}>合同条款</Title>
            <Text style={{ color: '#555', lineHeight: 2 }}>
              1. 承租人应按月足额缴纳租金，逾期超过15日将产生滞纳金。<br />
              2. 承租人不得将房屋转租、转借他人使用。<br />
              3. 承租人应爱护房屋及设施，如有损坏应照价赔偿。<br />
              4. 退租需提前30日书面通知物业管理处。<br />
              5. 合同期满前30日，承租人可申请续租。<br />
              6. 违反上述条款将按相关规定处理，严重者将启动清退程序。
            </Text>
          </div>
          <Title level={5} style={{ marginBottom: 12, color: '#1B3A5C' }}>电子签名</Title>
          <div style={{ border: '2px dashed #1B3A5C', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
            <canvas
              ref={canvasRef}
              width={620}
              height={200}
              style={{ cursor: 'crosshair', display: 'block', width: '100%' }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={stopDraw}
              onMouseLeave={stopDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={stopDraw}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <Button onClick={clearCanvas}>清除签名</Button>
            <Button type="primary" style={{ background: '#10B981' }} onClick={handleSign}>
              确认签署
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}

function MoveInGuide() {
  return (
    <div style={{ marginTop: 24 }}>
      <Title level={4} style={{ color: '#1B3A5C', marginBottom: 16 }}>
        <FileText size={20} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        入住指南
      </Title>
      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card
            style={{ borderColor: '#1B3A5C', height: '100%' }}
            bodyStyle={{ padding: 20 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Building2 size={20} color="#1B3A5C" />
              <Text strong style={{ color: '#1B3A5C', fontSize: 15 }}>小区信息</Text>
            </div>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="小区名称">江北城公租房小区</Descriptions.Item>
              <Descriptions.Item label="所属区域">江北区</Descriptions.Item>
              <Descriptions.Item label="总户数">520户</Descriptions.Item>
              <Descriptions.Item label="入住率">92.7%</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
        <Col span={8}>
          <Card
            style={{ borderColor: '#10B981', height: '100%' }}
            bodyStyle={{ padding: 20 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Phone size={20} color="#10B981" />
              <Text strong style={{ color: '#10B981', fontSize: 15 }}>物业联系电话</Text>
            </div>
            <div style={{ lineHeight: 2.2 }}>
              <Text>物业服务中心：023-6789-0001</Text><br />
              <Text>24小时报修热线：023-6789-0002</Text><br />
              <Text>保安值班室：023-6789-0003</Text><br />
              <Text>社区居委会：023-6789-0004</Text>
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card
            style={{ borderColor: '#1B3A5C', height: '100%' }}
            bodyStyle={{ padding: 20 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <MapPin size={20} color="#1B3A5C" />
              <Text strong style={{ color: '#1B3A5C', fontSize: 15 }}>周边配套</Text>
            </div>
            <div style={{ lineHeight: 2.2 }}>
              <Text>江北城小学（步行5分钟）</Text><br />
              <Text>江北区人民医院（车程10分钟）</Text><br />
              <Text>永辉超市江北店（步行8分钟）</Text><br />
              <Text>轨道交通6号线江北城站（步行3分钟）</Text>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default function ContractPage() {
  const { contracts, renewals, addRenewal, approveRenewal, rejectRenewal } = useContractStore()
  const { hasRole } = useAuthStore()
  const [activeTab, setActiveTab] = useState<string>('pending_sign')
  const [signModalOpen, setSignModalOpen] = useState(false)
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null)
  const [renewalModalOpen, setRenewalModalOpen] = useState(false)
  const [renewalContract, setRenewalContract] = useState<Contract | null>(null)
  const [renewalYears, setRenewalYears] = useState<number>(1)
  const [renewalRemark, setRenewalRemark] = useState<string>('')
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectRenewalId, setRejectRenewalId] = useState<string>('')
  const [rejectComment, setRejectComment] = useState<string>('')

  const isAdmin = hasRole('community_admin') || hasRole('district_admin') || hasRole('city_admin')

  const filteredContracts = contracts.filter((c) => c.status === activeTab)

  const openSignModal = (contract: Contract) => {
    setSelectedContract(contract)
    setSignModalOpen(true)
  }

  const openRenewalModal = (contract: Contract) => {
    setRenewalContract(contract)
    setRenewalYears(1)
    setRenewalRemark('')
    setRenewalModalOpen(true)
  }

  const handleRenewalSubmit = () => {
    if (!renewalContract) return
    const renewal: RenewalRecord = {
      id: `RN${Date.now()}`,
      contractId: renewalContract.id,
      applicantName: renewalContract.applicantName,
      unitName: renewalContract.unitName,
      years: renewalYears,
      remark: renewalRemark,
      status: 'pending',
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      reviewComment: '',
    }
    addRenewal(renewal)
    setRenewalModalOpen(false)
    message.success('续租申请已提交')
  }

  const handleApprove = (id: string) => {
    approveRenewal(id)
    message.success('续租申请已通过，合同已延期')
  }

  const openRejectModal = (id: string) => {
    setRejectRenewalId(id)
    setRejectComment('')
    setRejectModalOpen(true)
  }

  const handleRejectSubmit = () => {
    rejectRenewal(rejectRenewalId, rejectComment)
    setRejectModalOpen(false)
    message.success('续租申请已驳回')
  }

  const hasPendingRenewal = (contractId: string) => {
    return renewals.some((r) => r.contractId === contractId && r.status === 'pending')
  }

  const renderCard = (contract: Contract) => (
    <Card
      key={contract.id}
      style={{ marginBottom: 16, borderLeft: `4px solid ${contract.status === 'active' ? '#10B981' : contract.status === 'pending_sign' ? '#1B3A5C' : '#ff4d4f'}` }}
      bodyStyle={{ padding: 20 }}
    >
      <Row justify="space-between" align="middle">
        <Col>
          <Row gutter={24}>
            <Col>
              <Text type="secondary">合同编号</Text><br />
              <Text strong>{contract.id}</Text>
            </Col>
            <Col>
              <Text type="secondary">住户</Text><br />
              <Text strong>{contract.applicantName}</Text>
            </Col>
            <Col>
              <Text type="secondary">房源</Text><br />
              <Text strong>{contract.unitName}</Text>
            </Col>
            <Col>
              <Text type="secondary">租期</Text><br />
              <Text strong>{formatDate(contract.startDate)} ~ {formatDate(contract.endDate)}</Text>
            </Col>
            <Col>
              <Text type="secondary">月租</Text><br />
              <Text strong style={{ color: '#1B3A5C' }}>{formatCurrency(contract.monthlyRent)}</Text>
            </Col>
            <Col>
              <Text type="secondary">押金</Text><br />
              <Text strong>{formatCurrency(contract.deposit)}</Text>
            </Col>
          </Row>
        </Col>
        <Col style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tag color={getStatusTagColor(contract.status)}>{contractStatusLabels[contract.status]}</Tag>
          {contract.status === 'active' && hasPendingRenewal(contract.id) && (
            <Tag color="orange">续租审核中</Tag>
          )}
          {contract.status === 'active' && contract.doorAccessActivated && (
            <Tag icon={<CheckCircle size={12} />} color="success">门禁已激活</Tag>
          )}
          {contract.status === 'pending_sign' && (
            <Button type="primary" style={{ background: '#10B981', borderColor: '#10B981' }} onClick={() => openSignModal(contract)}>
              签署合同
            </Button>
          )}
        </Col>
      </Row>
    </Card>
  )

  const activeContracts = contracts.filter((c) => c.status === 'active')

  const renderRenewalApply = () => (
    <div>
      {activeContracts.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无生效中的合同</div>
        </Card>
      ) : (
        activeContracts.map((contract) => (
          <Card
            key={contract.id}
            style={{ marginBottom: 16, borderLeft: '4px solid #10B981' }}
            bodyStyle={{ padding: 20 }}
          >
            <Row justify="space-between" align="middle">
              <Col>
                <Row gutter={24}>
                  <Col>
                    <Text type="secondary">合同编号</Text><br />
                    <Text strong>{contract.id}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">住户</Text><br />
                    <Text strong>{contract.applicantName}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">房源</Text><br />
                    <Text strong>{contract.unitName}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">租期</Text><br />
                    <Text strong>{formatDate(contract.startDate)} ~ {formatDate(contract.endDate)}</Text>
                  </Col>
                  <Col>
                    <Text type="secondary">月租</Text><br />
                    <Text strong style={{ color: '#1B3A5C' }}>{formatCurrency(contract.monthlyRent)}</Text>
                  </Col>
                </Row>
              </Col>
              <Col style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {hasPendingRenewal(contract.id) ? (
                  <Tag color="orange">续租审核中</Tag>
                ) : (
                  <Button type="primary" style={{ background: '#1B3A5C', borderColor: '#1B3A5C' }} onClick={() => openRenewalModal(contract)}>
                    申请续租
                  </Button>
                )}
              </Col>
            </Row>
          </Card>
        ))
      )}
    </div>
  )

  const renewalColumns = [
    { title: '申请编号', dataIndex: 'id', key: 'id' },
    { title: '合同编号', dataIndex: 'contractId', key: 'contractId' },
    { title: '住户', dataIndex: 'applicantName', key: 'applicantName' },
    { title: '房源', dataIndex: 'unitName', key: 'unitName' },
    { title: '续租年限', dataIndex: 'years', key: 'years', render: (years: number) => `${years}年` },
    { title: '申请时间', dataIndex: 'createdAt', key: 'createdAt' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color={renewalStatusColors[status]}>{renewalStatusLabels[status]}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: RenewalRecord) =>
        record.status === 'pending' ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="primary" size="small" style={{ background: '#10B981', borderColor: '#10B981' }} onClick={() => handleApprove(record.id)}>
              同意
            </Button>
            <Button danger size="small" onClick={() => openRejectModal(record.id)}>
              驳回
            </Button>
          </div>
        ) : (
          <Text type="secondary">
            {record.status === 'rejected' && record.reviewComment ? `驳回原因：${record.reviewComment}` : '-'}
          </Text>
        ),
    },
  ]

  const renderRenewalApproval = () => (
    <Table
      columns={renewalColumns}
      dataSource={renewals}
      rowKey="id"
      pagination={false}
      locale={{ emptyText: '暂无续租申请' }}
    />
  )

  const tabItems = [
    { key: 'pending_sign', label: `待签署 (${contracts.filter((c) => c.status === 'pending_sign').length})` },
    { key: 'active', label: `生效中 (${contracts.filter((c) => c.status === 'active').length})` },
    { key: 'terminated', label: `已终止 (${contracts.filter((c) => c.status === 'terminated').length})` },
    { key: 'renewal_apply', label: '续租申请' },
    ...(isAdmin ? [{ key: 'renewal_approval', label: `续租审批 (${renewals.filter((r) => r.status === 'pending').length})` }] : []),
  ]

  const renderTabContent = () => {
    if (activeTab === 'renewal_apply') return renderRenewalApply()
    if (activeTab === 'renewal_approval') return renderRenewalApproval()
    if (filteredContracts.length === 0) {
      return (
        <Card>
          <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无相关合同</div>
        </Card>
      )
    }
    return filteredContracts.map(renderCard)
  }

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Title level={3} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <FileText size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        合同管理
      </Title>
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        style={{ marginBottom: 16 }}
      />
      {renderTabContent()}
      <MoveInGuide />
      <SignModal contract={selectedContract} open={signModalOpen} onClose={() => setSignModalOpen(false)} />
      <Modal
        title="申请续租"
        open={renewalModalOpen}
        onCancel={() => setRenewalModalOpen(false)}
        onOk={handleRenewalSubmit}
        okText="提交申请"
        cancelText="取消"
      >
        {renewalContract && (
          <>
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="合同编号">{renewalContract.id}</Descriptions.Item>
              <Descriptions.Item label="住户">{renewalContract.applicantName}</Descriptions.Item>
              <Descriptions.Item label="房源">{renewalContract.unitName}</Descriptions.Item>
              <Descriptions.Item label="当前租期">{formatDate(renewalContract.startDate)} ~ {formatDate(renewalContract.endDate)}</Descriptions.Item>
            </Descriptions>
            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>续租年限</Text>
              <InputNumber
                min={1}
                max={5}
                value={renewalYears}
                onChange={(val) => setRenewalYears(val || 1)}
                addonAfter="年"
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>备注</Text>
              <TextArea
                rows={3}
                value={renewalRemark}
                onChange={(e) => setRenewalRemark(e.target.value)}
                placeholder="请输入续租备注信息"
                maxLength={200}
              />
            </div>
          </>
        )}
      </Modal>
      <Modal
        title="驳回续租申请"
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        onOk={handleRejectSubmit}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
        cancelText="取消"
      >
        <div>
          <Text strong style={{ display: 'block', marginBottom: 8 }}>驳回原因</Text>
          <TextArea
            rows={4}
            value={rejectComment}
            onChange={(e) => setRejectComment(e.target.value)}
            placeholder="请输入驳回原因"
            maxLength={200}
          />
        </div>
      </Modal>
    </div>
  )
}
