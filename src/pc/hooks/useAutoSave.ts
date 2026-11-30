import { useCallback, useEffect, useRef } from 'react'

/** 保存函数：返回 true 表示已成功落盘 */
type SaveFn<T> = (value: T) => Promise<boolean>

interface AutoSaveResult<T> {
    /** 安排一次延迟保存；连续调用会合并成一次（取最后一次的值） */
    schedule: (value: T) => void
    /** 立刻保存当前待保存的值（例如回车、切换开关时） */
    flush: () => void
}

/**
 * 节流 + 串行化的自动保存。
 *
 * 「改动即生效」不能简单地对每次 onChange 直接发请求：
 * - 打字会打出一串请求（这里用 debounce 合并）
 * - 这些保存会互相竞争，而后端是按「旧值删除 / 新值添加」做差分的
 *   （见 update_custom_service_paths），并发写会让 shell 配置里残留脏数据
 * 因此这里保证：同一时刻只有一个保存在进行，期间的新改动会在**上一次完成后**
 * 立即补发一次，且始终以最新状态为准。
 */
export function useAutoSave<T>(save: SaveFn<T>, delay = 600): AutoSaveResult<T> {
    // 保存函数每次渲染都会变（闭包捕获了最新的 serviceData），用 ref 取最新的一份
    const saveRef = useRef(save)
    useEffect(() => {
        saveRef.current = save
    })

    const pendingRef = useRef<{ value: T } | null>(null)
    const timerRef = useRef<number | null>(null)
    const runningRef = useRef(false)

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }

    const run = useCallback(async () => {
        if (runningRef.current || pendingRef.current === null) return

        runningRef.current = true
        try {
            // 先取走当前值：保存期间若又有改动，会重新填进 pendingRef
            const { value } = pendingRef.current
            pendingRef.current = null
            await saveRef.current(value)
        } catch (error) {
            console.error('[useAutoSave] 保存失败:', error)
        } finally {
            runningRef.current = false
            // 保存期间又产生了改动 → 立刻补发最后一次，不重新等 debounce
            if (pendingRef.current !== null) void run()
        }
    }, [])

    const schedule = useCallback(
        (value: T) => {
            pendingRef.current = { value }
            clearTimer()
            timerRef.current = window.setTimeout(() => {
                timerRef.current = null
                void run()
            }, delay)
        },
        [delay, run]
    )

    const flush = useCallback(() => {
        clearTimer()
        void run()
    }, [run])

    // 卸载时把还没落盘的改动补发出去，避免快速切换服务时丢掉最后一次编辑
    useEffect(() => {
        return () => {
            clearTimer()
            const pending = pendingRef.current
            pendingRef.current = null
            if (pending) void saveRef.current(pending.value)
        }
    }, [])

    return { schedule, flush }
}
