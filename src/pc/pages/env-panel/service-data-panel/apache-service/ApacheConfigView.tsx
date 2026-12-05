import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import {
    FolderOpen,
    Info,
    Power,
    PowerOff,
    RefreshCw,
    RotateCw,
    ScrollText,
    FileText,
    Server,
    Settings,
    ShieldCheck,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ServiceData, ServiceDataStatus, ServiceStatus } from '@/types/index'
import { useState, useEffect, useMemo } from 'react'
import { useEnvironmentServiceData, useServiceData } from '@/hooks/env-serv-data'
import { useApacheService } from '@/hooks/services/apache'
import { useServiceDataStatus, useServiceStatus } from '@/hooks/useStatus'
import { ipcOpenFileDialog } from '@/ipc/file-operations'

interface ApacheConfigViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
}

interface ApacheVirtualHost {
    address: string
    serverName?: string
    serverAliases: string[]
    documentRoot?: string
}

interface ApacheParsedConfig {
    listenPorts: string[]
    serverName?: string
    serverAliases: string[]
    documentRoot?: string
    errorLog?: string
    accessLog?: string
    loadModuleCount: number
    virtualHosts: ApacheVirtualHost[]
}

/** 常见 Apache 指令，用于源码高亮着色 */
const APACHE_DIRECTIVES = new Set([
    'listen', 'servername', 'serveralias', 'serverroot', 'documentroot',
    'errorlog', 'customlog', 'transferlog', 'loadmodule', 'include',
    'directoryindex', 'loglevel', 'pidfile', 'user', 'group', 'options',
    'allowoverride', 'require', 'addtype', 'errordocument', 'alias',
    'scriptalias', 'rewriteengine', 'rewriterule', 'proxypass', 'sslengine',
    'sslcertificatefile', 'sslcertificatekeyfile', 'ifmodule', 'directory',
    'files', 'location', 'virtualhost',
])

/**
 * 简单的 httpd.conf 解析：只提取面板需要展示的关键信息。
 * 注释行会被忽略，`Include` 引入的子配置不展开（面板展示主配置即可）。
 */
function parseApacheConfig(content: string): ApacheParsedConfig {
    const lines = content.split(/\r?\n/)
    const activeLines = lines.filter(line => !line.trimStart().startsWith('#'))
    const activeContent = activeLines.join('\n')

    const listenPorts = [...activeContent.matchAll(/^\s*Listen\s+([^\r\n#]+)/gim)]
        .map(match => match[1].trim())
        .filter(Boolean)

    const serverNameMatch = activeContent.match(/^\s*ServerName\s+([^\s#]+)/im)
    const documentRootMatch = activeContent.match(/^\s*DocumentRoot\s+"?([^"\r\n#]+)"?/im)
    const errorLogMatch = activeContent.match(/^\s*ErrorLog\s+(?:"([^"]+)"|(\S+))/im)
    const accessLogMatch = activeContent.match(/^\s*(?:CustomLog|TransferLog)\s+(?:"([^"]+)"|(\S+))/im)
    const serverAliasMatch = activeContent.match(/^\s*ServerAlias\s+([^\r\n#]+)/im)
    const loadModuleCount = (activeContent.match(/^\s*LoadModule\s+/gim) ?? []).length

    const serverAliases = serverAliasMatch
        ? serverAliasMatch[1].trim().split(/\s+/).filter(Boolean)
        : []

    const virtualHosts: ApacheVirtualHost[] = []
    const virtualHostRegex = /<VirtualHost\s+([^>]+)>([\s\S]*?)<\/VirtualHost>/gi
    let virtualHostMatch: RegExpExecArray | null
    while ((virtualHostMatch = virtualHostRegex.exec(content)) !== null) {
        const [, address, body] = virtualHostMatch
        const nameMatch = body.match(/^\s*ServerName\s+([^\s#]+)/im)
        const aliasesMatch = body.match(/^\s*ServerAlias\s+([^\r\n#]+)/im)
        const rootMatch = body.match(/^\s*DocumentRoot\s+"?([^"\r\n#]+)"?/im)
        virtualHosts.push({
            address: address.trim(),
            serverName: nameMatch?.[1]?.trim(),
            serverAliases: aliasesMatch
                ? aliasesMatch[1].trim().split(/\s+/).filter(Boolean)
                : [],
            documentRoot: rootMatch?.[1]?.trim(),
        })
    }

    return {
        listenPorts,
        serverName: serverNameMatch?.[1]?.trim(),
        serverAliases,
        documentRoot: documentRootMatch?.[1]?.trim(),
        errorLog: (errorLogMatch?.[1] || errorLogMatch?.[2])?.trim(),
        accessLog: (accessLogMatch?.[1] || accessLogMatch?.[2])?.trim(),
        loadModuleCount,
        virtualHosts,
    }
}

/** 把一行 Apache 配置拆成「代码 + 注释」，注释判断会跳过引号内内容 */
function splitApacheComment(line: string): [string, string] {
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

/** 单行 Apache 源码高亮 */
function highlightApacheLine(line: string): ReactNode {
    if (!line) return '\u00A0'

    const [code, comment] = splitApacheComment(line)
    const tokens = code.match(/<\/?[A-Za-z][^>]*>|"[^"]*"|'[^']*'|[^\s]+|\s+/g) || []
    let isFirstToken = true

    return (
        <>
            {tokens.map((token, index) => {
                if (/^\s+$/.test(token)) {
                    return <span key={index}>{token}</span>
                }

                let className = 'text-foreground'
                if (token.startsWith('<')) {
                    className = 'text-[hsl(var(--code-type))]'
                } else if (/^["']/.test(token)) {
                    className = 'text-[hsl(var(--code-string))]'
                } else if (isFirstToken) {
                    className = APACHE_DIRECTIVES.has(token.toLowerCase())
                        ? 'text-[hsl(var(--code-keyword))] font-medium'
                        : 'text-[hsl(var(--code-function))]'
                    isFirstToken = false
                } else if (/^\d+$/.test(token)) {
                    className = 'text-[hsl(var(--code-number))]'
                } else if (token.startsWith('$') || token.startsWith('%')) {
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

export function ApacheConfigView({
    selectedEnvironmentId,
    serviceData,
}: ApacheConfigViewProps) {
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
    const { getApacheConfig, validateApacheConfig } = useApacheService()

    const configPath = useMemo(() => {
        return serviceData.metadata?.['APACHE_CONF'] || ''
    }, [serviceData.metadata])

    const [isSelectingFile, setIsSelectingFile] = useState(false)
    const [isValidating, setIsValidating] = useState(false)
    const [rawConfig, setRawConfig] = useState('')
    const [parsedConfig, setParsedConfig] = useState<ApacheParsedConfig | null>(null)
    const [activeTab, setActiveTab] = useState<'overview' | 'source'>('overview')

    const { serviceDataStatus } = useServiceDataStatus(selectedEnvironmentId, serviceData.id, {
        enabled: true,
        interval: 500,
    })
    const isServiceActive = serviceDataStatus === ServiceDataStatus.Active

    const { status: serviceStatus } = useServiceStatus(selectedEnvironmentId, serviceData, {
        enabled: isServiceActive,
        interval: 2000,
    })

    const [isStarting, setIsStarting] = useState(false)
    const [isStopping, setIsStopping] = useState(false)
    const [isRestarting, setIsRestarting] = useState(false)

    useEffect(() => {
        let cancelled = false

        const loadConfig = async () => {
            if (!isServiceActive || !configPath) {
                setRawConfig('')
                setParsedConfig(null)
                return
            }

            try {
                const result = await getApacheConfig(selectedEnvironmentId, serviceData)
                if (cancelled) return
                if (result.success && result.data?.content) {
                    setRawConfig(result.data.content)
                    setParsedConfig(parseApacheConfig(result.data.content))
                } else {
                    setRawConfig('')
                    setParsedConfig(null)
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('加载 Apache 配置失败:', error)
                }
            }
        }

        void loadConfig()

        return () => {
            cancelled = true
        }
    }, [isServiceActive, configPath, selectedEnvironmentId, serviceData])

    // 打开系统文件选择框，选中后直接更新配置路径（无需保存按钮）
    const handleSelectConfigFile = async () => {
        try {
            setIsSelectingFile(true)
            const result = await ipcOpenFileDialog({
                title: t('apache_service.select_config_file'),
                defaultPath: configPath || undefined,
            })
            const selected = result?.data?.path as string | undefined
            if (!result?.success || !selected) return

            const newMetadata = { ...(serviceData.metadata || {}) }
            newMetadata['APACHE_CONF'] = selected

            const updated = await updateServiceData({
                environmentId: selectedEnvironmentId,
                serviceId: serviceData.id,
                updates: { metadata: newMetadata },
                serviceDatas: selectedServiceDatas,
            })
            if (updated) {
                toast.success(t('apache_service.config_path_set_success'))
            } else {
                toast.error(t('apache_service.config_path_set_failed'))
            }
        } catch (error) {
            console.error('选择 Apache 配置文件失败:', error)
            toast.error(t('apache_service.config_path_set_failed'))
        } finally {
            setIsSelectingFile(false)
        }
    }

    // 校验配置（httpd -t），结果用 toast 提示
    const handleValidateConfig = async () => {
        try {
            setIsValidating(true)
            const result = await validateApacheConfig(selectedEnvironmentId, serviceData)
            const detail = result.data
            if (result.success && detail?.valid) {
                toast.success(t('apache_service.validate_ok'))
            } else {
                const message = (detail?.stderr || result.message || '').trim()
                toast.error(
                    message
                        ? t('apache_service.validate_failed_detail', { message })
                        : t('apache_service.validate_failed')
                )
            }
        } catch (error) {
            console.error('校验 Apache 配置失败:', error)
            toast.error(t('apache_service.validate_failed'))
        } finally {
            setIsValidating(false)
        }
    }

    const handleStartService = async () => {
        try {
            setIsStarting(true)
            const res = await startServiceData(selectedEnvironmentId, serviceData)
            if (res && (res as { success?: boolean }).success) {
                toast.success(t('apache_service.start_success'))
            } else {
                const message = (res as { message?: string })?.message
                toast.error(message || t('apache_service.start_failed'))
            }
        } catch (error) {
            console.error('启动 Apache 服务失败:', error)
            toast.error(t('apache_service.start_failed'))
        } finally {
            setIsStarting(false)
        }
    }

    const handleStopService = async () => {
        try {
            setIsStopping(true)
            const res = await stopServiceData(selectedEnvironmentId, serviceData)
            if (res && (res as { success?: boolean }).success) {
                toast.success(t('apache_service.stop_success'))
            } else {
                toast.error((res as { message?: string })?.message || t('apache_service.stop_failed'))
            }
        } catch (error) {
            console.error('停止 Apache 服务失败:', error)
            toast.error(t('apache_service.stop_failed'))
        } finally {
            setIsStopping(false)
        }
    }

    const handleRestartService = async () => {
        try {
            setIsRestarting(true)
            const res = await restartServiceData(selectedEnvironmentId, serviceData)
            if (res && (res as { success?: boolean }).success) {
                toast.success(t('apache_service.restart_success'))
            } else {
                toast.error((res as { message?: string })?.message || t('apache_service.restart_failed'))
            }
        } catch (error) {
            console.error('重启 Apache 服务失败:', error)
            toast.error(t('apache_service.restart_failed'))
        } finally {
            setIsRestarting(false)
        }
    }

    const statusText = serviceStatus === ServiceStatus.Running
        ? t('apache_service.running')
        : serviceStatus === ServiceStatus.Stopped
            ? t('apache_service.stopped')
            : t('apache_service.unknown_status')

    const hasMainServer = !!(parsedConfig?.serverName || parsedConfig?.documentRoot)
    const serverCount = (parsedConfig?.virtualHosts.length ?? 0) + (hasMainServer ? 1 : 0)

    const tabs: Array<{ key: 'overview' | 'source'; label: string }> = [
        { key: 'overview', label: t('apache_service.config_overview') },
        { key: 'source', label: t('apache_service.config_source') },
    ]

    return (
        <div className="w-full p-3 space-y-3">
            {/* 服务控制 */}
            <div className="p-3 rounded-xl border border-divider bg-content1">
                <div className="flex items-center justify-between mb-2">
                    <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        {t('apache_service.service_control')}
                    </Label>
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "w-2 h-2 rounded-full",
                            serviceStatus === ServiceStatus.Running ? "bg-success" :
                            serviceStatus === ServiceStatus.Stopped ? "bg-danger" : "bg-content4"
                        )} />
                        <span className="text-xs font-normal text-muted-foreground">{statusText}</span>
                    </div>
                </div>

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
                            {t('apache_service.start')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            onClick={handleStopService}
                            disabled={serviceStatus !== ServiceStatus.Running || isStarting || isStopping || isRestarting}
                        >
                            <PowerOff className="h-3.5 w-3.5 text-danger" />
                            {t('apache_service.stop')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            onClick={handleRestartService}
                            disabled={serviceStatus !== ServiceStatus.Running || isStarting || isStopping || isRestarting}
                        >
                            <RotateCw className={cn("h-3.5 w-3.5 text-focus", isRestarting && "animate-spin")} />
                            {t('apache_service.restart')}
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
                                            {t('apache_service.config_file_label')}
                                            <Info className="h-3 w-3 text-muted-foreground" />
                                        </Label>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <div className="text-xs">{t('apache_service.config_file_tooltip')}</div>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="relative flex-1 min-w-0">
                                    <Input
                                        value={configPath}
                                        readOnly
                                        placeholder={t('apache_service.config_path_placeholder')}
                                        className="h-8 text-xs bg-content2 border-divider cursor-default focus-visible:ring-0 pr-8"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSelectConfigFile}
                                        disabled={isSelectingFile}
                                        aria-label={t('apache_service.select_config_file')}
                                        title={t('apache_service.select_config_file')}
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
                                    aria-label={t('apache_service.validate')}
                                    title={t('apache_service.validate')}
                                >
                                    {isValidating ? (
                                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <ShieldCheck className="h-3.5 w-3.5 text-success" />
                                    )}
                                    {isValidating ? t('apache_service.validating') : t('apache_service.validate')}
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
                                                        {t('apache_service.error_log')}
                                                    </div>
                                                    <div className="font-mono text-xs break-all mt-0.5">
                                                        {parsedConfig.errorLog || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <FileText className="h-3 w-3" />
                                                        {t('apache_service.access_log')}
                                                    </div>
                                                    <div className="font-mono text-xs break-all mt-0.5">
                                                        {parsedConfig.accessLog || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <Server className="h-3 w-3" />
                                                        {t('apache_service.listen_ports')}
                                                    </div>
                                                    <div className="font-mono text-xs break-all mt-0.5">
                                                        {parsedConfig.listenPorts.join(', ') || '-'}
                                                    </div>
                                                </div>
                                                <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2">
                                                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                        <Server className="h-3 w-3" />
                                                        {t('apache_service.server_count')}
                                                    </div>
                                                    <div className="font-mono text-xs mt-0.5">
                                                        {serverCount}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 服务器列表 */}
                                            <div className="space-y-2">
                                                <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Server className="h-3 w-3" />
                                                    {t('apache_service.server_list')}
                                                </div>

                                                {!hasMainServer && parsedConfig.virtualHosts.length === 0 ? (
                                                    <div className="text-xs text-muted-foreground text-center py-2">
                                                        {t('apache_service.no_server_config')}
                                                    </div>
                                                ) : (
                                                    <>
                                                        {hasMainServer && (
                                                            <div className="rounded border border-divider bg-white dark:bg-content1/40 p-2 text-xs space-y-1">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-muted-foreground shrink-0">{t('apache_service.main_server')}</span>
                                                                    <span className="font-mono truncate">
                                                                        {[parsedConfig.serverName, ...parsedConfig.serverAliases].filter(Boolean).join(', ') || '-'}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-muted-foreground shrink-0">{t('apache_service.listen_label')}</span>
                                                                    <span className="font-mono">{parsedConfig.listenPorts.join(', ') || '80'}</span>
                                                                </div>
                                                                {parsedConfig.documentRoot && (
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span className="text-muted-foreground shrink-0">{t('apache_service.root_label')}</span>
                                                                        <span className="font-mono truncate">{parsedConfig.documentRoot}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}

                                                        {parsedConfig.virtualHosts.map((host, index) => (
                                                            <div
                                                                key={`${host.address}-${index}`}
                                                                className="rounded border border-divider bg-white dark:bg-content1/40 p-2 text-xs space-y-1"
                                                            >
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-muted-foreground shrink-0">VirtualHost</span>
                                                                    <span className="font-mono">{host.address}</span>
                                                                </div>
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-muted-foreground shrink-0">{t('apache_service.domain_label')}</span>
                                                                    <span className="font-mono truncate">
                                                                        {[host.serverName, ...host.serverAliases].filter(Boolean).join(', ') || '-'}
                                                                    </span>
                                                                </div>
                                                                {host.documentRoot && (
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span className="text-muted-foreground shrink-0">{t('apache_service.root_label')}</span>
                                                                        <span className="font-mono truncate">{host.documentRoot}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-muted-foreground text-center py-2">
                                            {t('apache_service.no_config_content')}
                                        </div>
                                    )
                                ) : (
                                    rawConfig ? (
                                        <div className="max-h-[420px] overflow-auto rounded-lg border border-divider bg-content2/60 p-3">
                                            <pre className="m-0 font-mono text-xs leading-relaxed">
                                                {rawConfig.split('\n').map((line, idx) => (
                                                    <div key={idx} className="whitespace-pre">
                                                        {highlightApacheLine(line)}
                                                    </div>
                                                ))}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-muted-foreground text-center py-2">
                                            {t('apache_service.no_config_content')}
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-6 text-muted-foreground bg-content1 rounded-lg border border-dashed border-divider">
                        <Settings className="h-6 w-6 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">{t('apache_service.service_not_active')}</p>
                        <p className="text-xs">{t('apache_service.service_not_active_hint')}</p>
                    </div>
                )}
            </div>
        </div>
    )
}
