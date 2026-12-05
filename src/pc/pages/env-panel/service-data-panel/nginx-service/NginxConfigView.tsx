import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from 'sonner'
import {
    Power,
    PowerOff,
    RefreshCw,
    FolderOpen,
    Info,
    Settings,
    FileText,
    Server,
    Cpu,
    RotateCw,
    ScrollText,
    ShieldCheck
} from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ServiceData, ServiceDataStatus, ServiceStatus } from '@/types/index'
import { useState, useEffect, useMemo } from 'react'
import { useEnvironmentServiceData, useServiceData } from '@/hooks/env-serv-data'
import { useNginxService } from '@/hooks/services/nginx'
import { useServiceDataStatus, useServiceStatus } from '@/hooks/useStatus'
import { useTranslation } from 'react-i18next'
import { ipcOpenFileDialog } from '@/ipc/file-operations'

interface NginxConfigViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
}

interface NginxServerInfo {
    listen: string[]
    serverName: string[]
    root?: string
}

interface NginxParsedConfig {
    workerProcesses?: string
    errorLog?: string
    accessLog?: string
    pid?: string
    user?: string
    includes: string[]
    servers: NginxServerInfo[]
}

/** 常见 Nginx 指令，用于源码高亮着色 */
const NGINX_DIRECTIVES = new Set([
    'user', 'worker_processes', 'worker_connections', 'events', 'http', 'server',
    'listen', 'server_name', 'root', 'index', 'location', 'include', 'error_log',
    'access_log', 'pid', 'proxy_pass', 'upstream', 'ssl_certificate',
    'ssl_certificate_key', 'gzip', 'sendfile', 'keepalive_timeout',
    'client_max_body_size', 'rewrite', 'try_files', 'return', 'add_header',
    'proxy_set_header', 'fastcgi_pass', 'deny', 'allow', 'auth_basic',
])

/** 按 Nginx 语法切词（保留引号字符串、{ } ; 与注释边界） */
function tokenizeNginx(content: string): string[] {
    const tokens: string[] = []
    let i = 0
    while (i < content.length) {
        const ch = content[i]
        if (ch === '#') {
            while (i < content.length && content[i] !== '\n') i++
            continue
        }
        if (ch === '"' || ch === "'") {
            const quote = ch
            let j = i + 1
            while (j < content.length && content[j] !== quote) {
                if (content[j] === '\\') j++
                j++
            }
            tokens.push(content.slice(i, j + 1))
            i = j + 1
            continue
        }
        if (/\s/.test(ch)) {
            i++
            continue
        }
        if (ch === '{' || ch === '}' || ch === ';') {
            tokens.push(ch)
            i++
            continue
        }
        let j = i
        while (j < content.length && !/[\s{};]/.test(content[j]) && content[j] !== '#') j++
        if (j === i) {
            i++
            continue
        }
        tokens.push(content.slice(i, j))
        i = j
    }
    return tokens
}

/** 解析 Nginx 配置中用于概览展示的关键信息 */
function parseNginxConfig(content: string): NginxParsedConfig {
    const config: NginxParsedConfig = { servers: [], includes: [] }
    const stack: string[] = []
    let buffer: string[] = []

    for (const token of tokenizeNginx(content)) {
        if (token === '{') {
            const blockName = (buffer[0] || '').toLowerCase()
            if (blockName === 'server') {
                config.servers.push({ listen: [], serverName: [] })
            }
            stack.push(blockName || 'block')
            buffer = []
            continue
        }
        if (token === '}') {
            stack.pop()
            buffer = []
            continue
        }
        if (token === ';') {
            const name = (buffer[0] || '').toLowerCase()
            const args = buffer.slice(1)
            buffer = []
            if (!name) continue

            if (name === 'worker_processes') {
                config.workerProcesses = args[0]
            } else if (name === 'user') {
                config.user = args.join(' ')
            } else if (name === 'error_log' && !config.errorLog) {
                config.errorLog = args.join(' ')
            } else if (name === 'access_log' && !config.accessLog) {
                config.accessLog = args.join(' ')
            } else if (name === 'pid') {
                config.pid = args[0]
            } else if (name === 'include') {
                config.includes.push(args.join(' '))
            } else if (stack[stack.length - 1] === 'server') {
                const server = config.servers[config.servers.length - 1]
                if (!server) continue
                if (name === 'listen') {
                    server.listen.push(args.join(' '))
                } else if (name === 'server_name') {
                    server.serverName.push(...args)
                } else if (name === 'root') {
                    server.root = args.join(' ').replace(/^["']|["']$/g, '')
                }
            }
            continue
        }
        buffer.push(token)
    }

    return config
}

/** 把一行 Nginx 配置拆成「代码 + 注释」，注释判断会跳过引号内内容 */
function splitNginxComment(line: string): [string, string] {
    let quote: string | null = null
    for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (quote) {
            if (ch === quote) quote = null
            continue
        }
        if (ch === '"' || ch === "'") {
            quote = ch
            continue
        }
        if (ch === '#') {
            return [line.slice(0, i), line.slice(i)]
        }
    }
    return [line, '']
}

/** 单行 Nginx 源码高亮 */
function highlightNginxLine(line: string): ReactNode {
    if (!line) return '\u00A0'

    const [code, comment] = splitNginxComment(line)
    const tokens = code.match(/"[^"]*"|'[^']*'|[{};]|[^\s{};]+|\s+/g) || []
    let isFirstToken = true

    return (
        <>
            {tokens.map((token, index) => {
                if (/^\s+$/.test(token)) {
                    return <span key={index}>{token}</span>
                }

                let className = 'text-foreground'
                if (/^["']/.test(token)) {
                    className = 'text-[hsl(var(--code-string))]'
                } else if (token === '{' || token === '}' || token === ';') {
                    className = 'text-[hsl(var(--code-punctuation))]'
                } else if (isFirstToken) {
                    className = NGINX_DIRECTIVES.has(token.toLowerCase())
                        ? 'text-[hsl(var(--code-keyword))] font-medium'
                        : 'text-[hsl(var(--code-function))]'
                    isFirstToken = false
                } else if (/^\d+$/.test(token)) {
                    className = 'text-[hsl(var(--code-number))]'
                } else if (token.startsWith('$')) {
                    className = 'text-[hsl(var(--code-variable))]'
                }

                return (
                    <span key={index} className={className}>
                        {token}
                    </span>
                )
            })}
            {comment ? (
                <span className="text-[hsl(var(--code-comment))] italic">{comment}</span>
            ) : null}
        </>
    )
}

export function NginxConfigView({
    selectedEnvironmentId,
    serviceData,
}: NginxConfigViewProps) {
    const { t } = useTranslation()
    const {
        startServiceData,
        stopServiceData,
        restartServiceData,
    } = useServiceData()
    const {
        updateServiceData,
        selectedServiceDatas,
    } = useEnvironmentServiceData()
    const { getNginxConfig, validateNginxConfig } = useNginxService()

    const configPath = useMemo(() => {
        return serviceData.metadata?.['NGINX_CONF'] || ''
    }, [serviceData.metadata])

    const { serviceDataStatus } = useServiceDataStatus(selectedEnvironmentId, serviceData.id, {
        enabled: true,
        interval: 500,
    })

    // 检查服务是否激活
    const isServiceActive = serviceDataStatus === ServiceDataStatus.Active;

    const { status: serviceStatus, refresh: refreshServiceStatus } = useServiceStatus(selectedEnvironmentId, serviceData, {
        enabled: isServiceActive,
        interval: 3000,
    })
    const [isStarting, setIsStarting] = useState(false)
    const [isStopping, setIsStopping] = useState(false)
    const [isRestarting, setIsRestarting] = useState(false)

    // 原始配置内容与解析结果
    const [rawConfig, setRawConfig] = useState('')
    const [parsedConfig, setParsedConfig] = useState<NginxParsedConfig | null>(null)
    const [activeTab, setActiveTab] = useState<'overview' | 'source'>('overview')

    const [isSelectingFile, setIsSelectingFile] = useState(false)
    const [isValidating, setIsValidating] = useState(false)

    // 加载并解析配置
    useEffect(() => {
        let cancelled = false

        const loadConfig = async () => {
            if (!isServiceActive || !configPath) {
                setRawConfig('')
                setParsedConfig(null)
                return
            }

            try {
                const result = await getNginxConfig(selectedEnvironmentId, serviceData)
                if (cancelled) return
                if (result.success && result.data?.content) {
                    setRawConfig(result.data.content)
                    setParsedConfig(parseNginxConfig(result.data.content))
                } else {
                    setRawConfig('')
                    setParsedConfig(null)
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('加载 Nginx 配置失败:', error)
                }
            }
        }

        loadConfig()

        return () => {
            cancelled = true
        }
    }, [isServiceActive, configPath, selectedEnvironmentId, serviceData])

    // 打开系统文件选择框，选中后直接更新配置路径（无需保存按钮）
    const handleSelectConfigFile = async () => {
        try {
            setIsSelectingFile(true)
            const result = await ipcOpenFileDialog({
                title: t('nginx_service.select_config_file'),
                defaultPath: configPath || undefined,
            })
            const selected = result?.data?.path as string | undefined
            if (!result?.success || !selected) return

            const newMetadata = { ...(serviceData.metadata || {}) }
            newMetadata['NGINX_CONF'] = selected

            const updated = await updateServiceData({
                environmentId: selectedEnvironmentId,
                serviceId: serviceData.id,
                updates: { metadata: newMetadata },
                serviceDatas: selectedServiceDatas,
            })
            if (updated) {
                toast.success(t('nginx_service.config_path_set_success'))
            } else {
                toast.error(t('nginx_service.config_path_set_failed'))
            }
        } catch (error) {
            console.error('选择 Nginx 配置文件失败:', error)
            toast.error(t('nginx_service.config_path_set_failed'))
        } finally {
            setIsSelectingFile(false)
        }
    }

    // 校验配置（nginx -t），结果用 toast 提示
    const handleValidateConfig = async () => {
        try {
            setIsValidating(true)
            const res = await validateNginxConfig(selectedEnvironmentId, serviceData)
            const data = (res as any)?.data as { valid?: boolean; stderr?: string } | undefined
            const valid = !!res?.success && data?.valid !== false

            if (valid) {
                toast.success(t('nginx_service.validate_success'))
            } else {
                const detail = (data?.stderr || '').trim()
                toast.error(
                    detail
                        ? t('nginx_service.validate_failed_detail', { message: detail })
                        : t('nginx_service.validate_failed')
                )
            }
        } catch (error) {
            console.error('校验 Nginx 配置失败:', error)
            toast.error(t('nginx_service.validate_failed'))
        } finally {
            setIsValidating(false)
        }
    }

    // 启动服务
    const handleStartService = async () => {
        console.log('zws nginx start')
        try {
            setIsStarting(true)
            const res = await startServiceData(selectedEnvironmentId, serviceData)
            console.log('zws startServiceData result:', res)
            if (res && (res as any).success) {
                toast.success(t('nginx_service.start_success'))
            } else {
                toast.error((res as any)?.message || t('nginx_service.start_failed'))
            }
        } catch (error) {
            console.error('启动 Nginx 服务失败:', error)
            toast.error(t('nginx_service.start_failed'))
        } finally {
            console.log('zws nginx start finally')
            setIsStarting(false)
        }
    }

    // 停止服务
    const handleStopService = async () => {
        try {
            setIsStopping(true)
            const res = await stopServiceData(selectedEnvironmentId, serviceData)
            if (res && (res as any).success) {
                toast.success(t('nginx_service.stop_success'))
            } else {
                toast.error((res as any)?.message || t('nginx_service.stop_failed'))
            }
        } catch (error) {
            console.error('停止 Nginx 服务失败:', error)
            toast.error(t('nginx_service.stop_failed'))
        } finally {
            setIsStopping(false)
        }
    }

    // 重启服务
    const handleRestartService = async () => {
        try {
            setIsRestarting(true)
            const res = await restartServiceData(selectedEnvironmentId, serviceData)
            if (res && (res as any).success) {
                toast.success(t('nginx_service.restart_success'))
            } else {
                toast.error((res as any)?.message || t('nginx_service.restart_failed'))
            }
        } catch (error) {
            console.error('重启 Nginx 服务失败:', error)
            toast.error(t('nginx_service.restart_failed'))
        } finally {
            setIsRestarting(false)
        }
    }

    const tabs: Array<{ key: 'overview' | 'source'; label: string }> = [
        { key: 'overview', label: t('nginx_service.config_overview') },
        { key: 'source', label: t('nginx_service.config_source') },
    ]

    return (
        <div className="w-full p-3 space-y-3">
            {/* Nginx 状态 */}
            <div className="p-3 rounded-xl border border-divider bg-content1">
                <div className="flex items-center justify-between mb-2">
                    <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        {t('nginx_service.service_control')}
                    </Label>
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "w-2 h-2 rounded-full",
                            serviceStatus === ServiceStatus.Running ? " bg-success" :
                            serviceStatus === ServiceStatus.Stopped ? " bg-danger" : " bg-content4"
                        )} />
                        <span className="text-xs font-normal text-muted-foreground">
                            {serviceStatus === ServiceStatus.Running ? t('nginx_service.running') :
                             serviceStatus === ServiceStatus.Stopped ? t('nginx_service.stopped') : t('nginx_service.unknown_status')}
                        </span>
                    </div>
                </div>

                {/* 服务控制按钮 */}
                {isServiceActive && (
                    <div className="flex flex-wrap gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            onClick={handleStartService}
                            disabled={serviceStatus === ServiceStatus.Running || isStarting || isStopping || isRestarting}
                        >
                            {isStarting ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                            <Power className="h-3.5 w-3.5 text-success" />
                            )}
                            {t('nginx_service.start')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            onClick={handleStopService}
                            disabled={serviceStatus !== ServiceStatus.Running || isStarting || isStopping || isRestarting}
                        >
                            <PowerOff className="h-3.5 w-3.5 text-danger" />
                            {t('nginx_service.stop')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            onClick={handleRestartService}
                            disabled={serviceStatus !== ServiceStatus.Running || isStarting || isStopping || isRestarting}
                        >
                            <RotateCw className={cn("h-3.5 w-3.5 text-focus", isRestarting && "animate-spin")} />
                            {t('nginx_service.restart')}
                        </Button>
                    </div>
                )}
            </div>

            {/* 配置管理 */}
            <div className="p-3 rounded-xl border border-divider bg-content1">
                {isServiceActive ? (
                    <div className="space-y-4">
                        {/* 配置文件路径：只读，靠右侧按钮选择文件 */}
                        <div>
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Label className="cursor-help flex items-center gap-1.5 text-xs font-medium text-foreground">
                                            {t('nginx_service.config_file_label')}
                                            <Info className="h-3 w-3 text-muted-foreground" />
                                        </Label>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <div className="text-xs">{t('nginx_service.config_file_tooltip')}</div>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="relative flex-1 min-w-0">
                                    <Input
                                        value={configPath}
                                        readOnly
                                        placeholder={t('nginx_service.config_path_placeholder')}
                                        className="h-8 text-xs bg-content2 border-divider cursor-default focus-visible:ring-0 pr-8"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSelectConfigFile}
                                        disabled={isSelectingFile}
                                        aria-label={t('nginx_service.select_config_file')}
                                        title={t('nginx_service.select_config_file')}
                                        className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50"
                                    >
                                        {isSelectingFile ? (
                                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <FolderOpen className="h-3.5 w-3.5" />
                                        )}
                                    </button>
                                </div>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleValidateConfig}
                                    disabled={!configPath || isValidating}
                                    className="h-8 px-2 gap-1 text-xs bg-content1 dark:bg-content1/40 border-divider"
                                    aria-label={t('nginx_service.validate')}
                                    title={t('nginx_service.validate')}
                                >
                                    {isValidating ? (
                                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <ShieldCheck className="h-3.5 w-3.5 text-success" />
                                    )}
                                    {t('nginx_service.validate')}
                                </Button>
                            </div>
                        </div>

                        {/* 配置概览 / 配置源码 */}
                        <div className="pt-2 border-t border-divider">
                            <div className="flex items-center gap-4 border-b border-divider">
                                {tabs.map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setActiveTab(tab.key)}
                                        className={cn(
                                            "relative -mb-px pb-2 text-xs font-medium transition-colors",
                                            activeTab === tab.key
                                                ? "text-foreground"
                                                : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        {tab.label}
                                        {activeTab === tab.key && (
                                            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
                                        )}
                                    </button>
                                ))}
                            </div>

                            <div className="pt-3">
                                {activeTab === 'overview' ? (
                                    parsedConfig ? (
                                        <div className="space-y-3">
                                            {/* 关键配置 */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <ScrollText className="h-3 w-3" />
                                                        {t('nginx_service.error_log')}
                                                    </div>
                                                    <div className="font-mono text-xs break-all mt-0.5">
                                                        {parsedConfig.errorLog || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <FileText className="h-3 w-3" />
                                                        {t('nginx_service.access_log')}
                                                    </div>
                                                    <div className="font-mono text-xs break-all mt-0.5">
                                                        {parsedConfig.accessLog || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <Cpu className="h-3 w-3" />
                                                        {t('nginx_service.worker_processes')}
                                                    </div>
                                                    <div className="font-mono text-xs mt-0.5">
                                                        {parsedConfig.workerProcesses || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <Server className="h-3 w-3" />
                                                        {t('nginx_service.server_count')}
                                                    </div>
                                                    <div className="font-mono text-xs mt-0.5">
                                                        {parsedConfig.servers.length}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 服务器列表 */}
                                            <div className="space-y-2">
                                                <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Server className="h-3 w-3" />
                                                    {t('nginx_service.server_list')}
                                                </div>
                                                {parsedConfig.servers.length > 0 ? (
                                                    parsedConfig.servers.map((server, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="rounded border border-divider bg-white dark:bg-content1/40 p-2 text-xs space-y-1"
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-muted-foreground shrink-0">{t('nginx_service.domain_label')}</span>
                                                                <span className="font-mono truncate">
                                                                    {server.serverName.join(', ') || 'localhost'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-muted-foreground shrink-0">{t('nginx_service.listen_label')}</span>
                                                                <span className="font-mono">{server.listen.join(', ') || '80'}</span>
                                                            </div>
                                                            {server.root && (
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-muted-foreground shrink-0">{t('nginx_service.root_label')}</span>
                                                                    <span className="font-mono truncate">{server.root}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="text-xs text-muted-foreground text-center py-2">
                                                        {t('nginx_service.no_server_config')}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-muted-foreground text-center py-2">
                                            {t('nginx_service.no_config_content')}
                                        </div>
                                    )
                                ) : (
                                    rawConfig ? (
                                        <div className="max-h-[420px] overflow-auto rounded-lg border border-divider bg-content2/60 p-3">
                                            <pre className="m-0 font-mono text-xs leading-relaxed">
                                                {rawConfig.split('\n').map((line, idx) => (
                                                    <div key={idx} className="whitespace-pre">
                                                        {highlightNginxLine(line)}
                                                    </div>
                                                ))}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-muted-foreground text-center py-2">
                                            {t('nginx_service.no_config_content')}
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-6 text-muted-foreground bg-content1 rounded-lg border border-dashed border-divider">
                        <Settings className="h-6 w-6 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">{t('nginx_service.service_not_active')}</p>
                        <p className="text-xs">{t('nginx_service.service_not_active_hint')}</p>
                    </div>
                )}
            </div>
        </div>
    )
}
