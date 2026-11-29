import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Environment, ServiceData, ServiceDataStatus } from '@/types/index'
import { useServiceDataStatus } from '@/hooks/useStatus'
import {
    Hexagon,
    Info,
    AlertTriangle,
    Package,
    RefreshCw,
    Plus,
    Check,
    Loader2,
    FolderOpen
} from 'lucide-react'
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { useNodejsService } from '@/hooks/services/nodejs'
import { useAutoSave } from '@/hooks/useAutoSave'
import { useFileOperations } from '@/hooks/file-operations'
import { useEnvironmentServiceData } from '@/hooks/env-serv-data'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { useTranslation } from 'react-i18next';

interface NodeServiceProps {
    serviceData: ServiceData
    selectedEnvironment: Environment
}

export function NodeService({ serviceData, selectedEnvironment }: NodeServiceProps) {
    return (
        <NodeServiceCard serviceData={serviceData} selectedEnvironmentId={selectedEnvironment.id} />
    )
}

interface NodeServiceCardProps {
    serviceData: ServiceData
    selectedEnvironmentId: string
}

/** 三个可自动保存的配置项 */
interface NodeSettings {
    registry: string
    prefix: string
    pnpmHome: string
}

function NodeServiceCard({ serviceData, selectedEnvironmentId }: NodeServiceCardProps) {
    const { t } = useTranslation()
    const { setNpmRegistry, setConfigPrefix, setPnpmHome, getGlobalPackages, installGlobalPackage, checkVersionManagers } = useNodejsService()
    const { selectFolder } = useFileOperations()
    const { updateServiceData, selectedServiceDatas } = useEnvironmentServiceData()
    const { serviceDataStatus } = useServiceDataStatus(selectedEnvironmentId, serviceData.id, {
        enabled: true,
        interval: 500,
    })
    const isServiceDataActive = serviceDataStatus === ServiceDataStatus.Active
    const [registry, setRegistry] = useState('')
    const [prefix, setPrefix] = useState('')
    const [pnpmHome, setPnpmHomeState] = useState('')

    // 输入框的「最新值」与「最后一次成功落盘的值」。
    // 自动保存是防抖 + 串行的，保存期间可能又有输入，因此用 ref 而不是 state 取值。
    const valuesRef = useRef<NodeSettings>({ registry: '', prefix: '', pnpmHome: '' })
    const lastSavedRef = useRef<NodeSettings>({ registry: '', prefix: '', pnpmHome: '' })
    const [globalPackages, setGlobalPackages] = useState<Array<{ name: string, version: string }>>([])
    const [isLoadingPackages, setIsLoadingPackages] = useState(false)
    const [isInstallDialogOpen, setIsInstallDialogOpen] = useState(false)
    const [packageToInstall, setPackageToInstall] = useState('')
    const [isInstalling, setIsInstalling] = useState(false)
    const [conflictManagers, setConflictManagers] = useState<string[]>([])

    useEffect(() => {
        const next: NodeSettings = {
            registry: serviceData.metadata?.NPM_CONFIG_REGISTRY || '',
            prefix: serviceData.metadata?.NPM_CONFIG_PREFIX || '',
            pnpmHome: serviceData.metadata?.PNPM_HOME || '',
        }
        // store 回显的是刚保存过的值（或与已保存值一致）时不要覆盖用户正在输入的内容
        const sameAsSaved = next.registry === lastSavedRef.current.registry
            && next.prefix === lastSavedRef.current.prefix
            && next.pnpmHome === lastSavedRef.current.pnpmHome
        if (!sameAsSaved) {
            lastSavedRef.current = next
            valuesRef.current = next
            setRegistry(next.registry)
            setPrefix(next.prefix)
            setPnpmHomeState(next.pnpmHome)
        }

        setGlobalPackages([])

        // 检查版本管理器冲突
        checkVersionManagers().then(res => {
            console.log(`zws [NodeServiceCard] checkVersionManagers 响应:`, res)
            if (res && (res as any).success && (res as any).data?.managers) {
                setConflictManagers((res as any).data.managers)
            }
        })
    }, [serviceData])

    useEffect(() => {
        if (!isServiceDataActive) {
            setIsLoadingPackages(false)
            return
        }

        void loadGlobalPackages()
    }, [isServiceDataActive, serviceData.id, serviceData.version])

    const loadGlobalPackages = async () => {
        try {
            setIsLoadingPackages(true)
            const res = await getGlobalPackages(serviceData)
            if (res && (res as any).success) {
                setGlobalPackages((res as any).data?.packages || [])
            } else {
                console.error('获取全局包列表失败:', res)
            }
        } catch (error) {
            console.error('获取全局包列表异常:', error)
        } finally {
            setIsLoadingPackages(false)
        }
    }

    const handleInstallPackage = async () => {
        if (!packageToInstall.trim()) {
            toast.error(t('node_service.enter_package_name'))
            return
        }

        try {
            setIsInstalling(true)
            const res = await installGlobalPackage(serviceData, packageToInstall.trim())
            if (res && (res as any).success) {
                toast.success(t('node_service.install_success'))
                setIsInstallDialogOpen(false)
                setPackageToInstall('')
                // 重新加载全局包列表
                await loadGlobalPackages()
            } else {
                toast.error(t('node_service.install_failed', { message: (res as any).message || t('common.unknown_error') }))
            }
        } catch (error) {
            console.error('安装全局包异常:', error)
            toast.error(t('node_service.install_failed_generic'))
        } finally {
            setIsInstalling(false)
        }
    }

    const saveSettings = useCallback(async (values: NodeSettings): Promise<boolean> => {
        const saved = lastSavedRef.current
        const nextSaved = { ...saved }
        let ok = true

        if (values.registry !== saved.registry) {
            const res = await setNpmRegistry(selectedEnvironmentId, serviceData, values.registry)
            if (res && (res as any).success) {
                nextSaved.registry = values.registry
            } else {
                ok = false
                toast.error(t('node_service.registry_set_failed'))
            }
        }

        if (values.prefix !== saved.prefix) {
            const res = await setConfigPrefix(selectedEnvironmentId, serviceData, values.prefix)
            if (res && (res as any).success) {
                nextSaved.prefix = values.prefix
            } else {
                ok = false
                toast.error(t('node_service.prefix_set_failed'))
            }
        }

        if (values.pnpmHome !== saved.pnpmHome) {
            const res = await setPnpmHome(selectedEnvironmentId, serviceData, values.pnpmHome)
            if (res && (res as any).success) {
                nextSaved.pnpmHome = values.pnpmHome
            } else {
                ok = false
                toast.error(t('node_service.pnpm_home_set_failed'))
            }
        }

        const changed = nextSaved.registry !== saved.registry
            || nextSaved.prefix !== saved.prefix
            || nextSaved.pnpmHome !== saved.pnpmHome

        if (changed) {
            lastSavedRef.current = nextSaved
            await updateServiceData({
                environmentId: selectedEnvironmentId,
                serviceId: serviceData.id,
                updates: {
                    metadata: {
                        ...(serviceData.metadata || {}),
                        NPM_CONFIG_REGISTRY: nextSaved.registry,
                        NPM_CONFIG_PREFIX: nextSaved.prefix,
                        PNPM_HOME: nextSaved.pnpmHome,
                    },
                },
                serviceDatas: selectedServiceDatas,
            })
        }

        return ok && changed
    }, [selectedEnvironmentId, serviceData, selectedServiceDatas, setNpmRegistry, setConfigPrefix, setPnpmHome, updateServiceData, t])

    // 防抖 600ms + 串行保存：连续输入只会落盘一次，保存期间的新输入会在完成后补发
    const { schedule, flush, isSaving, justSaved } = useAutoSave<NodeSettings>(saveSettings, 600)

    /** 输入时更新本地状态，并安排一次防抖保存 */
    const scheduleSettings = (patch: Partial<NodeSettings>) => {
        valuesRef.current = { ...valuesRef.current, ...patch }
        schedule(valuesRef.current)
    }

    /** 快捷选项：填入后立即保存，不等防抖 */
    const applyQuickRegistry = (url: string) => {
        setRegistry(url)
        valuesRef.current = { ...valuesRef.current, registry: url }
        schedule(valuesRef.current)
        flush()
    }

    /** 打开系统文件夹选择框，选中后立即保存 */
    const selectDirectory = async (field: 'prefix' | 'pnpmHome') => {
        const current = field === 'prefix' ? prefix : pnpmHome
        try {
            const result = await selectFolder({
                title: t('node_service.select_folder'),
                defaultPath: current || undefined,
            })
            const selected = result?.data?.path as string | undefined
            if (!result?.success || !selected) return
            if (field === 'prefix') {
                setPrefix(selected)
                scheduleSettings({ prefix: selected })
            } else {
                setPnpmHomeState(selected)
                scheduleSettings({ pnpmHome: selected })
            }
            flush()
        } catch (error) {
            console.error('选择文件夹失败:', error)
            toast.error(t('node_service.select_folder_failed'))
        }
    }

    const versionNum = parseInt(serviceData.version.replace('v', '').split('.')[0]);
    const showLegacyMacWarning = !isNaN(versionNum) && versionNum <= 14 && navigator.userAgent.includes("Mac");

    return (<>
        <div className="w-full p-3 space-y-3">
            {conflictManagers.length > 0 && (
                <Alert variant="destructive" className="bg-danger/10 dark:bg-danger/10 border-danger/30 dark:border-danger/20">
                    <AlertTriangle className="h-4 w-4 text-danger dark:text-danger" />
                    <AlertTitle className="text-danger dark:text-danger text-xs font-semibold flex items-center gap-2">
                        {t('node_service.conflict_manager_title', { defaultValue: '检测到版本管理器冲突' })}
                    </AlertTitle>
                    <AlertDescription className="text-danger dark:text-danger/90 text-xs mt-1.5">
                        <p>
                            {t('node_service.conflict_manager_desc', {
                                managers: conflictManagers.join(', '),
                                defaultValue: `检测到系统中存在以下 Node.js 版本管理器: ${conflictManagers.join(', ')}。这些工具可能会与当前应用冲突，导致功能异常。`
                            })}
                        </p>
                    </AlertDescription>
                </Alert>
            )}

            {showLegacyMacWarning && (
                <Alert className="bg-warning/10 dark:bg-warning/10 border-warning/30 dark:border-warning/20">
                    <AlertTitle className="text-warning dark:text-warning text-xs font-semibold flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-warning dark:text-warning" />
                        {t('node_service.macos_silicon_warning_title')}
                    </AlertTitle>
                    <AlertDescription className="text-warning dark:text-warning/90 text-xs mt-1.5 space-y-2">
                        <p>
                            {t('node_service.macos_silicon_warning_desc_1')}
                        </p>
                        <p>
                            {t('node_service.macos_silicon_warning_desc_2')}
                        </p>
                    </AlertDescription>
                </Alert>
            )}

            <div className="w-full p-3 space-y-3 rounded-xl border border-divider bg-content1">
                {/* 自动保存状态：保存中 / 刚保存成功 */}
                <div className="flex items-center justify-end h-4 -mb-2">
                    {isSaving ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {t('node_service.saving')}
                        </span>
                    ) : justSaved ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Check className="h-3 w-3" />
                            {t('node_service.saved')}
                        </span>
                    ) : null}
                </div>

                {/* Registry Configuration */}
                <div>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                    {t('node_service.registry_url')}
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    <div>{t('node_service.registry_current')}</div>
                                    <div>{t('node_service.registry_set')}</div>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <p className="text-[10px] text-muted-foreground dark:text-muted-foreground mt-1 mb-2">
                        {t('node_service.registry_tooltip')}
                    </p>
                    <div className="flex items-center space-x-2">
                        <Input
                            value={registry}
                            onChange={(e) => {
                                setRegistry(e.target.value)
                                scheduleSettings({ registry: e.target.value })
                            }}
                            onBlur={() => flush()}
                            onKeyDown={(e) => { if (e.key === 'Enter') flush() }}
                            placeholder={t('node_service.registry_url')}
                            disabled={!isServiceDataActive}
                            className="flex-1 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                        />
                    </div>

                    {/* Quick Registry Options */}
                    <div className="flex flex-wrap gap-2 items-center mt-2">
                        <Label className="block text-[10px] text-muted-foreground uppercase tracking-wider">{t('node_service.quick_set')}</Label>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => applyQuickRegistry('https://registry.npmjs.org/')}
                            disabled={!isServiceDataActive}
                            className="h-6 text-[10px] px-2 bg-content1 dark:bg-content1/40 border-divider"
                        >
                            {t('node_service.official')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => applyQuickRegistry('https://registry.npmmirror.com/')}
                            disabled={!isServiceDataActive}
                            className="h-6 text-[10px] px-2 bg-content1 dark:bg-content1/40 border-divider"
                        >
                            {t('node_service.taobao')}
                        </Button>
                    </div>
                </div>

                {/* Prefix Configuration */}
                <div>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-xs font-medium text-foreground">
                                    {t('node_service.config_prefix')}
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    <div>{t('node_service.prefix_current')}</div>
                                    <div>{t('node_service.prefix_set')}</div>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <p className="text-[10px] text-muted-foreground dark:text-muted-foreground mt-1 mb-2">
                        {t('node_service.prefix_tooltip')}
                    </p>
                    <div className="flex items-center space-x-2">
                        <div className="relative flex-1 min-w-0">
                            <Input
                                value={prefix}
                                onChange={(e) => {
                                    setPrefix(e.target.value)
                                    scheduleSettings({ prefix: e.target.value })
                                }}
                                onBlur={() => flush()}
                                onKeyDown={(e) => { if (e.key === 'Enter') flush() }}
                                placeholder={t('node_service.prefix_placeholder')}
                                disabled={!isServiceDataActive}
                                className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider pr-8"
                            />
                            <button
                                type="button"
                                onClick={() => selectDirectory('prefix')}
                                disabled={!isServiceDataActive}
                                aria-label={t('node_service.select_folder')}
                                title={t('node_service.select_folder')}
                                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50"
                            >
                                <FolderOpen className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* PNPM_HOME Configuration */}
                <div>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-xs font-medium text-foreground">
                                    PNPM_HOME
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    <div>{t('node_service.pnpm_home_current')}</div>
                                    <div>{t('node_service.pnpm_home_set')}</div>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <p className="text-[10px] text-muted-foreground dark:text-muted-foreground mt-1 mb-2">
                        {t('node_service.pnpm_home_tooltip')}
                    </p>
                    <div className="flex items-center space-x-2">
                        <div className="relative flex-1 min-w-0">
                            <Input
                                value={pnpmHome}
                                onChange={(e) => {
                                    setPnpmHomeState(e.target.value)
                                    scheduleSettings({ pnpmHome: e.target.value })
                                }}
                                onBlur={() => flush()}
                                onKeyDown={(e) => { if (e.key === 'Enter') flush() }}
                                placeholder={t('node_service.pnpm_home_placeholder')}
                                disabled={!isServiceDataActive}
                                className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider pr-8"
                            />
                            <button
                                type="button"
                                onClick={() => selectDirectory('pnpmHome')}
                                disabled={!isServiceDataActive}
                                aria-label={t('node_service.select_folder')}
                                title={t('node_service.select_folder')}
                                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50"
                            >
                                <FolderOpen className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Global npm Packages */}
            <div className="w-full p-3 rounded-xl border border-divider bg-content1">
                <div className="flex items-center justify-between mb-1">
                    <div>
                        <div className="flex items-center gap-2">
                            {/* <Package className="h-4 w-4 text-muted-foreground dark:text-muted-foreground" /> */}
                            <Label className="text-sm font-semibold text-foreground">
                                {t('node_service.global_packages')}
                            </Label>
                            {isServiceDataActive && (
                                <span className="text-[10px] text-muted-foreground dark:text-muted-foreground">
                                    ({globalPackages.length})
                                </span>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground dark:text-muted-foreground mt-1">
                            {t('node_service.global_packages_tooltip')}
                        </p>
                    </div>
                    {isServiceDataActive && (
                        <div className="flex items-center gap-1">
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={loadGlobalPackages}
                                disabled={isLoadingPackages}
                                aria-label={t('common.refresh')}
                                title={t('common.refresh')}
                                className="h-6 px-2 text-[10px]"
                            >
                                <RefreshCw className={`h-3 w-3 ${isLoadingPackages ? 'animate-spin' : ''}`} />
                            </Button>

                            <Dialog open={isInstallDialogOpen} onOpenChange={setIsInstallDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={isLoadingPackages}
                                        aria-label={t('node_service.install_global_package')}
                                        title={t('node_service.install_global_package')}
                                        className="h-6 px-2 text-[10px]"
                                    >
                                        <Plus className="h-3 w-3" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>{t('node_service.install_global_package')}</DialogTitle>
                                        <DialogDescription>
                                            {t('node_service.install_global_package_desc')}
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="flex items-center space-x-2 py-4">
                                        <Input
                                            value={packageToInstall}
                                            onChange={(e) => setPackageToInstall(e.target.value)}
                                            placeholder={t('node_service.package_placeholder')}
                                            disabled={isInstalling}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !isInstalling) {
                                                    handleInstallPackage()
                                                }
                                            }}
                                            className="flex-1"
                                        />
                                    </div>
                                    <DialogFooter>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setIsInstallDialogOpen(false)}
                                            disabled={isInstalling}
                                        >
                                            {t('node_service.cancel')}
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={handleInstallPackage}
                                            disabled={isInstalling}
                                        >
                                            {isInstalling ? t('node_service.installing') : t('node_service.install')}
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}
                </div>

                {!isServiceDataActive ? (
                    <div className="text-center py-6 text-muted-foreground bg-content1 rounded-lg border border-dashed border-divider">
                        <Package className="h-6 w-6 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">{t('node_service.service_inactive')}</p>
                        <p className="text-xs">{t('node_service.activate_to_view_packages')}</p>
                    </div>
                ) : (
                    isLoadingPackages ? (
                        <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                            {t('node_service.loading_packages')}
                        </div>
                    ) : globalPackages.length === 0 ? (
                        <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                            {t('node_service.no_packages')}
                        </div>
                    ) : (
                        <div className="max-h-60 overflow-y-auto">
                            <div className="flex flex-wrap gap-2 p-1">
                                {globalPackages.map((pkg, index) => (
                                    <Badge
                                        key={index}
                                        variant="outline"
                                        className="font-mono font-normal cursor-pointer"
                                        onClick={() => {
                                            navigator.clipboard.writeText(pkg.name)
                                            toast.success(t('common.copied'))
                                        }}
                                    >
                                        {pkg.name}
                                        {/* <span className="ml-1 opacity-50">v{pkg.version}</span> */}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )
                )}
            </div>

        </div>
    </>)
}
