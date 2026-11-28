import { useCallback, useEffect, useRef, useState } from 'react'

/** 保存函数：返回 true 表示已成功落盘（用于显示「已保存」） */
type SaveFn<T> = (value: T) => Promise<boolean>

interface AutoSaveResult<T> {
    /** 安排一次延迟保存；连续调用会合并成一次（取最后一次的值） */
    schedule: (value: T) => void
    /** 立刻保存当前待保存的值（例如失焦、回车、切换开关时） */
    flush: () => void
    /** 正在写盘 */
    isSaving: boolean
    /** 刚刚保存成功（短暂显示「已保存」） */
    justSaved: boolean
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
    const [isSaving, setIsSaving] = useState(false)
    const [justSaved, setJustSaved] = useState(false)

    // 保存函数每次渲染都会变（闭包捕获了最新的 serviceData），用 ref 取最新的一份
    const saveRef = useRef(save)
    useEffect(() => {
        saveRef.current = save
    })

    const pendingRef = useRef<{ value: T } | null>(null)
    const timerRef = useRef<number | null>(null)
    const flashRef = useRef<number | null>(null)
    const runningRef = useRef(false)
    const mountedRef = useRef(true)

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }

    const run = useCallback(async () => {
        if (runningRef.current || pendingRef.current === null) return

        runningRef.current = true
        if (mountedRef.current) setIsSaving(true)

        try {
            // 先取走当前值：保存期间若又有改动，会重新填进 pendingRef
            const { value } = pendingRef.current
            pendingRef.current = null
            const ok = await saveRef.current(value)
            if (ok && mountedRef.current) {
                setJustSaved(true)
                if (flashRef.current !== null) window.clearTimeout(flashRef.current)
                flashRef.current = window.setTimeout(() => {
                    if (mountedRef.current) setJustSaved(false)
                }, 1600)
            }
        } catch (error) {
            console.error('[useAutoSave] 保存失败:', error)
        } finally {
            runningRef.current = false
            if (!mountedRef.current) return
            // 保存期间又产生了改动 → 立刻补发最后一次，不重新等 debounce
            if (pendingRef.current !== null) {
                void run()
                return
            }
            setIsSaving(false)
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

    // 卸载时把还没落盘的改动补发出去，避免快速切换服务时丢掉最后一次编辑。
    // 注意 StrictMode 会「挂载→卸载→再挂载」同一实例，所以这里要显式把 mounted 复位为 true，
    // 否则第一次模拟卸载之后 mountedRef 会一直是 false，保存状态再也不会刷新。
    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
            clearTimer()
            if (flashRef.current !== null) window.clearTimeout(flashRef.current)
            const pending = pendingRef.current
            pendingRef.current = null
            if (pending) void saveRef.current(pending.value)
        }
    }, [])

    return { schedule, flush, isSaving, justSaved }
}
