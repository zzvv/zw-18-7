<template>
  <div>
    <div class="toolbar">
      <el-button type="primary" @click="openCreate()">新增调度</el-button>
      <el-select v-model="filterStatus" placeholder="状态筛选" clearable style="width: 140px; margin-left: 12px;">
        <el-option label="待派车" value="pending" />
        <el-option label="已派车" value="assigned" />
        <el-option label="进行中" value="in_progress" />
        <el-option label="已完成" value="completed" />
        <el-option label="已取消" value="cancelled" />
      </el-select>
    </div>
    <el-table :data="filteredList" size="small" border>
      <el-table-column prop="order_no" label="调度单号" width="170" />
      <el-table-column prop="destination" label="目的地" />
      <el-table-column prop="purpose" label="用途" />
      <el-table-column prop="applicant_name" label="申请人" width="100" />
      <el-table-column prop="applicant_dept" label="申请部门" width="120" />
      <el-table-column prop="status" label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="vehicle" label="车辆" width="120">
        <template #default="{ row }">{{ row.vehicle?.plate_no || '-' }}</template>
      </el-table-column>
      <el-table-column prop="driver" label="司机" width="100">
        <template #default="{ row }">{{ row.driver?.name || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="320">
        <template #default="{ row }">
          <el-button size="small" text type="primary" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 'pending'" size="small" text type="primary" @click="openAssign(row)">派车</el-button>
          <el-button v-if="row.status === 'assigned'" size="small" text type="primary" @click="openStart(row)">出车</el-button>
          <el-button v-if="row.status === 'in_progress'" size="small" text type="success" @click="openComplete(row)">还车</el-button>
          <el-button v-if="row.status !== 'completed' && row.status !== 'cancelled'" size="small" text type="danger" @click="openCancel(row)">取消</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="detailVisible" title="调度单详情" width="800px" class="detail-dialog">
      <template v-if="detailData">
        <el-descriptions :column="2" border size="small" class="detail-section">
          <el-descriptions-item label="调度单号">{{ detailData.order_no }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusType(detailData.status)" size="small">{{ statusText(detailData.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="目的地">{{ detailData.destination }}</el-descriptions-item>
          <el-descriptions-item label="用途">{{ detailData.purpose || '-' }}</el-descriptions-item>
          <el-descriptions-item label="申请人">{{ detailData.applicant_name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="申请部门">{{ detailData.applicant_dept || '-' }}</el-descriptions-item>
          <el-descriptions-item label="计划开始">{{ formatDateTime(detailData.planned_start) }}</el-descriptions-item>
          <el-descriptions-item label="计划结束">{{ formatDateTime(detailData.planned_end) }}</el-descriptions-item>
          <el-descriptions-item label="实际开始">{{ formatDateTime(detailData.actual_start) }}</el-descriptions-item>
          <el-descriptions-item label="实际结束">{{ formatDateTime(detailData.actual_end) }}</el-descriptions-item>
          <el-descriptions-item label="车辆">{{ detailData.vehicle?.plate_no || '-' }}</el-descriptions-item>
          <el-descriptions-item label="司机">{{ detailData.driver?.name || '-' }}</el-descriptions-item>
          <el-descriptions-item v-if="detailData.status === 'cancelled'" label="取消原因" :span="2">
            {{ detailData.cancelled_reason || '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="detailData.status === 'completed'" class="cost-section">
          <h4>费用明细</h4>
          <el-row :gutter="20">
            <el-col :span="6">
              <div class="cost-item">
                <div class="cost-label">行驶里程</div>
                <div class="cost-value">{{ detailData.end_mileage - detailData.start_mileage }} km</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="cost-item">
                <div class="cost-label">油费</div>
                <div class="cost-value">¥{{ Number(detailData.fuel_cost).toFixed(2) }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="cost-item">
                <div class="cost-label">过路费</div>
                <div class="cost-value">¥{{ Number(detailData.toll_cost).toFixed(2) }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="cost-item">
                <div class="cost-label">停车费</div>
                <div class="cost-value">¥{{ Number(detailData.parking_cost).toFixed(2) }}</div>
              </div>
            </el-col>
          </el-row>
          <div class="cost-total">
            <span>总费用：</span>
            <span class="total-value">¥{{ (Number(detailData.fuel_cost) + Number(detailData.toll_cost) + Number(detailData.parking_cost)).toFixed(2) }}</span>
          </div>
        </div>

        <div class="timeline-section">
          <h4>操作时间轴</h4>
          <el-timeline>
            <el-timeline-item
              v-for="(item, index) in timelineData"
              :key="index"
              :timestamp="item.time"
              :type="item.type"
              :color="item.color"
              :hollow="item.hollow"
            >
              <div class="timeline-content">
                <div class="timeline-title">{{ item.title }}</div>
                <div class="timeline-info">
                  <span v-if="item.operator">操作人：{{ item.operator }}</span>
                  <span v-if="item.mileage" class="timeline-info-item">里程：{{ item.mileage }}</span>
                  <span v-if="item.cost" class="timeline-info-item">费用：{{ item.cost }}</span>
                  <span v-if="item.remark" class="timeline-info-item">{{ item.remark }}</span>
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>
      </template>
      <div v-else class="loading-placeholder">
        <el-skeleton :rows="8" animated />
      </div>
    </el-dialog>

    <el-dialog v-model="createVisible" title="新增调度单" width="520px">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="目的地"><el-input v-model="createForm.destination" /></el-form-item>
        <el-form-item label="用途"><el-input v-model="createForm.purpose" /></el-form-item>
        <el-form-item label="申请人"><el-input v-model="createForm.applicant_name" /></el-form-item>
        <el-form-item label="申请部门"><el-input v-model="createForm.applicant_dept" /></el-form-item>
        <el-form-item label="计划开始">
          <el-date-picker v-model="createForm.planned_start" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width: 100%" />
        </el-form-item>
        <el-form-item label="计划结束">
          <el-date-picker v-model="createForm.planned_end" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="assignVisible" title="派车" width="440px">
      <el-form :model="assignForm" label-width="80px">
        <el-form-item label="车辆">
          <el-select v-model="assignForm.vehicle_id" style="width: 100%">
            <el-option v-for="v in availableVehicles" :key="v.id" :label="v.plate_no" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="司机">
          <el-select v-model="assignForm.driver_id" style="width: 100%">
            <el-option v-for="d in drivers" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAssign">确认</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="startVisible" title="出车确认" width="400px">
      <el-form :model="startForm" label-width="100px">
        <el-form-item label="当前里程">
          <el-input v-model="startForm.start_mileage" type="number" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="startVisible = false">取消</el-button>
        <el-button type="primary" @click="submitStart">确认出车</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="completeVisible" title="还车确认" width="480px">
      <el-form :model="completeForm" label-width="100px">
        <el-form-item label="结束里程"><el-input v-model="completeForm.end_mileage" type="number" /></el-form-item>
        <el-form-item label="油费"><el-input v-model="completeForm.fuel_cost" type="number" /></el-form-item>
        <el-form-item label="过路费"><el-input v-model="completeForm.toll_cost" type="number" /></el-form-item>
        <el-form-item label="停车费"><el-input v-model="completeForm.parking_cost" type="number" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="completeVisible = false">取消</el-button>
        <el-button type="primary" @click="submitComplete">确认还车</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="cancelVisible" title="取消调度单" width="440px">
      <el-form :model="cancelForm" label-width="100px">
        <el-form-item label="取消原因">
          <el-input v-model="cancelForm.reason" type="textarea" :rows="3" placeholder="请输入取消原因（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelVisible = false">返回</el-button>
        <el-button type="danger" @click="submitCancel">确认取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { listDispatch, getDispatchDetail, createDispatch, assignDispatch, startDispatch, completeDispatch, cancelDispatch } from '../api/dispatch.js'
import { listVehicles } from '../api/vehicle.js'
import { listDrivers } from '../api/driver.js'

const list = ref([])
const availableVehicles = ref([])
const drivers = ref([])
const filterStatus = ref('')

const createVisible = ref(false)
const createForm = ref({})
const assignVisible = ref(false)
const assignForm = ref({})
const currentAssignId = ref(null)
const startVisible = ref(false)
const startForm = ref({})
const currentStartId = ref(null)
const completeVisible = ref(false)
const completeForm = ref({})
const currentCompleteId = ref(null)
const cancelVisible = ref(false)
const cancelForm = ref({})
const currentCancelId = ref(null)
const detailVisible = ref(false)
const detailData = ref(null)
const detailOrderId = ref(null)

const filteredList = computed(() => {
  if (!filterStatus.value) return list.value
  return list.value.filter(d => d.status === filterStatus.value)
})

const timelineData = computed(() => {
  if (!detailData.value) return []
  const items = []
  const d = detailData.value

  items.push({
    title: '创建调度单',
    time: formatDateTime(d.created_at),
    operator: d.creator?.real_name || d.creator?.username || '系统',
    type: 'primary',
    color: '#409eff',
    hollow: false
  })

  if (d.assigned_at && d.status !== 'pending') {
    items.push({
      title: '派车',
      time: formatDateTime(d.assigned_at),
      operator: d.assigner?.real_name || d.assigner?.username || '-',
      remark: `车辆：${d.vehicle?.plate_no || '-'}，司机：${d.driver?.name || '-'}`,
      type: 'warning',
      color: '#e6a23c',
      hollow: false
    })
  }

  if (d.actual_start) {
    items.push({
      title: '出车',
      time: formatDateTime(d.actual_start),
      operator: d.starter?.real_name || d.starter?.username || '-',
      mileage: `${d.start_mileage} km`,
      type: 'primary',
      color: '#409eff',
      hollow: false
    })
  }

  if (d.actual_end) {
    const totalCost = Number(d.fuel_cost) + Number(d.toll_cost) + Number(d.parking_cost)
    items.push({
      title: '还车',
      time: formatDateTime(d.actual_end),
      operator: d.completer?.real_name || d.completer?.username || '-',
      mileage: `${d.end_mileage} km（行驶 ${d.end_mileage - d.start_mileage} km）`,
      cost: `¥${totalCost.toFixed(2)}`,
      type: 'success',
      color: '#67c23a',
      hollow: false
    })
  }

  if (d.status === 'cancelled' && d.cancelled_at) {
    items.push({
      title: '取消调度',
      time: formatDateTime(d.cancelled_at),
      operator: d.canceller?.real_name || d.canceller?.username || '-',
      remark: d.cancelled_reason ? `原因：${d.cancelled_reason}` : '',
      type: 'danger',
      color: '#f56c6c',
      hollow: false
    })
  }

  return items
})

function statusText(s) {
  const map = { pending: '待派车', assigned: '已派车', in_progress: '进行中', completed: '已完成', cancelled: '已取消' }
  return map[s] || s
}
function statusType(s) {
  const map = { pending: 'info', assigned: 'warning', in_progress: 'primary', completed: 'success', cancelled: 'danger' }
  return map[s] || 'info'
}
function formatDateTime(dt) {
  if (!dt) return '-'
  const d = new Date(dt)
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

async function load() {
  list.value = await listDispatch()
  const vs = await listVehicles()
  availableVehicles.value = vs.filter(v => v.status === 'available')
  drivers.value = await listDrivers()
}

async function refreshDetail() {
  if (!detailVisible.value || !detailOrderId.value) return
  try {
    detailData.value = await getDispatchDetail(detailOrderId.value)
  } catch (e) {
    // silent
  }
}

async function openDetail(row) {
  detailOrderId.value = row.id
  detailData.value = null
  detailVisible.value = true
  try {
    detailData.value = await getDispatchDetail(row.id)
  } catch (e) {
    ElMessage.error('获取详情失败')
    detailVisible.value = false
  }
}

function openCreate() {
  createForm.value = {}
  createVisible.value = true
}
async function submitCreate() {
  await createDispatch(createForm.value)
  createVisible.value = false
  ElMessage.success('创建成功')
  await load()
  await refreshDetail()
}

function openAssign(row) {
  currentAssignId.value = row.id
  assignForm.value = {}
  assignVisible.value = true
}
async function submitAssign() {
  await assignDispatch(currentAssignId.value, assignForm.value)
  assignVisible.value = false
  ElMessage.success('派车成功')
  await load()
  await refreshDetail()
}

function openStart(row) {
  currentStartId.value = row.id
  startForm.value = { start_mileage: row.vehicle?.current_mileage || 0 }
  startVisible.value = true
}
async function submitStart() {
  await startDispatch(currentStartId.value, startForm.value)
  startVisible.value = false
  ElMessage.success('出车成功')
  await load()
  await refreshDetail()
}

function openComplete(row) {
  currentCompleteId.value = row.id
  completeForm.value = { end_mileage: '', fuel_cost: 0, toll_cost: 0, parking_cost: 0 }
  completeVisible.value = true
}
async function submitComplete() {
  await completeDispatch(currentCompleteId.value, completeForm.value)
  completeVisible.value = false
  ElMessage.success('还车成功')
  await load()
  await refreshDetail()
}

function openCancel(row) {
  currentCancelId.value = row.id
  cancelForm.value = { reason: '' }
  cancelVisible.value = true
}
async function submitCancel() {
  await cancelDispatch(currentCancelId.value, cancelForm.value)
  cancelVisible.value = false
  ElMessage.success('取消成功')
  await load()
  await refreshDetail()
}

onMounted(load)
</script>

<style scoped>
.toolbar { margin-bottom: 12px; }
.detail-section { margin-bottom: 20px; }
.cost-section { margin-bottom: 20px; padding: 16px; background: #f5f7fa; border-radius: 4px; }
.cost-section h4 { margin: 0 0 12px 0; font-size: 14px; color: #303133; }
.cost-item { text-align: center; padding: 12px; background: #fff; border-radius: 4px; }
.cost-label { font-size: 12px; color: #909399; margin-bottom: 4px; }
.cost-value { font-size: 18px; font-weight: 600; color: #303133; }
.cost-total { margin-top: 12px; text-align: right; font-size: 14px; color: #606266; }
.total-value { font-size: 20px; font-weight: 600; color: #f56c6c; }
.timeline-section { padding-top: 12px; border-top: 1px solid #ebeef5; }
.timeline-section h4 { margin: 0 0 16px 0; font-size: 14px; color: #303133; }
.timeline-content { padding: 4px 0; }
.timeline-title { font-size: 14px; font-weight: 500; color: #303133; margin-bottom: 4px; }
.timeline-info { font-size: 12px; color: #909399; }
.timeline-info-item { margin-left: 12px; }
.loading-placeholder { padding: 20px; }
.detail-dialog :deep(.el-dialog__body) { padding-top: 10px; }
</style>
