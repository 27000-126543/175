import { useState } from 'react'
import { Tabs, Card, Tag, Button, Modal, Row, Col, Typography, Statistic, Alert } from 'antd'
import { Wallet, DollarSign, Clock, AlertTriangle, CheckCircle } from 'lucide-react'
import { usePaymentStore } from '@/stores/paymentStore'
import { formatCurrency, formatDate, getStatusTagColor } from '@/utils'
import type { Payment } from '@/types'

const { Title, Text } = Typography

const paymentStatusLabels: Record<string, string> = {
  unpaid: '待缴费',
  paid: '已缴费',
  overdue: '逾期',
}

export default function PaymentPage() {
  const { payments, payPayment } = usePaymentStore()
  const [activeTab, setActiveTab] = useState<string>('unpaid')
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)

  const overduePayments = payments.filter((p) => p.status === 'overdue')
  const unpaidPayments = payments.filter((p) => p.status === 'unpaid')
  const paidPayments = payments.filter((p) => p.status === 'paid')

  const totalUnpaid = unpaidPayments.reduce((sum, p) => sum + p.amount, 0)
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount, 0)
  const totalOverdue = overduePayments.reduce((sum, p) => sum + p.amount + p.lateFee, 0)

  const filteredPayments = payments.filter((p) => p.status === activeTab)

  const openPayModal = (payment: Payment) => {
    setSelectedPayment(payment)
    setPayModalOpen(true)
  }

  const handlePay = () => {
    if (!selectedPayment) return
    payPayment(selectedPayment.id)
    setPayModalOpen(false)
    setSelectedPayment(null)
  }

  const renderCard = (payment: Payment) => (
    <Card
      key={payment.id}
      style={{
        marginBottom: 12,
        borderLeft: `4px solid ${payment.status === 'overdue' ? '#ff4d4f' : payment.status === 'unpaid' ? '#1B3A5C' : '#10B981'}`,
      }}
      bodyStyle={{ padding: 16 }}
    >
      <Row justify="space-between" align="middle">
        <Col>
          <Row gutter={20} align="middle">
            <Col>
              <Text type="secondary">月份</Text><br />
              <Text strong style={{ fontSize: 15 }}>{payment.month}</Text>
            </Col>
            <Col>
              <Text type="secondary">金额</Text><br />
              <Text strong style={{ color: '#1B3A5C', fontSize: 16 }}>{formatCurrency(payment.amount)}</Text>
            </Col>
            {payment.lateFee > 0 && (
              <Col>
                <Text type="secondary">滞纳金</Text><br />
                <Text strong style={{ color: '#ff4d4f' }}>{formatCurrency(payment.lateFee)}</Text>
              </Col>
            )}
            <Col>
              <Text type="secondary">到期日</Text><br />
              <Text strong>{formatDate(payment.dueDate)}</Text>
            </Col>
            {payment.status === 'paid' && (
              <Col>
                <Text type="secondary">缴费日期</Text><br />
                <Text strong>{formatDate(payment.paidDate)}</Text>
              </Col>
            )}
            {payment.overdueDays > 0 && (
              <Col>
                <Text type="secondary">逾期天数</Text><br />
                <Text strong style={{ color: '#ff4d4f' }}>{payment.overdueDays}天</Text>
              </Col>
            )}
          </Row>
        </Col>
        <Col style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Tag color={getStatusTagColor(payment.status)}>{paymentStatusLabels[payment.status]}</Tag>
          {payment.status === 'unpaid' && (
            <Button type="primary" style={{ background: '#10B981', borderColor: '#10B981' }} onClick={() => openPayModal(payment)}>
              立即缴费
            </Button>
          )}
          {payment.status === 'overdue' && (
            <Button type="primary" danger onClick={() => openPayModal(payment)}>
              立即缴费
            </Button>
          )}
        </Col>
      </Row>
      {payment.status === 'overdue' && (
        <div style={{ marginTop: 12, padding: '8px 12px', background: '#fff2f0', borderRadius: 6, border: '1px solid #ffccc7' }}>
          <AlertTriangle size={14} style={{ color: '#ff4d4f', marginRight: 6, verticalAlign: 'middle' }} />
          <Text style={{ color: '#ff4d4f', fontSize: 13 }}>
            催缴通知：您的{payment.month}月租金已逾期{payment.overdueDays}天，含滞纳金共需缴纳{formatCurrency(payment.amount + payment.lateFee)}，请尽快缴费。
          </Text>
        </div>
      )}
    </Card>
  )

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Title level={3} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <Wallet size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        缴费管理
      </Title>

      {overduePayments.length > 0 && (
        <Alert
          message={`您有 ${overduePayments.length} 笔逾期未缴租金，请尽快处理！`}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>本月应缴</Text>}
              value={totalUnpaid}
              prefix={<DollarSign size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
              prefixCls=""
              valueStyle={{ color: '#1B3A5C', fontWeight: 700, fontSize: 28 }}
              formatter={(val) => formatCurrency(val as number)}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>已缴金额</Text>}
              value={totalPaid}
              prefix={<CheckCircle size={16} style={{ marginRight: 4, color: '#10B981', verticalAlign: 'middle' }} />}
              prefixCls=""
              valueStyle={{ color: '#10B981', fontWeight: 700, fontSize: 28 }}
              formatter={(val) => formatCurrency(val as number)}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>逾期金额</Text>}
              value={totalOverdue}
              prefix={<Clock size={16} style={{ marginRight: 4, color: '#ff4d4f', verticalAlign: 'middle' }} />}
              prefixCls=""
              valueStyle={{ color: '#ff4d4f', fontWeight: 700, fontSize: 28 }}
              formatter={(val) => formatCurrency(val as number)}
            />
          </Card>
        </Col>
      </Row>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'unpaid', label: `待缴费 (${unpaidPayments.length})` },
          { key: 'paid', label: `已缴费 (${paidPayments.length})` },
          { key: 'overdue', label: `逾期 (${overduePayments.length})` },
        ]}
        style={{ marginBottom: 16 }}
      />

      {filteredPayments.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无相关缴费记录</div>
        </Card>
      ) : (
        filteredPayments.map(renderCard)
      )}

      <Modal
        title="确认缴费"
        open={payModalOpen}
        onCancel={() => setPayModalOpen(false)}
        onOk={handlePay}
        okText="确认缴费"
        okButtonProps={{ style: { background: '#10B981', borderColor: '#10B981' } }}
      >
        {selectedPayment && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ fontSize: 16 }}>缴费详情</Text>
            </div>
            <Row gutter={[16, 12]}>
              <Col span={12}><Text type="secondary">缴费月份</Text><br /><Text strong>{selectedPayment.month}</Text></Col>
              <Col span={12}><Text type="secondary">租金金额</Text><br /><Text strong>{formatCurrency(selectedPayment.amount)}</Text></Col>
              {selectedPayment.lateFee > 0 && (
                <>
                  <Col span={12}><Text type="secondary">滞纳金</Text><br /><Text strong style={{ color: '#ff4d4f' }}>{formatCurrency(selectedPayment.lateFee)}</Text></Col>
                  <Col span={12}><Text type="secondary">逾期天数</Text><br /><Text strong style={{ color: '#ff4d4f' }}>{selectedPayment.overdueDays}天</Text></Col>
                </>
              )}
              <Col span={24}>
                <div style={{ background: '#f0fdf4', padding: 12, borderRadius: 6, border: '1px solid #10B981' }}>
                  <Text strong style={{ color: '#1B3A5C' }}>
                    应缴合计：{formatCurrency(selectedPayment.amount + selectedPayment.lateFee)}
                  </Text>
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  )
}
