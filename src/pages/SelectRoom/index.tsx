import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Tag, Button, Modal, Tabs, Row, Col, Descriptions } from 'antd'
import { Clock, LayoutGrid, Compass, Maximize, Home, CheckCircle, AlertTriangle } from 'lucide-react'
import { useHousingStore } from '@/stores/housingStore'
import { formatCurrency, getHousingTypeLabel } from '@/utils'
import type { HousingUnit } from '@/types'

export default function SelectRoom() {
  const navigate = useNavigate()
  const { communities, housingUnits, updateUnitStatus } = useHousingStore()
  const [countdown, setCountdown] = useState(15 * 60)
  const [selectedCommunity, setSelectedCommunity] = useState<string>('all')
  const [selectedRoom, setSelectedRoom] = useState<HousingUnit | null>(null)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [expiredModalOpen, setExpiredModalOpen] = useState(false)

  const availableUnits = housingUnits.filter(
    (u) => u.status === 'vacant' || u.status === 'locked'
  )

  const filteredUnits =
    selectedCommunity === 'all'
      ? availableUnits
      : availableUnits.filter((u) => u.communityId === selectedCommunity)

  const communityTabs = [
    { key: 'all', label: '全部小区' },
    ...communities.map((c) => ({ key: c.id, label: c.name.replace('公租房小区', '') })),
  ]

  const tick = useCallback(() => {
    setCountdown((prev) => {
      if (prev <= 1) {
        setExpiredModalOpen(true)
        return 0
      }
      return prev - 1
    })
  }, [])

  useEffect(() => {
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [tick])

  useEffect(() => {
    if (expiredModalOpen) {
      const timer = setTimeout(() => navigate('/queue'), 3000)
      return () => clearTimeout(timer)
    }
  }, [expiredModalOpen, navigate])

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const isUrgent = countdown < 300

  function handleSelectRoom(room: HousingUnit) {
    setSelectedRoom(room)
  }

  function handleConfirmSelect() {
    if (!selectedRoom) return
    updateUnitStatus(selectedRoom.id, 'locked')
    setConfirmModalOpen(false)
    navigate('/contract')
  }

  return (
    <div>
      <Card
        style={{
          marginBottom: 16,
          borderRadius: 8,
          background: isUrgent
            ? 'linear-gradient(135deg, #fff1f0 0%, #fff2f0 100%)'
            : 'linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%)',
        }}
      >
        <Row justify="space-between" align="middle">
          <Col>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 14, color: '#666' }}>当前锁定倒计时</span>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: isUrgent ? '#ff4d4f' : '#1890ff',
                  borderRadius: 8,
                  padding: '6px 16px',
                }}
              >
                <Clock size={18} color="#fff" />
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    color: '#fff',
                    letterSpacing: 2,
                  }}
                >
                  {formatCountdown(countdown)}
                </span>
              </div>
            </div>
          </Col>
          <Col>
            <Tabs
              activeKey={selectedCommunity}
              onChange={setSelectedCommunity}
              items={communityTabs}
              size="small"
              style={{ marginBottom: -8 }}
            />
          </Col>
        </Row>
      </Card>

      <Row gutter={16}>
        <Col span={14}>
          <div style={{ maxHeight: 'calc(100vh - 180px)', overflowY: 'auto', paddingRight: 4 }}>
            <Row gutter={[12, 12]}>
              {filteredUnits.map((unit) => {
                const isSelected = selectedRoom?.id === unit.id
                return (
                  <Col span={12} key={unit.id}>
                    <Card
                      hoverable
                      size="small"
                      onClick={() => handleSelectRoom(unit)}
                      style={{
                        borderRadius: 8,
                        border: isSelected ? '2px solid #1890ff' : '1px solid #f0f0f0',
                        boxShadow: isSelected ? '0 2px 12px rgba(24,144,255,0.2)' : 'none',
                      }}
                      styles={{ body: { padding: 14 } }}
                    >
                      <Row justify="space-between" align="middle" style={{ marginBottom: 8 }}>
                        <Col>
                          <span style={{ fontWeight: 600, fontSize: 15, color: '#1a1a2e' }}>
                            {unit.communityName.replace('公租房小区', '')}
                          </span>
                        </Col>
                        <Col>
                          <Tag
                            color={unit.status === 'vacant' ? 'success' : 'warning'}
                            style={{ margin: 0 }}
                          >
                            {unit.status === 'vacant' ? '可选' : '已锁定'}
                          </Tag>
                        </Col>
                      </Row>
                      <Row justify="space-between" style={{ marginBottom: 6 }}>
                        <Col>
                          <span style={{ fontSize: 13, color: '#666' }}>
                            <Home size={12} style={{ marginRight: 4, verticalAlign: -1 }} />
                            {unit.building} {unit.unit} {unit.room}
                          </span>
                        </Col>
                      </Row>
                      <Row gutter={8}>
                        <Col>
                          <Tag style={{ margin: 0 }}>
                            {unit.floor}层
                          </Tag>
                        </Col>
                        <Col>
                          <Tag style={{ margin: 0 }}>
                            <Compass size={11} style={{ marginRight: 2, verticalAlign: -1 }} />
                            {unit.orientation}
                          </Tag>
                        </Col>
                        <Col>
                          <Tag style={{ margin: 0 }}>
                            <Maximize size={11} style={{ marginRight: 2, verticalAlign: -1 }} />
                            {unit.area}m²
                          </Tag>
                        </Col>
                        <Col>
                          <Tag style={{ margin: 0 }}>
                            {getHousingTypeLabel(unit.type)}
                          </Tag>
                        </Col>
                      </Row>
                      <div style={{ marginTop: 8, textAlign: 'right' }}>
                        <span style={{ fontSize: 18, fontWeight: 700, color: '#ff4d4f' }}>
                          {formatCurrency(unit.monthlyRent)}
                        </span>
                        <span style={{ fontSize: 12, color: '#999', marginLeft: 2 }}>/月</span>
                      </div>
                    </Card>
                  </Col>
                )
              })}
              {filteredUnits.length === 0 && (
                <Col span={24}>
                  <div
                    style={{
                      textAlign: 'center',
                      padding: 48,
                      color: '#bbb',
                      fontSize: 14,
                    }}
                  >
                    暂无可用房源
                  </div>
                </Col>
              )}
            </Row>
          </div>
        </Col>

        <Col span={10}>
          <Card
            style={{
              borderRadius: 8,
              position: 'sticky',
              top: 24,
              minHeight: 400,
            }}
          >
            {selectedRoom ? (
              <>
                <div
                  style={{
                    width: '100%',
                    height: 180,
                    background: 'linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                    border: '1px dashed #d9d9d9',
                  }}
                >
                  <LayoutGrid size={48} color="#bfbfbf" strokeWidth={1} />
                </div>
                <Descriptions
                  column={2}
                  size="small"
                  bordered
                  labelStyle={{ color: '#666', fontWeight: 500 }}
                >
                  <Descriptions.Item label="小区">{selectedRoom.communityName}</Descriptions.Item>
                  <Descriptions.Item label="房号">
                    {selectedRoom.building} {selectedRoom.unit} {selectedRoom.room}
                  </Descriptions.Item>
                  <Descriptions.Item label="楼层">{selectedRoom.floor}层</Descriptions.Item>
                  <Descriptions.Item label="朝向">{selectedRoom.orientation}</Descriptions.Item>
                  <Descriptions.Item label="面积">{selectedRoom.area}m²</Descriptions.Item>
                  <Descriptions.Item label="户型">{getHousingTypeLabel(selectedRoom.type)}</Descriptions.Item>
                  <Descriptions.Item label="月租" span={2}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: '#ff4d4f' }}>
                      {formatCurrency(selectedRoom.monthlyRent)}
                    </span>
                  </Descriptions.Item>
                  <Descriptions.Item label="状态" span={2}>
                    <Tag color={selectedRoom.status === 'vacant' ? 'success' : 'warning'}>
                      {selectedRoom.status === 'vacant' ? '可选' : '已锁定'}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>
                <Button
                  type="primary"
                  size="large"
                  block
                  icon={<CheckCircle size={16} />}
                  disabled={selectedRoom.status !== 'vacant'}
                  onClick={() => setConfirmModalOpen(true)}
                  style={{ marginTop: 16, height: 44, borderRadius: 8, fontSize: 16, fontWeight: 600 }}
                >
                  选定此房源
                </Button>
              </>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 300,
                  color: '#bbb',
                }}
              >
                <Home size={48} strokeWidth={1} />
                <span style={{ marginTop: 12, fontSize: 14 }}>请从左侧选择房源</span>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Modal
        open={confirmModalOpen}
        onCancel={() => setConfirmModalOpen(false)}
        onOk={handleConfirmSelect}
        okText="确认选房"
        cancelText="取消"
        title="确认选房"
        centered
      >
        {selectedRoom && (
          <div>
            <p style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>
              请确认您选择的房源信息：
            </p>
            <Descriptions column={2} size="small" bordered>
              <Descriptions.Item label="小区" span={2}>{selectedRoom.communityName}</Descriptions.Item>
              <Descriptions.Item label="房号" span={2}>
                {selectedRoom.building} {selectedRoom.unit} {selectedRoom.room}
              </Descriptions.Item>
              <Descriptions.Item label="楼层">{selectedRoom.floor}层</Descriptions.Item>
              <Descriptions.Item label="朝向">{selectedRoom.orientation}</Descriptions.Item>
              <Descriptions.Item label="面积">{selectedRoom.area}m²</Descriptions.Item>
              <Descriptions.Item label="户型">{getHousingTypeLabel(selectedRoom.type)}</Descriptions.Item>
              <Descriptions.Item label="月租" span={2}>
                <span style={{ fontWeight: 700, color: '#ff4d4f', fontSize: 16 }}>
                  {formatCurrency(selectedRoom.monthlyRent)}
                </span>
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>

      <Modal
        open={expiredModalOpen}
        footer={null}
        closable={false}
        centered
        width={380}
      >
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <AlertTriangle size={56} color="#ff4d4f" strokeWidth={1.5} />
          <h3 style={{ margin: '16px 0 8px', fontSize: 18, color: '#1a1a2e' }}>选房时间已到</h3>
          <p style={{ color: '#666', fontSize: 14 }}>房源已释放，即将返回配租队列</p>
        </div>
      </Modal>
    </div>
  )
}
