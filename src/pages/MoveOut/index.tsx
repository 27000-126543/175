import { useState } from 'react'
import { Card, Steps, DatePicker, Select, Button, Table, Row, Col, Typography, Descriptions, Modal, message, Tag } from 'antd'
import { LogOut, FileCheck, DollarSign } from 'lucide-react'
import { formatCurrency } from '@/utils'
import dayjs from 'dayjs'

const { Title, Text } = Typography

interface InspectionItem {
  key: string
  name: string
  status: 'normal' | 'damaged' | 'missing'
}

const defaultInspectionItems: InspectionItem[] = [
  { key: 'wall', name: '墙面', status: 'normal' },
  { key: 'door', name: '门窗', status: 'normal' },
  { key: 'appliance', name: '家电', status: 'normal' },
  { key: 'furniture', name: '家具', status: 'normal' },
  { key: 'floor', name: '地板', status: 'normal' },
  { key: 'bathroom', name: '卫浴', status: 'normal' },
  { key: 'kitchen', name: '厨房设施', status: 'normal' },
  { key: 'other', name: '其他', status: 'normal' },
]

const statusLabels: Record<string, string> = {
  normal: '正常',
  damaged: '损坏',
  missing: '缺失',
}

const statusColors: Record<string, string> = {
  normal: '#10B981',
  damaged: '#ff4d4f',
  missing: '#faad14',
}

const deductionMap: Record<string, number> = {
  normal: 0,
  damaged: 300,
  missing: 500,
}

export default function MoveOutPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [moveOutDate, setMoveOutDate] = useState<dayjs.Dayjs | null>(null)
  const [moveOutReason, setMoveOutReason] = useState<string>('')
  const [inspectionItems, setInspectionItems] = useState<InspectionItem[]>(defaultInspectionItems)
  const [confirmRefundOpen, setConfirmRefundOpen] = useState(false)
  const [refundConfirmed, setRefundConfirmed] = useState(false)

  const deposit = 1840
  const totalDeduction = inspectionItems.reduce((sum, item) => sum + deductionMap[item.status], 0)
  const refundAmount = deposit - totalDeduction

  const handleNextStep = () => {
    if (currentStep === 0) {
      if (!moveOutDate || !moveOutReason) {
        message.warning('请填写完整的退房信息')
        return
      }
    }
    setCurrentStep(currentStep + 1)
  }

  const handleConfirmRefund = () => {
    setRefundConfirmed(true)
    setConfirmRefundOpen(false)
    message.success('退款确认成功')
  }

  const updateInspectionStatus = (key: string, status: 'normal' | 'damaged' | 'missing') => {
    setInspectionItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, status } : item))
    )
  }

  const columns = [
    {
      title: '查验项目',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record: InspectionItem) => (
        <Select
          value={status}
          onChange={(val) => updateInspectionStatus(record.key, val as 'normal' | 'damaged' | 'missing')}
          style={{ width: 120 }}
          options={[
            { value: 'normal', label: <Tag color="#10B981">正常</Tag> },
            { value: 'damaged', label: <Tag color="#ff4d4f">损坏</Tag> },
            { value: 'missing', label: <Tag color="#faad14">缺失</Tag> },
          ]}
        />
      ),
    },
    {
      title: '扣除金额',
      key: 'deduction',
      render: (_: unknown, record: InspectionItem) => (
        <Text style={{ color: record.status !== 'normal' ? '#ff4d4f' : '#999' }}>
          {deductionMap[record.status] > 0 ? `-${formatCurrency(deductionMap[record.status])}` : '—'}
        </Text>
      ),
    },
  ]

  const renderStep0 = () => (
    <Card style={{ marginTop: 16 }}>
      <Title level={5} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <LogOut size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        退房申请
      </Title>
      <Row gutter={[24, 16]}>
        <Col span={12}>
          <Text style={{ display: 'block', marginBottom: 8 }}>退房日期</Text>
          <DatePicker
            style={{ width: '100%' }}
            value={moveOutDate}
            onChange={(date) => setMoveOutDate(date)}
            placeholder="请选择退房日期"
            disabledDate={(current) => current && current < dayjs().endOf('day')}
          />
        </Col>
        <Col span={12}>
          <Text style={{ display: 'block', marginBottom: 8 }}>退房原因</Text>
          <Select
            style={{ width: '100%' }}
            value={moveOutReason}
            onChange={setMoveOutReason}
            placeholder="请选择退房原因"
            options={[
              { value: 'purchase', label: '已购新房' },
              { value: 'relocation', label: '工作调动' },
              { value: 'income_exceed', label: '收入超标' },
              { value: 'voluntary', label: '自愿退租' },
              { value: 'other', label: '其他原因' },
            ]}
          />
        </Col>
      </Row>
      <div style={{ marginTop: 24, textAlign: 'right' }}>
        <Button type="primary" style={{ background: '#1B3A5C' }} onClick={handleNextStep}>
          提交申请
        </Button>
      </div>
    </Card>
  )

  const renderStep1 = () => (
    <Card style={{ marginTop: 16 }}>
      <Title level={5} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <FileCheck size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        上门查验清单
      </Title>
      <Table
        dataSource={inspectionItems}
        columns={columns}
        pagination={false}
        bordered
        size="middle"
      />
      <div style={{ marginTop: 16, background: '#f8f9fa', padding: 16, borderRadius: 8 }}>
        <Row>
          <Col span={8}>
            <Text type="secondary">正常项目：</Text>
            <Text strong style={{ color: '#10B981' }}>
              {inspectionItems.filter((i) => i.status === 'normal').length} 项
            </Text>
          </Col>
          <Col span={8}>
            <Text type="secondary">损坏项目：</Text>
            <Text strong style={{ color: '#ff4d4f' }}>
              {inspectionItems.filter((i) => i.status === 'damaged').length} 项
            </Text>
          </Col>
          <Col span={8}>
            <Text type="secondary">缺失项目：</Text>
            <Text strong style={{ color: '#faad14' }}>
              {inspectionItems.filter((i) => i.status === 'missing').length} 项
            </Text>
          </Col>
        </Row>
      </div>
      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <Button style={{ marginRight: 8 }} onClick={() => setCurrentStep(0)}>上一步</Button>
        <Button type="primary" style={{ background: '#1B3A5C' }} onClick={handleNextStep}>
          确认查验结果
        </Button>
      </div>
    </Card>
  )

  const renderStep2 = () => (
    <Card style={{ marginTop: 16 }}>
      <Title level={5} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <DollarSign size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        结算退款
      </Title>
      <Descriptions column={1} bordered size="middle">
        <Descriptions.Item label="押金金额">
          <Text strong style={{ color: '#1B3A5C', fontSize: 16 }}>{formatCurrency(deposit)}</Text>
        </Descriptions.Item>
      </Descriptions>

      {totalDeduction > 0 && (
        <div style={{ margin: '16px 0' }}>
          <Text strong style={{ color: '#ff4d4f', display: 'block', marginBottom: 8 }}>扣除明细：</Text>
          {inspectionItems
            .filter((i) => i.status !== 'normal')
            .map((item) => (
              <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <Text>
                  {item.name}
                  <Tag color={statusColors[item.status]} style={{ marginLeft: 8 }}>
                    {statusLabels[item.status]}
                  </Tag>
                </Text>
                <Text style={{ color: '#ff4d4f' }}>-{formatCurrency(deductionMap[item.status])}</Text>
              </div>
            ))}
          <div style={{ borderTop: '1px dashed #d9d9d9', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
            <Text strong>扣除合计</Text>
            <Text strong style={{ color: '#ff4d4f' }}>-{formatCurrency(totalDeduction)}</Text>
          </div>
        </div>
      )}

      <div style={{ background: '#f0fdf4', padding: 20, borderRadius: 8, border: '2px solid #10B981', textAlign: 'center', margin: '16px 0' }}>
        <Text style={{ fontSize: 14, color: '#666' }}>应退金额</Text>
        <div>
          <Text style={{ fontSize: 32, fontWeight: 700, color: '#10B981' }}>{formatCurrency(refundAmount)}</Text>
        </div>
      </div>

      <div style={{ textAlign: 'right', marginTop: 16 }}>
        <Button style={{ marginRight: 8 }} onClick={() => setCurrentStep(1)}>上一步</Button>
        {refundConfirmed ? (
          <Button type="primary" disabled>已确认退款</Button>
        ) : (
          <Button type="primary" style={{ background: '#10B981', borderColor: '#10B981' }} onClick={() => setConfirmRefundOpen(true)}>
            确认退款
          </Button>
        )}
      </div>

      <Modal
        title="确认退款"
        open={confirmRefundOpen}
        onCancel={() => setConfirmRefundOpen(false)}
        onOk={handleConfirmRefund}
        okText="确认"
        okButtonProps={{ style: { background: '#10B981', borderColor: '#10B981' } }}
      >
        <div style={{ textAlign: 'center', padding: 20 }}>
          <Text style={{ fontSize: 16 }}>确认将 <Text strong style={{ color: '#10B981' }}>{formatCurrency(refundAmount)}</Text> 退回至住户账户？</Text>
        </div>
      </Modal>
    </Card>
  )

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Title level={3} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <LogOut size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        退房管理
      </Title>

      <Card bodyStyle={{ padding: 24 }}>
        <Steps
          current={currentStep}
          items={[
            { title: '提交申请', description: '填写退房信息' },
            { title: '上门查验', description: '查验房屋状况' },
            { title: '结算退款', description: '确认退款金额' },
          ]}
        />
      </Card>

      {currentStep === 0 && renderStep0()}
      {currentStep === 1 && renderStep1()}
      {currentStep === 2 && renderStep2()}
    </div>
  )
}
