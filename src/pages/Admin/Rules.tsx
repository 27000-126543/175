import { useState } from 'react'
import { Card, Form, InputNumber, Slider, Table, Switch, Button, Input, Space, message, Alert } from 'antd'
import type { ColumnsType } from 'antd/es/table'

interface RentStandard {
  key: string
  type: string
  baseRent: number
  adjustFactor: number
}

const initialRentStandards: RentStandard[] = [
  { key: '1', type: '单间', baseRent: 12, adjustFactor: 1.0 },
  { key: '2', type: '一居室', baseRent: 14, adjustFactor: 1.0 },
  { key: '3', type: '两居室', baseRent: 13, adjustFactor: 0.95 },
  { key: '4', type: '三居室', baseRent: 12, adjustFactor: 0.9 },
]

export default function Rules() {
  const [familyWeight, setFamilyWeight] = useState(30)
  const [priorityWeight, setPriorityWeight] = useState(40)
  const [waitTimeWeight, setWaitTimeWeight] = useState(30)
  const [lockMinutes, setLockMinutes] = useState(15)
  const [timeoutMinutes, setTimeoutMinutes] = useState(60)
  const [rentStandards, setRentStandards] = useState(initialRentStandards)
  const [lateFeeRate, setLateFeeRate] = useState(0.5)
  const [overdueDays, setOverdueDays] = useState(15)
  const [suspendDays, setSuspendDays] = useState(90)
  const [streetHours, setStreetHours] = useState(72)
  const [districtHours, setDistrictHours] = useState(72)
  const [cityHours, setCityHours] = useState(72)
  const [autoEscalate, setAutoEscalate] = useState(true)

  const handleFamilyWeightChange = (v: number) => {
    const remain = 100 - v
    const otherSum = priorityWeight + waitTimeWeight
    if (otherSum === 0) {
      setFamilyWeight(v)
      setPriorityWeight(Math.round(remain / 2))
      setWaitTimeWeight(remain - Math.round(remain / 2))
    } else {
      const newPriority = Math.round(remain * (priorityWeight / otherSum))
      const newWait = remain - newPriority
      setFamilyWeight(v)
      setPriorityWeight(newPriority)
      setWaitTimeWeight(newWait)
    }
  }

  const handlePriorityWeightChange = (v: number) => {
    const newWait = 100 - familyWeight - v
    if (newWait >= 0) {
      setPriorityWeight(v)
      setWaitTimeWeight(newWait)
    } else {
      setPriorityWeight(100 - familyWeight)
      setWaitTimeWeight(0)
    }
  }

  const handleWaitTimeWeightChange = (v: number) => {
    const newPriority = 100 - familyWeight - v
    if (newPriority >= 0) {
      setWaitTimeWeight(v)
      setPriorityWeight(newPriority)
    } else {
      setWaitTimeWeight(100 - familyWeight)
      setPriorityWeight(0)
    }
  }

  const rentColumns: ColumnsType<RentStandard> = [
    {
      title: '户型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
    },
    {
      title: '基准租金(元/㎡)',
      dataIndex: 'baseRent',
      key: 'baseRent',
      width: 160,
      render: (val: number, _, idx) => (
        <InputNumber
          min={0}
          max={100}
          step={0.5}
          value={val}
          onChange={(v) => {
            if (v !== null) {
              const updated = [...rentStandards]
              updated[idx] = { ...updated[idx], baseRent: v }
              setRentStandards(updated)
            }
          }}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '调整系数',
      dataIndex: 'adjustFactor',
      key: 'adjustFactor',
      width: 160,
      render: (val: number, _, idx) => (
        <InputNumber
          min={0.5}
          max={2}
          step={0.05}
          value={val}
          onChange={(v) => {
            if (v !== null) {
              const updated = [...rentStandards]
              updated[idx] = { ...updated[idx], adjustFactor: v }
              setRentStandards(updated)
            }
          }}
          style={{ width: '100%' }}
        />
      ),
    },
  ]

  const handleSave = () => {
    const totalWeight = familyWeight + priorityWeight + waitTimeWeight
    if (totalWeight !== 100) {
      message.error(`权重总和必须为100%，当前为${totalWeight}%`)
      return
    }
    message.success('配置已保存')
  }

  const totalWeight = familyWeight + priorityWeight + waitTimeWeight

  return (
    <div style={{ padding: 24 }}>
      <Card title="配租规则" style={{ marginBottom: 24 }}>
        <Form layout="vertical">
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <div>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>优先等级权重设置</div>
              {totalWeight !== 100 && (
                <Alert
                  type="warning"
                  showIcon
                  message={`当前权重总和为 ${totalWeight}%，需保持 100%`}
                  style={{ marginBottom: 12 }}
                />
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 600 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>家庭人数权重</span>
                    <span>{familyWeight}%</span>
                  </div>
                  <Slider
                    min={0}
                    max={100}
                    value={familyWeight}
                    onChange={handleFamilyWeightChange}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>优先等级权重</span>
                    <span>{priorityWeight}%</span>
                  </div>
                  <Slider
                    min={0}
                    max={100}
                    value={priorityWeight}
                    onChange={handlePriorityWeightChange}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>等待时间权重</span>
                    <span>{waitTimeWeight}%</span>
                  </div>
                  <Slider
                    min={0}
                    max={100}
                    value={waitTimeWeight}
                    onChange={handleWaitTimeWeightChange}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 24 }}>
              <Form.Item label="选房锁定时间(分钟)" style={{ marginBottom: 0 }}>
                <InputNumber min={5} max={120} value={lockMinutes} onChange={(v) => v && setLockMinutes(v)} style={{ width: 160 }} />
              </Form.Item>
              <Form.Item label="排队超时释放时间(分钟)" style={{ marginBottom: 0 }}>
                <InputNumber min={10} max={240} value={timeoutMinutes} onChange={(v) => v && setTimeoutMinutes(v)} style={{ width: 160 }} />
              </Form.Item>
            </div>
          </Space>
        </Form>
      </Card>

      <Card title="租金标准" style={{ marginBottom: 24 }}>
        <Table
          columns={rentColumns}
          dataSource={rentStandards}
          pagination={false}
          size="middle"
          style={{ marginBottom: 24, maxWidth: 500 }}
        />
        <Space size="large">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>滞纳金比例：</span>
            <InputNumber
              min={0}
              max={5}
              step={0.1}
              value={lateFeeRate}
              onChange={(v) => v !== null && setLateFeeRate(v)}
              style={{ width: 100 }}
            />
            <span>‰/天</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>逾期催缴天数阈值：</span>
            <InputNumber
              min={1}
              max={90}
              value={overdueDays}
              onChange={(v) => v && setOverdueDays(v)}
              style={{ width: 100 }}
            />
            <span>天</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>欠费暂停门禁天数阈值：</span>
            <InputNumber
              min={1}
              max={180}
              value={suspendDays}
              onChange={(v) => v && setSuspendDays(v)}
              style={{ width: 100 }}
            />
            <span>天</span>
          </div>
        </Space>
      </Card>

      <Card title="审核配置" style={{ marginBottom: 24 }}>
        <Form layout="vertical">
          <div style={{ display: 'flex', gap: 24 }}>
            <Form.Item label="街道初审时限" style={{ marginBottom: 0 }}>
              <InputNumber
                min={1}
                max={168}
                value={streetHours}
                onChange={(v) => v && setStreetHours(v)}
                style={{ width: 160 }}
                addonAfter="小时"
              />
            </Form.Item>
            <Form.Item label="区级复审时限" style={{ marginBottom: 0 }}>
              <InputNumber
                min={1}
                max={168}
                value={districtHours}
                onChange={(v) => v && setDistrictHours(v)}
                style={{ width: 160 }}
                addonAfter="小时"
              />
            </Form.Item>
            <Form.Item label="市级终审时限" style={{ marginBottom: 0 }}>
              <InputNumber
                min={1}
                max={168}
                value={cityHours}
                onChange={(v) => v && setCityHours(v)}
                style={{ width: 160 }}
                addonAfter="小时"
              />
            </Form.Item>
          </div>
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>超时自动越级：</span>
            <Switch checked={autoEscalate} onChange={setAutoEscalate} />
          </div>
        </Form>
      </Card>

      <div style={{ textAlign: 'center' }}>
        <Button type="primary" size="large" onClick={handleSave} style={{ width: 200 }}>
          保存配置
        </Button>
      </div>
    </div>
  )
}
