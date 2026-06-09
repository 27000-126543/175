import { useState, useMemo } from 'react'
import {
  Steps,
  Form,
  Input,
  Select,
  Button,
  Space,
  Card,
  Upload,
  message,
  Modal,
  Typography,
  Table,
  Tag,
  Row,
  Col,
  Statistic,
  Alert,
} from 'antd'
import {
  UserOutlined,
  TeamOutlined,
  DollarOutlined,
  BulbOutlined,
  PlusOutlined,
  DeleteOutlined,
  InboxOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { useApplicationStore } from '@/stores/applicationStore'
import { useHousingStore } from '@/stores/housingStore'
import { getHousingTypeLabel } from '@/utils'
import type { Application, HousingType, FamilyMember } from '@/types'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { Dragger } = Upload

const relationshipOptions = [
  { label: '配偶', value: '配偶' },
  { label: '子女', value: '子女' },
  { label: '父母', value: '父母' },
  { label: '兄妹', value: '兄妹' },
  { label: '祖父母', value: '祖父母' },
  { label: '外祖父母', value: '外祖父母' },
  { label: '其他', value: '其他' },
]

const employmentOptions = [
  { label: '在职', value: '在职' },
  { label: '退休', value: '退休' },
  { label: '在读', value: '在读' },
  { label: '学龄前', value: '学龄前' },
  { label: '待业', value: '待业' },
  { label: '其他', value: '其他' },
]

function getRecommendation(familySize: number, income: number): { types: HousingType[]; waitDays: number } {
  let types: HousingType[] = []
  let waitDays = 30

  if (familySize <= 1) {
    types = ['single', 'one_bedroom']
  } else if (familySize === 2) {
    types = ['one_bedroom', 'two_bedroom']
  } else if (familySize <= 4) {
    types = ['two_bedroom', 'three_bedroom']
  } else {
    types = ['three_bedroom']
  }

  if (income < 3000) {
    waitDays = 20
  } else if (income < 5000) {
    waitDays = 45
  } else if (income < 8000) {
    waitDays = 60
  } else {
    waitDays = 90
  }

  waitDays = Math.round(waitDays * (1 + familySize * 0.15))

  return { types, waitDays }
}

export default function Apply() {
  const [current, setCurrent] = useState(0)
  const [form1] = Form.useForm()
  const [form2] = Form.useForm()
  const [fileList, setFileList] = useState<any[]>([])
  const { addApplication } = useApplicationStore()
  const { communities, housingUnits } = useHousingStore()

  const stepValues = [
    form1.getFieldsValue(),
    form2.getFieldsValue(),
  ]

  const familyMembers: FamilyMember[] = Form.useWatch('members', form2) || []
  const monthlyIncome = Form.useWatch('monthlyIncome', form1) || 0
  const applicantName = Form.useWatch('applicantName', form1) || ''
  const idCard = Form.useWatch('idCard', form1) || ''
  const phone = Form.useWatch('phone', form1) || ''
  const employer = Form.useWatch('employer', form1) || ''

  const familySize = 1 + (familyMembers?.length || 0)
  const recommendation = useMemo(
    () => getRecommendation(familySize, monthlyIncome),
    [familySize, monthlyIncome]
  )

  const vacancyData = useMemo(() => {
    const districtMap = new Map<string, { name: string; vacant: number; total: number }>()
    communities.forEach((c) => {
      const existing = districtMap.get(c.district)
      if (existing) {
        existing.vacant += c.vacantUnits
        existing.total += c.totalUnits
      } else {
        districtMap.set(c.district, { name: c.district, vacant: c.vacantUnits, total: c.totalUnits })
      }
    })
    return Array.from(districtMap.values())
  }, [communities])

  const scatterOption = useMemo(() => ({
    tooltip: {
      trigger: 'item' as const,
      formatter: (params: any) => {
        const d = vacancyData[params.dataIndex]
        return `${d.name}<br/>空置房源: ${d.vacant}套<br/>总房源: ${d.total}套`
      },
    },
    grid: { left: 60, right: 30, top: 30, bottom: 40 },
    xAxis: {
      type: 'category' as const,
      data: vacancyData.map((d) => d.name),
      axisLabel: { fontSize: 12 },
    },
    yAxis: {
      type: 'value' as const,
      name: '空置套数',
      nameTextStyle: { fontSize: 12 },
    },
    series: [
      {
        type: 'scatter' as const,
        data: vacancyData.map((d) => d.vacant),
        symbolSize: (val: number) => Math.max(val / 2, 15),
        itemStyle: {
          color: (params: any) => {
            const d = vacancyData[params.dataIndex]
            const rate = d.vacant / d.total
            if (rate > 0.1) return '#52c41a'
            if (rate > 0.05) return '#faad14'
            return '#ff4d4f'
          },
          shadowBlur: 10,
          shadowColor: 'rgba(0,0,0,0.15)',
          shadowOffsetY: 4,
        },
      },
    ],
  }), [vacancyData])

  const recommendAreas = useMemo(() => {
    const sorted = [...vacancyData].sort((a, b) => b.vacant - a.vacant)
    return sorted.slice(0, 3).map((d) => d.name)
  }, [vacancyData])

  const steps = [
    { title: '个人信息', icon: <UserOutlined /> },
    { title: '家庭情况', icon: <TeamOutlined /> },
    { title: '收入证明', icon: <DollarOutlined /> },
    { title: '智能推荐', icon: <BulbOutlined /> },
  ]

  const handleNext = async () => {
    if (current === 0) {
      try {
        await form1.validateFields()
      } catch {
        return
      }
    }
    if (current === 1) {
      try {
        await form2.validateFields()
      } catch {
        return
      }
    }
    setCurrent(current + 1)
  }

  const handlePrev = () => {
    setCurrent(current - 1)
  }

  const handleSubmit = () => {
    const form1Values = form1.getFieldsValue()
    const form2Values = form2.getFieldsValue()
    const members = (form2Values.members || []).map((m: any) => ({
      name: m.name,
      relationship: m.relationship,
      age: Number(m.age),
      employmentStatus: m.employmentStatus,
    }))

    const newApp: Application = {
      id: `a${Date.now()}`,
      applicantName: form1Values.applicantName,
      idCard: form1Values.idCard,
      phone: form1Values.phone,
      employer: form1Values.employer,
      monthlyIncome: Number(form1Values.monthlyIncome),
      familyMembers: members,
      recommendTypes: recommendation.types,
      recommendAreas,
      estimatedWaitDays: recommendation.waitDays,
      status: 'submitted',
      currentLevel: 'street',
      reviewDeadline: dayjs().add(5, 'day').format('YYYY-MM-DDTHH:mm:ss'),
      reviewComments: '',
      createdAt: dayjs().format('YYYY-MM-DDTHH:mm:ss'),
    }

    addApplication(newApp)

    Modal.success({
      title: '申请提交成功',
      content: (
        <div>
          <p>您的公租房申请已成功提交！</p>
          <p>申请编号：<strong>{newApp.id}</strong></p>
          <p>推荐户型：{recommendation.types.map(getHousingTypeLabel).join('、')}</p>
          <p>预计排队约 <strong>{recommendation.waitDays}</strong> 天</p>
          <p>请保持联系电话畅通，工作人员将及时与您联系。</p>
        </div>
      ),
    })

    form1.resetFields()
    form2.resetFields()
    setFileList([])
    setCurrent(0)
  }

  const renderStep1 = () => (
    <Form form={form1} layout="vertical" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Form.Item label="姓名" name="applicantName" rules={[{ required: true, message: '请输入姓名' }]}>
        <Input placeholder="请输入申请人姓名" />
      </Form.Item>
      <Form.Item
        label="身份证号"
        name="idCard"
        rules={[
          { required: true, message: '请输入身份证号' },
          { pattern: /^\d{17}[\dXx]$/, message: '请输入正确的身份证号' },
        ]}
      >
        <Input placeholder="请输入18位身份证号" maxLength={18} />
      </Form.Item>
      <Form.Item
        label="联系电话"
        name="phone"
        rules={[
          { required: true, message: '请输入联系电话' },
          { pattern: /^1\d{10}$/, message: '请输入正确的手机号' },
        ]}
      >
        <Input placeholder="请输入手机号" maxLength={11} />
      </Form.Item>
      <Form.Item label="工作单位" name="employer" rules={[{ required: true, message: '请输入工作单位' }]}>
        <Input placeholder="请输入工作单位名称" />
      </Form.Item>
      <Form.Item
        label="月收入（元）"
        name="monthlyIncome"
        rules={[{ required: true, message: '请输入月收入' }]}
      >
        <Input type="number" placeholder="请输入月收入金额" min={0} />
      </Form.Item>
    </Form>
  )

  const renderStep2 = () => (
    <Form form={form2} layout="vertical" style={{ maxWidth: 700, margin: '0 auto' }}>
      <Form.List name="members">
        {(fields, { add, remove }) => (
          <>
            {fields.map(({ key, name, ...restField }) => (
              <Card
                key={key}
                size="small"
                style={{ marginBottom: 16 }}
                extra={
                  fields.length > 0 ? (
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                    >
                      删除
                    </Button>
                  ) : null
                }
              >
                <Row gutter={16}>
                  <Col span={6}>
                    <Form.Item
                      {...restField}
                      label="姓名"
                      name={[name, 'name']}
                      rules={[{ required: true, message: '请输入' }]}
                    >
                      <Input placeholder="姓名" />
                    </Form.Item>
                  </Col>
                  <Col span={6}>
                    <Form.Item
                      {...restField}
                      label="与申请人关系"
                      name={[name, 'relationship']}
                      rules={[{ required: true, message: '请选择' }]}
                    >
                      <Select placeholder="请选择" options={relationshipOptions} />
                    </Form.Item>
                  </Col>
                  <Col span={6}>
                    <Form.Item
                      {...restField}
                      label="年龄"
                      name={[name, 'age']}
                      rules={[{ required: true, message: '请输入' }]}
                    >
                      <Input type="number" placeholder="年龄" min={0} max={150} />
                    </Form.Item>
                  </Col>
                  <Col span={6}>
                    <Form.Item
                      {...restField}
                      label="工作状态"
                      name={[name, 'employmentStatus']}
                      rules={[{ required: true, message: '请选择' }]}
                    >
                      <Select placeholder="请选择" options={employmentOptions} />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>
            ))}
            <Button
              type="dashed"
              onClick={() => add()}
              block
              icon={<PlusOutlined />}
              style={{ marginTop: 8 }}
            >
              添加家庭成员
            </Button>
          </>
        )}
      </Form.List>
    </Form>
  )

  const renderStep3 = () => (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Dragger
        fileList={fileList}
        onChange={({ fileList: newFileList }) => setFileList(newFileList)}
        beforeUpload={() => false}
        multiple
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint">
          请上传收入证明相关材料，如工资流水、纳税证明、单位收入证明等。支持常见图片、PDF格式，单个文件不超过10MB。
        </p>
      </Dragger>
      <Alert
        style={{ marginTop: 16 }}
        message="温馨提示"
        description="收入证明材料将用于审核您的申请资格，请确保上传材料真实有效。虚假材料将导致申请被驳回，并可能影响后续申请。"
        type="info"
        showIcon
      />
    </div>
  )

  const renderStep4 = () => (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Card title="推荐户型" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Statistic title="家庭人数" value={familySize} suffix="人" />
          </Col>
          <Col span={8}>
            <Statistic title="月收入" value={monthlyIncome} prefix="¥" />
          </Col>
          <Col span={8}>
            <Statistic
              title="预计排队时间"
              value={recommendation.waitDays}
              suffix="天"
              valueStyle={{ color: '#1890ff' }}
            />
          </Col>
        </Row>
        <div style={{ marginTop: 16 }}>
          <Text>根据您的家庭情况，推荐以下户型：</Text>
          <div style={{ marginTop: 8 }}>
            {recommendation.types.map((type) => (
              <Tag key={type} color="blue" style={{ fontSize: 14, padding: '4px 12px', marginRight: 8 }}>
                {getHousingTypeLabel(type)}
              </Tag>
            ))}
          </div>
        </div>
      </Card>

      <Card title="空置房源热力图" style={{ marginBottom: 16 }}>
        <ReactECharts option={scatterOption} style={{ height: 300 }} />
      </Card>

      <Card title="推荐区域">
        <div>
          {recommendAreas.map((area, idx) => (
            <Tag key={area} color={idx === 0 ? 'green' : idx === 1 ? 'blue' : 'default'} style={{ fontSize: 14, padding: '4px 12px', marginRight: 8 }}>
              {area}（空置最多{idx === 0 ? '，优先推荐' : ''}）
            </Tag>
          ))}
        </div>
      </Card>
    </div>
  )

  const stepContent = [renderStep1, renderStep2, renderStep3, renderStep4]

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <Card>
        <Title level={4} style={{ marginBottom: 24, textAlign: 'center' }}>
          公租房申请
        </Title>
        <Steps current={current} items={steps} style={{ marginBottom: 32 }} />
        <div style={{ minHeight: 300, padding: '16px 0' }}>
          {stepContent[current]()}
        </div>
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <Space>
            {current > 0 && (
              <Button onClick={handlePrev} size="large">
                上一步
              </Button>
            )}
            {current < steps.length - 1 && (
              <Button type="primary" onClick={handleNext} size="large">
                下一步
              </Button>
            )}
            {current === steps.length - 1 && (
              <Button type="primary" onClick={handleSubmit} size="large">
                提交申请
              </Button>
            )}
          </Space>
        </div>
      </Card>
    </div>
  )
}
