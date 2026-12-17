// 客户端埋点上报。
//
// 借鉴阅读器（readernew `common/api/index.ts` 的 `requestStatistic`）与老 xopenbeta
// 后端的 `/api/statistic` 约定，字段保持一致：
//   deviceid / username / operation / os / app / version / extra
//
// 服务端：daji 后端 `POST /api/statistic`
//（daji/packages/server/src/controller/statistic.controller.ts），匿名、无需鉴权。
//
// 事件码：
//   operation  1 = 打开应用（PV） · 2 = 错误（保留） · 3 = 创建环境 · 4 = 创建服务
//   os         1 = Windows · 2 = macOS · 3 = Linux
//   app        1 = Envis PC（给后续客户端留位）
//
// 约定：埋点永远不能让功能出错 —— 任何异常 / 网络失败都静默忽略；
// 开发环境（vite dev）不上报，避免本地调试污染线上数据。
import pkg from '../../../package.json'

const STATISTIC_URL = 'https://daji.chat/api/statistic'
const DEVICE_ID_KEY = 'envis.deviceid'

export const OP_APP_OPEN = 1
export const OP_ERROR = 2
export const OP_ENV_CREATE = 3
export const OP_SERVICE_CREATE = 4

const APP_ENVIS_PC = 1

function getOsCode(): number {
  try {
    const platform = typeof navigator !== 'undefined'
      ? `${navigator.platform} ${navigator.userAgent}`
      : ''
    if (/win/i.test(platform)) return 1
    if (/mac/i.test(platform)) return 2
    return 3
  } catch {
    return 3
  }
}

/** 本机设备标识：随机 UUID，存 localStorage；不是硬件指纹 */
function getDeviceId(): string {
  try {
    const saved = localStorage.getItem(DEVICE_ID_KEY)
    if (saved) return saved
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `envis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    localStorage.setItem(DEVICE_ID_KEY, id)
    return id
  } catch {
    return '0'
  }
}

/**
 * 发送一条埋点。`extra` 会被序列化成 JSON 字符串（服务端按字符串存）。
 * fire-and-forget：不返回 Promise，调用方不需要等待或处理错误。
 */
export function requestStatistic(operation: number, extra?: unknown): void {
  try {
    if (typeof window === 'undefined') return
    if (import.meta.env.DEV) return

    const body = {
      deviceid: getDeviceId(),
      username: '',
      operation,
      os: getOsCode(),
      app: APP_ENVIS_PC,
      version: pkg?.version ?? '0.0.0',
      extra: extra === undefined ? '' : JSON.stringify(extra),
    }

    void fetch(STATISTIC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {
      /* 埋点失败不影响功能 */
    })
  } catch {
    /* 埋点失败不影响功能 */
  }
}

/** 打开应用（PV）：每次启动上报一次 */
export function trackAppOpen(): void {
  requestStatistic(OP_APP_OPEN)
}

/** 创建环境：name 为环境名 */
export function trackEnvCreate(name: string): void {
  requestStatistic(OP_ENV_CREATE, { name })
}

/** 创建服务：type 为服务类型，version 为服务版本 */
export function trackServiceCreate(type: string, version: string): void {
  requestStatistic(OP_SERVICE_CREATE, { type, version })
}
