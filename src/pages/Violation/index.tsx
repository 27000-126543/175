import { useState } from 'react'
import { Card, Table, Tag, Button, Row, Col, Typography, Statistic, Progress, Modal, Alert, message } from 'antd'
import { ShieldAlert, AlertTriangle, UserX, Eye } from 'lucide-react'
import { useViolationStore } from '@/stores/violationStore'
import { formatDate, getViolationTypeLabel } from '@/utils'
import type { Violation } from '@/types'

const { Title, Text } = Typography

export default function ViolationPage() {
  const { violations } = useViolationStore()
  const [evictionModalOpen, setEvictionModalOpen] = useState(false)
  const [selectedViolation, setSelectedViolation] = useState<Violation | null>(null)

  const totalCount = violations.length
  const pendingCount = violations.filter((v) => !v.evictionTriggered).length
  const evictionTriggeredCount = violations.filter((v) => v.evictionTriggered).length

  const handleEvictionApprove = () => {
    if (!selectedViolation) return
    message.success(`已对 ${selectedViolation.applicantName} 启动清退程序`)
    setEvictionModalOpen(false)
    setSelectedViolation(null)
  }

  const renderViolationProgress = (count: number) => {
    const segments = 3
    const filled = Math.min(count, segments)
    const color = count >= 3 ? '#ff4d4f' : count >= 2 ? '#faad14' : '#10B981'

    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 24,
              height: 12,
              borderRadius: 2,
              background: i < filled ? color : '#f0f0f0',
              transition: 'background 0.3s',
            }}
          />
        ))}
        <Text style={{ marginLeft: 8, color, fontWeight: 600, fontSize: 13 }}>
          {count}/3
        </Text>
      </div>
    )
  }

  const columns = [
    {
      title: '住户',
      dataIndex: 'applicantName',
      key: 'applicantName',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '房源',
      dataIndex: 'unitName',
      key: 'unitName',
    },
    {
      title: '违规类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color="#1B3A5C">{getViolationTypeLabel(type as Violation['type'])}</Tag>,
    },
    {
      title: '检测时间',
      dataIndex: 'detectedAt',
      key: 'detectedAt',
      render: (text: string) => formatDate(text),
    },
    {
      title: '累计次数',
      dataIndex: 'violationCount',
      key: 'violationCount',
      render: (count: number) => renderViolationProgress(count),
    },
    {
      title: '是否触发清退',
      dataIndex: 'evictionTriggered',
      key: 'evictionTriggered',
      render: (triggered: boolean) =>
        triggered ? (
          <Tag color="red" style={{ fontWeight: 600 }}>已触发清退</Tag>
        ) : (
          <Tag color="default">未触发</Tag>
        ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Violation) =>
        record.evictionTriggered ? (
          <Button
            type="primary"
            danger
            size="small"
            onClick={() => {
              setSelectedViolation(record)
              setEvictionModalOpen(true)
            }}
          >
            清退审批
          </Button>
        ) : (
          <Button type="link" size="small" icon={<Eye size={14} />}>
            查看详情
          </Button>
        ),
    },
  ]

  return (
    <div style={{ padding: 24, background: '#f5f6fa', minHeight: '100vh' }}>
      <Title level={3} style={{ color: '#1B3A5C', marginBottom: 24 }}>
        <ShieldAlert size={24} style={{ marginRight: 8, verticalAlign: 'middle' }} />
        违规管理
      </Title>

      <Alert
        message="系统自动检测提示"
        description="本系统通过门禁数据、人脸识别和举报系统自动检测违规行为，包括违规转租、长期空置等，累计3次违规将自动触发清退程序。"
        type="warning"
        showIcon
        icon={<AlertTriangle size={18} />}
        style={{ marginBottom: 24 }}
      />

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>总违规次数</Text>}
              value={totalCount}
              suffix="次"
              prefix={<ShieldAlert size={16} style={{ marginRight: 4, verticalAlign: 'middle', color: '#1B3A5C' }} />}
              prefixCls=""
              valueStyle={{ color: '#1B3A5C', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>待处理</Text>}
              value={pendingCount}
              suffix="件"
              prefix={<AlertTriangle size={16} style={{ marginRight: 4, verticalAlign: 'middle', color: '#faad14' }} />}
              prefixCls=""
              valueStyle={{ color: '#faad14', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card bodyStyle={{ padding: 20 }}>
            <Statistic
              title={<Text style={{ color: '#666' }}>已触发清退</Text>}
              value={evictionTriggeredCount}
              suffix="件"
              prefix={<UserX size={16} style={{ marginRight: 4, verticalAlign: 'middle', color: '#ff4d4f' }} />}
              prefixCls=""
              valueStyle={{ color: '#ff4d4f', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Table
          dataSource={violations}
          columns={columns}
          rowKey="id"
          pagination={false}
          bordered
          size="middle"
        />
      </Card>

      <Modal
        title="清退审批"
        open={evictionModalOpen}
        onCancel={() => setEvictionModalOpen(false)}
        onOk={handleEvictionApprove}
        okText="确认清退"
        okButtonProps={{ danger: true }}
        cancelText="取消"
      >
        {selectedViolation && (
          <div>
            <Alert
              message="清退警告"
              description="确认后将启动清退程序，请确保已核实所有违规证据。"
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <div style={{ lineHeight: 2.5 }}>
              <Text strong>住户：</Text>{selectedViolation.applicantName}<br />
              <Text strong>房源：</Text>{selectedViolation.unitName}<br />
              <Text strong>违规类型：</Text>{getViolationTypeLabel(selectedViolation.type)}<br />
              <Text strong>违规描述：</Text>{selectedViolation.description}<br />
              <Text strong>累计违规：</Text>
              <span style={{ color: '#ff4d4f', fontWeight: 700 }}>{selectedViolation.violationCount}次</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
