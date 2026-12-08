import { useEffect, useState } from "react"
import { useSettings } from "./appSettings"
import { useEnvironmentServiceData } from "./env-serv-data";
import { useAtom } from "jotai";
import { isAppLoadingAtom } from "@/store/app";
import { useLogger } from "./log";
import { Environment } from "@/types";
import { startupMark, startupReport } from "@/utils/startupTiming";
export {
    useServiceStatus,
    useServiceDataStatus,
    useServiceDownloadStatus,
} from './useStatus'

// 初始化整个Envis应用
export function useInitEnvis() {
    const { initAppSettings, initSystemSettings } = useSettings();
    const { initEnvironments, autoStartEnvironment } = useEnvironmentServiceData();
    const [isEnvisInited, setisEnvisInited] = useState(false);
    const [, setIsAppLoading] = useAtom(isAppLoadingAtom)
    const { logInfo, logError } = useLogger();

    const refresh = async () => {
        // 应用设置是本地同步逻辑，先跑
        initAppSettings()
        // 系统设置与环境列表互不依赖 → 并行取，省掉一次串行 IPC 往返
        const [systemSettings, environments] = await Promise.all([
            initSystemSettings().then((v) => { startupMark('系统设置'); return v }),
            initEnvironments().then((v) => { startupMark('环境列表'); return v }),
        ])
        return { environments: environments ?? [], systemSettings };
    }

    const initialize = async () => {
        setIsAppLoading(true);
        startupMark('开始初始化');
        try {
            const { environments, systemSettings } = await refresh()

            const lastUsedEnvironmentIds = systemSettings?.lastUsedEnvironmentIds?.filter(Boolean) ?? []
            console.debug('【init-debug】记录的上次环境IDs:', lastUsedEnvironmentIds)
            logInfo(`【init-debug】记录的上次环境IDs: ${JSON.stringify(lastUsedEnvironmentIds)}`)

            // 环境数据到手就放行界面。
            // 之前这里会 await 自动启动，导致 Loading 必须等所有服务起完才消失——
            // 而服务启动本身要几秒，那几秒里应用其实已经可以操作了。
            setisEnvisInited(true)
            setIsAppLoading(false)
            startupMark('界面可用')

            // 先把「Loading 期间」的耗时打出来，不必等自动启动结束
            const loadingSummary = startupReport()
            if (loadingSummary) logInfo(loadingSummary)

            if (systemSettings?.autoActivateLastUsedEnvironmentOnAppStart) {
                void autoStartEnvironment(systemSettings, environments)
                    .catch((e) => logError(`【init】自动启动环境失败: ${e?.message || String(e)}`))
                    .finally(() => {
                        startupMark('自动启动完成')
                        const summary = startupReport()
                        if (summary) logInfo(summary)
                    })
            } else {
                const summary = startupReport()
                if (summary) logInfo(summary)
            }
        } catch (e: any) {
            logError(`【init】启动失败: ${e?.message || String(e)}`)
            setisEnvisInited(true)
            setIsAppLoading(false)
            startupReport()
        }
    }

    useEffect(() => {
        initialize()
    }, [])

    // 窗口重新获得焦点时刷新环境数据。
    // 启动瞬间窗口本身会获得一次焦点，那次跳过，避免刚初始化完又整轮重跑。
    useEffect(() => {
        if (!isEnvisInited) return
        const readyAt = Date.now()
        let lastRefreshAt = 0
        const handleFocus = () => {
            const now = Date.now()
            if (now - readyAt < 1500) return
            if (now - lastRefreshAt < 800) return
            lastRefreshAt = now
            void refresh()
        };
        window.addEventListener('focus', handleFocus);
        return () => {
            window.removeEventListener('focus', handleFocus);
        };
    }, [isEnvisInited]);

    return { isEnvisInited };
}
