/**
 * 启动耗时埋点。
 *
 * 目的：回答「打开 App 到界面可用，时间都花在哪了」。
 * 只在内存里记几个时间点，结束时输出一行汇总，开销可以忽略。
 *
 * 看结果的地方：
 * - 开发模式：浏览器控制台（DevTools）
 * - 也可以用 startupReport() 的返回值写进应用日志面板
 */
interface StartupMark {
    label: string
    at: number
}

let started = false
let marks: StartupMark[] = []

/** 在应用入口尽早调用一次；重复调用无效 */
export function startupBegin() {
    if (started || typeof performance === 'undefined') return
    started = true
    marks = [{ label: '入口就绪', at: performance.now() }]
}

/** 记录一个阶段完成的时间点 */
export function startupMark(label: string) {
    if (typeof performance === 'undefined') return
    if (!started) startupBegin()
    marks.push({ label, at: performance.now() })
}

/**
 * 输出汇总并返回同一段文本（没有足够数据时返回 null）。
 * 每个阶段显示相对上一阶段的增量，最后显示总耗时。
 */
export function startupReport(): string | null {
    if (marks.length < 2) return null
    const segments = marks.slice(1).map((m, i) => {
        const delta = m.at - marks[i].at
        return `${m.label} +${delta.toFixed(0)}ms`
    })
    const total = marks[marks.length - 1].at - marks[0].at
    const text = `[startup] 总计 ${total.toFixed(0)}ms ｜ ${segments.join(' ｜ ')}`
    console.info(text)
    return text
}

/** 仅供调试：取当前所有埋点 */
export function startupMarks(): ReadonlyArray<StartupMark> {
    return marks
}
