import { useState, useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { Select, DatePicker, Button, Table, message, Modal, Tag } from 'antd'
import { Download, TrendingUp, TrendingDown, AlertTriangle, Clock, Home, Percent, Shield } from 'lucide-react'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useHousingStore } from '@/stores/housingStore'
import { usePaymentStore } from '@/stores/paymentStore'
import { useRepairStore } from '@/stores/repairStore'
import { useViolationStore } from '@/stores/violationStore'
import { useContractStore } from '@/stores/contractStore'
import { getRepairTypeLabel, getRepairStatusLabel, getViolationTypeLabel, formatCurrency, getHousingTypeLabel } from '@/utils'
import type { HousingUnitStatus } from '@/types'

const { RangePicker } = DatePicker

const districtOptions = [
  { value: 'all', label: '全部区域' },
  { value: '江北区', label: '江北区' },
  { value: '渝中区', label: '渝中区' },
  { value: '南岸区', label: '南岸区' },
]

const housingTypeOptions = [
  { value: 'all', label: '全部户型' },
  { value: 'single', label: '单间' },
  { value: 'one_bedroom', label: '一室一厅' },
  { value: 'two_bedroom', label: '两室一厅' },
  { value: 'three_bedroom', label: '三室一厅' },
]

const rentTrendMonths = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06']
const rentTrendData = [92.3, 93.1, 94.5, 91.8, 88.7, 90.2]

const chartBaseStyle = { width: '100%', height: '100%' }

const statusLabelMap: Record<HousingUnitStatus, string> = {
  occupied: '已入住',
  vacant: '空置',
  locked: '锁定',
  maintenance: '维修中',
}

const statusColorMap: Record<HousingUnitStatus, string> = {
  occupied: 'green',
  vacant: 'blue',
  locked: 'default',
  maintenance: 'orange',
}

export default function Dashboard() {
  const [district, setDistrict] = useState<string>('all')
  const [housingType, setHousingType] = useState<string>('all')
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null)
  const [activeDrillDown, setActiveDrillDown] = useState<null | 'occupancy' | 'vacant' | 'repair' | 'violation'>(null)
  const [reportVisible, setReportVisible] = useState(false)

  const { communities, housingUnits } = useHousingStore()
  const { payments } = usePaymentStore()
  const { repairs } = useRepairStore()
  const { violations } = useViolationStore()
  const { contracts } = useContractStore()

  const filteredCommunities = useMemo(() => {
    if (district === 'all') return communities
    return communities.filter(c => c.district === district)
  }, [communities, district])

  const filteredUnits = useMemo(() => {
    let units = housingUnits
    if (district !== 'all') {
      const communityIds = communities.filter(c => c.district === district).map(c => c.id)
      units = units.filter(u => communityIds.includes(u.communityId))
    }
    if (housingType !== 'all') {
      units = units.filter(u => u.type === housingType)
    }
    return units
  }, [housingUnits, communities, district, housingType])

  const filteredUnitIds = useMemo(() => new Set(filteredUnits.map(u => u.id)), [filteredUnits])

  const filteredRepairs = useMemo(() => {
    let result = repairs.filter(r => filteredUnitIds.has(r.housingUnitId))
    if (dateRange) {
      result = result.filter(r => {
        const d = dayjs(r.createdAt)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result
  }, [repairs, filteredUnitIds, dateRange])

  const filteredViolations = useMemo(() => {
    let result = violations.filter(v => filteredUnitIds.has(v.housingUnitId))
    if (dateRange) {
      result = result.filter(v => {
        const d = dayjs(v.detectedAt)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result
  }, [violations, filteredUnitIds, dateRange])

  const filteredPayments = useMemo(() => {
    const filteredContractIds = new Set(
      contracts
        .filter(ct => filteredUnitIds.has(ct.housingUnitId))
        .map(ct => ct.id)
    )
    let result = payments.filter(p => filteredContractIds.has(p.contractId))
    if (dateRange) {
      result = result.filter(p => {
        const d = dayjs(p.dueDate)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result
  }, [payments, contracts, filteredUnitIds, dateRange])

  const stats = useMemo(() => {
    const total = filteredUnits.length
    const occupied = filteredUnits.filter(u => u.status === 'occupied').length
    const vacant = filteredUnits.filter(u => u.status === 'vacant').length
    const occupancyRate = total > 0 ? Number(((occupied / total) * 100).toFixed(1)) : 0
    const paidCount = filteredPayments.filter(p => p.status === 'paid').length
    const overdueCount = filteredPayments.filter(p => p.status === 'overdue').length
    const rentCollectionRate = (paidCount + overdueCount) > 0
      ? Number(((paidCount / (paidCount + overdueCount)) * 100).toFixed(1))
      : 0
    const completedRepairs = filteredRepairs.filter(r => r.status === 'completed' || r.status === 'rated')
    const avgRepairHours = completedRepairs.length > 0 ? 18.5 : 0
    return {
      total,
      occupied,
      vacant,
      occupancyRate,
      rentCollectionRate,
      avgRepairHours,
      violationCases: filteredViolations.length,
    }
  }, [filteredUnits, filteredPayments, filteredRepairs, filteredViolations])

  const communityFilteredStats = useMemo(() => {
    return filteredCommunities.map(c => {
      const cUnits = filteredUnits.filter(u => u.communityId === c.id)
      const total = cUnits.length
      const occupied = cUnits.filter(u => u.status === 'occupied').length
      const vacant = cUnits.filter(u => u.status === 'vacant').length
      const occupancyRate = total > 0 ? Number(((occupied / total) * 100).toFixed(1)) : 0
      const vacancyRate = total > 0 ? Number(((vacant / total) * 100).toFixed(1)) : 0
      const cContractIds = new Set(contracts.filter(ct => cUnits.some(u => u.id === ct.housingUnitId)).map(ct => ct.id))
      let cPayments = payments.filter(p => cContractIds.has(p.contractId))
      if (dateRange) {
        cPayments = cPayments.filter(p => {
          const d = dayjs(p.dueDate)
          return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
        })
      }
      const paidCount = cPayments.filter(p => p.status === 'paid').length
      const overdueCount = cPayments.filter(p => p.status === 'overdue').length
      const rentCollectionRate = (paidCount + overdueCount) > 0
        ? Number(((paidCount / (paidCount + overdueCount)) * 100).toFixed(1))
        : 0
      const cRepairs = filteredRepairs.filter(r => cUnits.some(u => u.id === r.housingUnitId))
      const cViolations = filteredViolations.filter(v => cUnits.some(u => u.id === v.housingUnitId))
      return {
        id: c.id,
        name: c.name,
        district: c.district,
        total,
        occupied,
        vacant,
        occupancyRate,
        vacancyRate,
        rentCollectionRate,
        repairCount: cRepairs.length,
        violationCount: cViolations.length,
      }
    })
  }, [filteredCommunities, filteredUnits, contracts, payments, dateRange, filteredRepairs, filteredViolations])

  const heatmapOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
      formatter: (params: any) => {
        const cs = communityFilteredStats[params.dataIndex]
        if (!cs) return ''
        return `<b>${cs.name}</b><br/>空置率: ${cs.vacancyRate}%<br/>空置数: ${cs.vacant}<br/>总房源: ${cs.total}`
      },
    },
    grid: { left: '8%', right: '8%', top: '12%', bottom: '12%' },
    xAxis: {
      type: 'category',
      data: filteredCommunities.map((_, i) => `G${i + 1}`),
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '空置率(%)',
      nameTextStyle: { color: '#94A3B8' },
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8' },
      splitLine: { lineStyle: { color: '#334155', type: 'dashed' } },
    },
    series: [{
      type: 'scatter',
      data: communityFilteredStats.map(cs => cs.vacancyRate),
      symbolSize: (val: number) => Math.max(20, val * 3),
      itemStyle: {
        color: (params: any) => {
          const val = params.value
          if (val > 12) return '#EF4444'
          if (val > 8) return '#F59E0B'
          return '#10B981'
        },
        shadowBlur: 12,
        shadowColor: 'rgba(16,185,129,0.4)',
      },
      emphasis: {
        itemStyle: { shadowBlur: 20, shadowColor: 'rgba(16,185,129,0.6)' },
      },
      animationDelay: (idx: number) => idx * 120,
    }],
    animationEasing: 'elasticOut',
    animationDuration: 1200,
  }), [communityFilteredStats])

  const rentTrendOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
    },
    grid: { left: '8%', right: '8%', top: '12%', bottom: '12%' },
    xAxis: {
      type: 'category',
      data: rentTrendMonths,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '收缴率(%)',
      nameTextStyle: { color: '#94A3B8' },
      min: 80,
      max: 100,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8' },
      splitLine: { lineStyle: { color: '#334155', type: 'dashed' } },
    },
    series: [{
      type: 'line',
      data: rentTrendData,
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { color: '#10B981', width: 3, shadowBlur: 8, shadowColor: 'rgba(16,185,129,0.5)' },
      itemStyle: { color: '#10B981', borderWidth: 2, borderColor: '#0F172A' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(16,185,129,0.35)' },
            { offset: 1, color: 'rgba(16,185,129,0.02)' },
          ],
        },
      },
      animationDuration: 1500,
      animationEasing: 'cubicInOut',
    }],
  }), [])

  const barOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
      formatter: (params: any) => {
        const p = params[0]
        return `${p.name}<br/>入住率: ${p.value}%`
      },
    },
    grid: { left: '10%', right: '5%', top: '12%', bottom: '20%' },
    xAxis: {
      type: 'category',
      data: communityFilteredStats.map(cs => cs.name.replace('公租房小区', '')),
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 10, rotate: 20 },
    },
    yAxis: {
      type: 'value',
      name: '入住率(%)',
      nameTextStyle: { color: '#94A3B8' },
      min: 0,
      max: 100,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8' },
      splitLine: { lineStyle: { color: '#334155', type: 'dashed' } },
    },
    series: [{
      type: 'bar',
      data: communityFilteredStats.map(cs => cs.occupancyRate),
      barWidth: '45%',
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#10B981' },
            { offset: 1, color: '#059669' },
          ],
        },
      },
      animationDuration: 1200,
      animationEasing: 'elasticOut',
    }],
  }), [communityFilteredStats])

  const repairTypeCount = useMemo(() => {
    const typeMap: Record<string, number> = {}
    filteredRepairs.forEach(r => {
      const label = getRepairTypeLabel(r.type)
      typeMap[label] = (typeMap[label] || 0) + 1
    })
    return Object.entries(typeMap).map(([name, value]) => ({ name, value }))
  }, [filteredRepairs])

  const pieOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
      formatter: '{b}: {c}单 ({d}%)',
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: { color: '#94A3B8', fontSize: 12 },
      itemWidth: 12,
      itemHeight: 12,
      itemGap: 14,
    },
    series: [{
      type: 'pie',
      radius: ['42%', '72%'],
      center: ['38%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#1E293B', borderWidth: 2 },
      label: { show: false },
      emphasis: {
        label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#E2E8F0' },
        itemStyle: { shadowBlur: 16, shadowColor: 'rgba(16,185,129,0.4)' },
      },
      data: repairTypeCount.map((item, idx) => ({
        ...item,
        itemStyle: {
          color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'][idx % 6],
        },
      })),
      animationType: 'scale',
      animationEasing: 'elasticOut',
      animationDuration: 1500,
    }],
  }), [repairTypeCount])

  const tableData = useMemo(() => {
    return communityFilteredStats.map(cs => ({
      key: cs.id,
      name: cs.name,
      district: cs.district,
      totalUnits: cs.total,
      occupied: cs.occupied,
      vacant: cs.vacant,
      occupancyRate: cs.occupancyRate,
      rentCollectionRate: cs.rentCollectionRate,
      repairCount: cs.repairCount,
      violationCount: cs.violationCount,
    }))
  }, [communityFilteredStats])

  const columns = [
    { title: '小区名称', dataIndex: 'name', key: 'name', fixed: 'left' as const, width: 180 },
    { title: '区域', dataIndex: 'district', key: 'district', width: 100 },
    { title: '总房源', dataIndex: 'totalUnits', key: 'totalUnits', width: 90, sorter: (a: any, b: any) => a.totalUnits - b.totalUnits },
    { title: '已入住', dataIndex: 'occupied', key: 'occupied', width: 90 },
    { title: '空置数', dataIndex: 'vacant', key: 'vacant', width: 90 },
    {
      title: '入住率',
      dataIndex: 'occupancyRate',
      key: 'occupancyRate',
      width: 110,
      sorter: (a: any, b: any) => a.occupancyRate - b.occupancyRate,
      render: (val: number) => (
        <span style={{ color: val >= 90 ? '#10B981' : val >= 85 ? '#F59E0B' : '#EF4444', fontWeight: 600 }}>
          {val}%
        </span>
      ),
    },
    {
      title: '租金收缴率',
      dataIndex: 'rentCollectionRate',
      key: 'rentCollectionRate',
      width: 120,
      render: (val: number) => (
        <span style={{ color: val >= 90 ? '#10B981' : val >= 80 ? '#F59E0B' : '#EF4444', fontWeight: 600 }}>
          {val}%
        </span>
      ),
    },
    { title: '维修工单数', dataIndex: 'repairCount', key: 'repairCount', width: 110 },
    { title: '违规案件数', dataIndex: 'violationCount', key: 'violationCount', width: 110 },
  ]

  const getOccupantName = (unitId: string) => {
    const c = contracts.find(ct => ct.housingUnitId === unitId && ct.status === 'active')
    return c?.applicantName || ''
  }

  const occupancyColor = stats.occupancyRate >= 90 ? '#10B981' : stats.occupancyRate >= 80 ? '#F59E0B' : '#EF4444'
  const repairStatusColor = stats.avgRepairHours <= 24 ? '#10B981' : stats.avgRepairHours <= 48 ? '#F59E0B' : '#EF4444'

  const handleExportCSV = () => {
    const summaryHeader = '小区名称,区域,已入住,空置数,入住率,租金收缴率,维修工单数,违规案件数\n'
    const summaryRows = tableData.map(row =>
      `${row.name},${row.district},${row.occupied},${row.vacant},${row.occupancyRate}%,${row.rentCollectionRate}%,${row.repairCount},${row.violationCount}`
    ).join('\n')

    const detailSections = filteredCommunities.map(c => {
      const cUnits = filteredUnits.filter(u => u.communityId === c.id)
      const detailHeader = `\n\n${c.name} 明细\n小区,栋/单元/房号,户型,面积,月租,状态`
      const detailRows = cUnits.map(u =>
        `${u.communityName},${u.building}-${u.unit}-${u.room},${getHousingTypeLabel(u.type)},${u.area},${u.monthlyRent},${statusLabelMap[u.status]}`
      ).join('\n')
      return detailHeader + '\n' + detailRows
    }).join('')

    const warningSection = '\n\n预警明细\n即将到期合同\n住户,房源,到期日,剩余天数,月租\n'
      + expiringContracts.map(r => `${r.applicantName},${r.unitName},${r.endDate},${r.remainingDays},${r.monthlyRent}`).join('\n')
      + '\n\n逾期缴费\n住户,房源,欠费月份,金额,滞纳金,逾期天数\n'
      + overduePaymentsData.map(r => `${r.applicantName},${r.unitName},${r.month},${r.amount},${r.lateFee},${r.overdueDays}`).join('\n')
      + '\n\n多次违规住户\n住户,房源,违规类型,累计次数,是否触发清退\n'
      + multiViolationResidents.map(r => `${r.applicantName},${r.unitName},${getViolationTypeLabel(r.type)},${r.violationCount},${r.evictionTriggered ? '是' : '否'}`).join('\n')

    const blob = new Blob(['\uFEFF' + summaryHeader + summaryRows + detailSections + warningSection], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `月度报表_${dayjs().format('YYYY-MM-DD')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    message.success('导出成功')
    setReportVisible(false)
  }

  const drillDownOccupancyColumns = [
    { title: '小区', dataIndex: 'communityName', key: 'communityName', width: 160 },
    {
      title: '栋/单元/房号',
      key: 'unitAddr',
      width: 140,
      render: (_: any, r: any) => `${r.building}-${r.unit}-${r.room}`,
    },
    { title: '户型', key: 'type', width: 100, render: (_: any, r: any) => getHousingTypeLabel(r.type) },
    { title: '面积', dataIndex: 'area', key: 'area', width: 80, render: (v: number) => `${v}㎡` },
    { title: '月租', dataIndex: 'monthlyRent', key: 'monthlyRent', width: 100, render: (v: number) => formatCurrency(v) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (s: HousingUnitStatus) => <Tag color={statusColorMap[s]}>{statusLabelMap[s]}</Tag>,
    },
    {
      title: '住户',
      key: 'occupant',
      width: 100,
      render: (_: any, r: any) => r.status === 'occupied' ? getOccupantName(r.id) : '-',
    },
  ]

  const drillDownVacantColumns = [
    { title: '小区', dataIndex: 'communityName', key: 'communityName', width: 160 },
    {
      title: '栋/单元/房号',
      key: 'unitAddr',
      width: 140,
      render: (_: any, r: any) => `${r.building}-${r.unit}-${r.room}`,
    },
    { title: '户型', key: 'type', width: 100, render: (_: any, r: any) => getHousingTypeLabel(r.type) },
    { title: '面积', dataIndex: 'area', key: 'area', width: 80, render: (v: number) => `${v}㎡` },
    { title: '月租', dataIndex: 'monthlyRent', key: 'monthlyRent', width: 100, render: (v: number) => formatCurrency(v) },
  ]

  const drillDownRepairColumns = [
    { title: '编号', dataIndex: 'id', key: 'id', width: 100 },
    { title: '报修人', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '房源', dataIndex: 'unitName', key: 'unitName', width: 160 },
    { title: '故障类型', key: 'type', width: 100, render: (_: any, r: any) => getRepairTypeLabel(r.type) },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_: any, r: any) => <Tag color={r.status === 'completed' || r.status === 'rated' ? 'green' : r.status === 'in_progress' ? 'processing' : 'orange'}>{getRepairStatusLabel(r.status)}</Tag>,
    },
    { title: '提交时间', dataIndex: 'createdAt', key: 'createdAt', width: 140 },
    { title: '维修班组', dataIndex: 'assignedTeam', key: 'assignedTeam', width: 120 },
    {
      title: '是否升级',
      dataIndex: 'escalated',
      key: 'escalated',
      width: 90,
      render: (v: boolean) => <Tag color={v ? 'red' : 'default'}>{v ? '是' : '否'}</Tag>,
    },
  ]

  const drillDownViolationColumns = [
    { title: '编号', dataIndex: 'id', key: 'id', width: 100 },
    { title: '住户', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '房源', dataIndex: 'unitName', key: 'unitName', width: 160 },
    { title: '违规类型', key: 'type', width: 120, render: (_: any, r: any) => getViolationTypeLabel(r.type) },
    { title: '检测时间', dataIndex: 'detectedAt', key: 'detectedAt', width: 140 },
    { title: '累计次数', dataIndex: 'violationCount', key: 'violationCount', width: 90 },
    {
      title: '是否触发清退',
      dataIndex: 'evictionTriggered',
      key: 'evictionTriggered',
      width: 120,
      render: (v: boolean) => <Tag color={v ? 'red' : 'default'}>{v ? '是' : '否'}</Tag>,
    },
  ]

  const vacantUnits = useMemo(() => filteredUnits.filter(u => u.status === 'vacant'), [filteredUnits])

  const expiringContracts = useMemo(() => {
    const now = dayjs()
    let result = contracts.filter(ct => {
      if (ct.status !== 'active') return false
      if (!filteredUnitIds.has(ct.housingUnitId)) return false
      const end = dayjs(ct.endDate)
      const diff = end.diff(now, 'day')
      return diff >= 0 && diff <= 90
    })
    if (dateRange) {
      result = result.filter(ct => {
        const d = dayjs(ct.endDate)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result.map(ct => {
      const remaining = dayjs(ct.endDate).diff(dayjs(), 'day')
      return { ...ct, key: ct.id, remainingDays: remaining }
    })
  }, [contracts, filteredUnitIds, dateRange])

  const overduePaymentsData = useMemo(() => {
    let result = payments.filter(p => p.status === 'overdue')
    result = result.filter(p => {
      const ct = contracts.find(c => c.id === p.contractId)
      if (!ct) return false
      return filteredUnitIds.has(ct.housingUnitId)
    })
    if (dateRange) {
      result = result.filter(p => {
        const d = dayjs(p.dueDate)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result.map(p => {
      const ct = contracts.find(c => c.id === p.contractId)
      return {
        ...p,
        key: p.id,
        applicantName: ct?.applicantName || '',
        unitName: ct?.unitName || '',
      }
    })
  }, [payments, contracts, filteredUnitIds, dateRange])

  const multiViolationResidents = useMemo(() => {
    let result = violations.filter(v => v.violationCount >= 2)
    result = result.filter(v => filteredUnitIds.has(v.housingUnitId))
    if (dateRange) {
      result = result.filter(v => {
        const d = dayjs(v.detectedAt)
        return d.isAfter(dateRange[0].startOf('day').subtract(1, 'ms')) && d.isBefore(dateRange[1].endOf('day').add(1, 'ms'))
      })
    }
    return result.map(v => ({ ...v, key: v.id }))
  }, [violations, filteredUnitIds, dateRange])

  const reportSummaryColumns = [
    { title: '小区名称', dataIndex: 'name', key: 'name', width: 180 },
    { title: '区域', dataIndex: 'district', key: 'district', width: 100 },
    { title: '已入住', dataIndex: 'occupied', key: 'occupied', width: 90 },
    { title: '空置数', dataIndex: 'vacant', key: 'vacant', width: 90 },
    {
      title: '入住率',
      dataIndex: 'occupancyRate',
      key: 'occupancyRate',
      width: 110,
      render: (val: number) => (
        <span style={{ color: val >= 90 ? '#10B981' : val >= 85 ? '#F59E0B' : '#EF4444', fontWeight: 600 }}>
          {val}%
        </span>
      ),
    },
    {
      title: '租金收缴率',
      dataIndex: 'rentCollectionRate',
      key: 'rentCollectionRate',
      width: 120,
      render: (val: number) => (
        <span style={{ color: val >= 90 ? '#10B981' : val >= 80 ? '#F59E0B' : '#EF4444', fontWeight: 600 }}>
          {val}%
        </span>
      ),
    },
    { title: '维修工单数', dataIndex: 'repairCount', key: 'repairCount', width: 110 },
    { title: '违规案件数', dataIndex: 'violationCount', key: 'violationCount', width: 110 },
  ]

  const reportDetailColumns = [
    { title: '小区', dataIndex: 'communityName', key: 'communityName', width: 140 },
    {
      title: '栋/单元/房号',
      key: 'unitAddr',
      width: 130,
      render: (_: any, r: any) => `${r.building}-${r.unit}-${r.room}`,
    },
    { title: '户型', key: 'type', width: 100, render: (_: any, r: any) => getHousingTypeLabel(r.type) },
    { title: '面积', dataIndex: 'area', key: 'area', width: 80, render: (v: number) => `${v}㎡` },
    { title: '月租', dataIndex: 'monthlyRent', key: 'monthlyRent', width: 100, render: (v: number) => formatCurrency(v) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (s: HousingUnitStatus) => <Tag color={statusColorMap[s]}>{statusLabelMap[s]}</Tag>,
    },
  ]

  const expiringContractColumns = [
    { title: '住户', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '房源', dataIndex: 'unitName', key: 'unitName', width: 140 },
    { title: '到期日', dataIndex: 'endDate', key: 'endDate', width: 110 },
    {
      title: '剩余天数',
      dataIndex: 'remainingDays',
      key: 'remainingDays',
      width: 100,
      render: (v: number) => (
        <span style={{ color: v < 30 ? '#EF4444' : v < 60 ? '#F59E0B' : '#EAB308', fontWeight: 600 }}>
          {v}天
        </span>
      ),
    },
    { title: '月租', dataIndex: 'monthlyRent', key: 'monthlyRent', width: 100, render: (v: number) => formatCurrency(v) },
  ]

  const overduePaymentColumns = [
    { title: '住户', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '房源', dataIndex: 'unitName', key: 'unitName', width: 140 },
    { title: '欠费月份', dataIndex: 'month', key: 'month', width: 100 },
    { title: '金额', dataIndex: 'amount', key: 'amount', width: 90, render: (v: number) => formatCurrency(v) },
    { title: '滞纳金', dataIndex: 'lateFee', key: 'lateFee', width: 90, render: (v: number) => formatCurrency(v) },
    { title: '逾期天数', dataIndex: 'overdueDays', key: 'overdueDays', width: 90, render: (v: number) => <span style={{ color: '#EF4444', fontWeight: 600 }}>{v}天</span> },
  ]

  const multiViolationColumns = [
    { title: '住户', dataIndex: 'applicantName', key: 'applicantName', width: 100 },
    { title: '房源', dataIndex: 'unitName', key: 'unitName', width: 140 },
    { title: '违规类型', key: 'type', width: 110, render: (_: any, r: any) => getViolationTypeLabel(r.type) },
    { title: '累计次数', dataIndex: 'violationCount', key: 'violationCount', width: 90, render: (v: number) => <span style={{ color: '#EF4444', fontWeight: 600 }}>{v}次</span> },
    {
      title: '是否触发清退',
      dataIndex: 'evictionTriggered',
      key: 'evictionTriggered',
      width: 120,
      render: (v: boolean) => <Tag color={v ? 'red' : 'default'}>{v ? '是' : '否'}</Tag>,
    },
  ]

  const kpiCardStyle = (type: string) => ({
    background: 'linear-gradient(135deg, #1E293B 0%, #263548 100%)',
    border: activeDrillDown === type ? '2px solid #10B981' : '1px solid #334155',
    cursor: 'pointer' as const,
    transition: 'border-color 0.3s',
  })

  const renderDrillDown = () => {
    if (!activeDrillDown) return null

    let title = ''
    let dataSource: any[] = []
    let cols: any[] = []

    if (activeDrillDown === 'occupancy') {
      title = '房源入住明细'
      dataSource = filteredUnits.map(u => ({ ...u, key: u.id }))
      cols = drillDownOccupancyColumns
    } else if (activeDrillDown === 'vacant') {
      title = '空置房源明细'
      dataSource = vacantUnits.map(u => ({ ...u, key: u.id }))
      cols = drillDownVacantColumns
    } else if (activeDrillDown === 'repair') {
      title = '维修工单明细'
      dataSource = filteredRepairs.map(r => ({ ...r, key: r.id }))
      cols = drillDownRepairColumns
    } else if (activeDrillDown === 'violation') {
      title = '违规案件明细'
      dataSource = filteredViolations.map(v => ({ ...v, key: v.id }))
      cols = drillDownViolationColumns
    }

    return (
      <div
        className="rounded-2xl p-5"
        style={{ background: '#1E293B', border: '1px solid #334155' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <Button
            size="small"
            onClick={() => setActiveDrillDown(null)}
            style={{ background: '#334155', borderColor: '#475569', color: '#E2E8F0', borderRadius: 6 }}
          >
            关闭明细
          </Button>
        </div>
        <Table
          dataSource={dataSource}
          columns={cols}
          pagination={{ pageSize: 10, size: 'small' }}
          scroll={{ x: 900 }}
          size="middle"
          className="dashboard-table"
        />
      </div>
    )
  }

  const renderReportModal = () => {
    return (
      <Modal
        title={<span style={{ color: '#E2E8F0' }}>月度报表预览</span>}
        open={reportVisible}
        onCancel={() => setReportVisible(false)}
        width={1000}
        footer={[
          <Button key="cancel" onClick={() => setReportVisible(false)} style={{ background: '#334155', borderColor: '#475569', color: '#E2E8F0', borderRadius: 6 }}>
            取消
          </Button>,
          <Button key="export" type="primary" icon={<Download size={16} />} onClick={handleExportCSV} style={{ background: '#10B981', borderColor: '#10B981', borderRadius: 8 }}>
            导出CSV
          </Button>,
        ]}
        styles={{
          content: { background: '#1E293B', border: '1px solid #334155', borderRadius: 16 },
          header: { background: '#1E293B', borderBottom: '1px solid #334155' },
          body: { background: '#1E293B', maxHeight: '60vh', overflowY: 'auto' },
        }}
      >
        <Table
          dataSource={tableData}
          columns={reportSummaryColumns}
          pagination={false}
          scroll={{ x: 1000 }}
          size="middle"
          className="dashboard-table"
          expandable={{
            expandedRowRender: (record: any) => {
              const cUnits = filteredUnits.filter(u => u.communityId === record.key)
              return (
                <Table
                  dataSource={cUnits.map(u => ({ ...u, key: u.id }))}
                  columns={reportDetailColumns}
                  pagination={false}
                  size="small"
                  className="dashboard-table"
                />
              )
            },
          }}
        />
      </Modal>
    )
  }

  return (
    <div className="min-h-screen bg-[#0F172A] p-6 space-y-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-white tracking-wide">数据驾驶舱</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={district}
            onChange={setDistrict}
            options={districtOptions}
            style={{ width: 140 }}
            className="dashboard-select"
          />
          <Select
            value={housingType}
            onChange={setHousingType}
            options={housingTypeOptions}
            style={{ width: 140 }}
            className="dashboard-select"
          />
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
            style={{ width: 260 }}
            className="dashboard-picker"
          />
          <Button
            type="primary"
            icon={<Download size={16} />}
            onClick={() => setReportVisible(true)}
            style={{ background: '#10B981', borderColor: '#10B981', borderRadius: 8, fontWeight: 500 }}
          >
            导出月度报表
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div
          className="rounded-2xl p-5 flex flex-col items-center justify-center relative overflow-hidden"
          style={kpiCardStyle('occupancy')}
          onClick={() => setActiveDrillDown(activeDrillDown === 'occupancy' ? null : 'occupancy')}
        >
          {activeDrillDown === 'occupancy' && (
            <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full" style={{ background: '#10B981', boxShadow: '0 0 6px rgba(16,185,129,0.6)' }} />
          )}
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full" style={{ background: 'rgba(16,185,129,0.08)' }} />
          <div className="relative w-24 h-24 mb-3">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#334155" strokeWidth="8" />
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke={occupancyColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${stats.occupancyRate * 2.64} 264`}
                style={{ transition: 'stroke-dasharray 1.5s ease-out' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold" style={{ color: occupancyColor }}>{stats.occupancyRate}%</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <Percent size={14} style={{ color: '#10B981' }} />
            入住率
          </div>
        </div>

        <div
          className="rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={kpiCardStyle('vacant')}
          onClick={() => setActiveDrillDown(activeDrillDown === 'vacant' ? null : 'vacant')}
        >
          {activeDrillDown === 'vacant' && (
            <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full" style={{ background: '#3B82F6', boxShadow: '0 0 6px rgba(59,130,246,0.6)' }} />
          )}
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full" style={{ background: 'rgba(59,130,246,0.08)' }} />
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <Home size={14} style={{ color: '#3B82F6' }} />
            可用房源
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold text-white">{stats.vacant}</div>
            <div className="flex items-center gap-1 mt-1.5">
              <TrendingDown size={14} style={{ color: '#EF4444' }} />
              <span className="text-xs" style={{ color: '#EF4444' }}>较上月 -5.2%</span>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #1E293B 0%, #263548 100%)', border: '1px solid #334155' }}
        >
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full" style={{ background: 'rgba(16,185,129,0.08)' }} />
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <TrendingUp size={14} style={{ color: '#10B981' }} />
            租金收缴率
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold" style={{ color: '#10B981' }}>{stats.rentCollectionRate}%</div>
            <div className="flex items-center gap-1 mt-1.5">
              <TrendingUp size={14} style={{ color: '#10B981' }} />
              <span className="text-xs" style={{ color: '#10B981' }}>较上月 +1.5%</span>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={kpiCardStyle('repair')}
          onClick={() => setActiveDrillDown(activeDrillDown === 'repair' ? null : 'repair')}
        >
          {activeDrillDown === 'repair' && (
            <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full" style={{ background: '#F59E0B', boxShadow: '0 0 6px rgba(245,158,11,0.6)' }} />
          )}
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full" style={{ background: 'rgba(245,158,11,0.08)' }} />
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <Clock size={14} style={{ color: '#F59E0B' }} />
            维修响应时效
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold" style={{ color: repairStatusColor }}>{stats.avgRepairHours}h</div>
            <div className="flex items-center gap-1 mt-1.5">
              <TrendingDown size={14} style={{ color: '#10B981' }} />
              <span className="text-xs" style={{ color: '#10B981' }}>较上月 -2.3h</span>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={kpiCardStyle('violation')}
          onClick={() => setActiveDrillDown(activeDrillDown === 'violation' ? null : 'violation')}
        >
          {activeDrillDown === 'violation' && (
            <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full" style={{ background: '#EF4444', boxShadow: '0 0 6px rgba(239,68,68,0.6)' }} />
          )}
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full" style={{ background: 'rgba(239,68,68,0.08)' }} />
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <Shield size={14} style={{ color: '#EF4444' }} />
            违规案件
          </div>
          <div className="mt-3 flex items-end gap-3">
            <div className="text-3xl font-bold text-white">{stats.violationCases}</div>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium mb-1"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }}
            >
              <AlertTriangle size={10} className="inline mr-1" />
              需关注
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div
          className="rounded-2xl p-5"
          style={{ background: '#1E293B', border: '1px solid #334155' }}
        >
          <h3 className="text-base font-semibold text-white mb-4">房源空置热力图</h3>
          <div style={{ height: 300 }}>
            <ReactECharts option={heatmapOption} style={chartBaseStyle} />
          </div>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: '#1E293B', border: '1px solid #334155' }}
        >
          <h3 className="text-base font-semibold text-white mb-4">租金收缴率趋势</h3>
          <div style={{ height: 300 }}>
            <ReactECharts option={rentTrendOption} style={chartBaseStyle} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div
          className="rounded-2xl p-5"
          style={{ background: '#1E293B', border: '1px solid #334155' }}
        >
          <h3 className="text-base font-semibold text-white mb-4">各小区入住率</h3>
          <div style={{ height: 300 }}>
            <ReactECharts option={barOption} style={chartBaseStyle} />
          </div>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: '#1E293B', border: '1px solid #334155' }}
        >
          <h3 className="text-base font-semibold text-white mb-4">维修工单统计</h3>
          <div style={{ height: 300 }}>
            <ReactECharts option={pieOption} style={chartBaseStyle} />
          </div>
        </div>
      </div>

      {renderDrillDown()}

      <div
        className="rounded-2xl p-5"
        style={{ background: '#1E293B', border: '1px solid #334155' }}
      >
        <h3 className="text-base font-semibold text-white mb-4">小区运营明细表</h3>
        <Table
          dataSource={tableData}
          columns={columns}
          pagination={false}
          scroll={{ x: 1100 }}
          size="middle"
          className="dashboard-table"
        />
      </div>

      <div
        className="rounded-2xl p-5"
        style={{ background: '#1E293B', border: '1px solid #334155' }}
      >
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={18} style={{ color: '#F59E0B' }} />
          <h3 className="text-base font-semibold text-white">合同到期与欠费预警</h3>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div
            className="rounded-xl p-4"
            style={{ background: '#0F172A', border: '1px solid #1E293B' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-400">即将到期合同</span>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}
              >
                {expiringContracts.length}条
              </span>
            </div>
            <Table
              dataSource={expiringContracts}
              columns={expiringContractColumns}
              pagination={{ pageSize: 5, size: 'small' }}
              scroll={{ x: 550 }}
              size="small"
              className="dashboard-table"
            />
          </div>
          <div
            className="rounded-xl p-4"
            style={{ background: '#0F172A', border: '1px solid #1E293B' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-400">逾期缴费</span>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }}
              >
                {overduePaymentsData.length}条
              </span>
            </div>
            <Table
              dataSource={overduePaymentsData}
              columns={overduePaymentColumns}
              pagination={{ pageSize: 5, size: 'small' }}
              scroll={{ x: 610 }}
              size="small"
              className="dashboard-table"
            />
          </div>
          <div
            className="rounded-xl p-4"
            style={{ background: '#0F172A', border: '1px solid #1E293B' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-400">多次违规住户</span>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{ background: 'rgba(139,92,246,0.15)', color: '#8B5CF6' }}
              >
                {multiViolationResidents.length}条
              </span>
            </div>
            <Table
              dataSource={multiViolationResidents}
              columns={multiViolationColumns}
              pagination={{ pageSize: 5, size: 'small' }}
              scroll={{ x: 560 }}
              size="small"
              className="dashboard-table"
            />
          </div>
        </div>
      </div>

      {renderReportModal()}

      <style>{`
        .dashboard-select .ant-select-selector,
        .dashboard-picker .ant-picker {
          background: #1E293B !important;
          border-color: #475569 !important;
          color: #E2E8F0 !important;
          border-radius: 8px !important;
        }
        .dashboard-select .ant-select-selection-item,
        .dashboard-picker .ant-picker-input > input {
          color: #E2E8F0 !important;
        }
        .dashboard-select .ant-select-arrow,
        .dashboard-picker .ant-picker-suffix {
          color: #94A3B8 !important;
        }
        .dashboard-table .ant-table {
          background: transparent !important;
        }
        .dashboard-table .ant-table-thead > tr > th {
          background: #0F172A !important;
          color: #94A3B8 !important;
          border-bottom: 1px solid #334155 !important;
          font-weight: 600 !important;
        }
        .dashboard-table .ant-table-tbody > tr > td {
          background: transparent !important;
          color: #E2E8F0 !important;
          border-bottom: 1px solid #1E293B !important;
        }
        .dashboard-table .ant-table-tbody > tr:hover > td {
          background: #263548 !important;
        }
        .dashboard-table .ant-table-placeholder {
          background: transparent !important;
        }
        .dashboard-table .ant-table-cell-scrollbar {
          box-shadow: none !important;
        }
        .dashboard-table .ant-empty-description {
          color: #64748B !important;
        }
        .dashboard-table .ant-table-expanded-row > td {
          background: #0F172A !important;
          padding: 12px !important;
        }
        .dashboard-table .ant-table-row-expand-icon {
          background: #1E293B !important;
          border-color: #475569 !important;
          color: #E2E8F0 !important;
        }
        .dashboard-table .ant-pagination .ant-pagination-item {
          background: #1E293B !important;
          border-color: #475569 !important;
        }
        .dashboard-table .ant-pagination .ant-pagination-item a {
          color: #94A3B8 !important;
        }
        .dashboard-table .ant-pagination .ant-pagination-item-active {
          border-color: #10B981 !important;
        }
        .dashboard-table .ant-pagination .ant-pagination-item-active a {
          color: #10B981 !important;
        }
        .dashboard-table .ant-pagination .ant-pagination-prev button,
        .dashboard-table .ant-pagination .ant-pagination-next button {
          color: #94A3B8 !important;
        }
        .ant-modal-mask {
          background-color: rgba(0, 0, 0, 0.6) !important;
        }
      `}</style>
    </div>
  )
}
