import { useCallback, useEffect, useRef, useState } from 'react'
import { ServiceData, ServiceDataStatus } from '@/types/index'
import { useCustomService } from '@/hooks/services/custom'
import { useAutoSave } from '@/hooks/useAutoSave'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import { Code2, FolderOpen, Terminal, ChevronDown } from 'lucide-react'
import { ipcOpenProjectInVSCode, ipcOpenFolderInFinder, ipcOpenTerminalInFolder } from '@/ipc/services/custom'
import { useTranslation } from 'react-i18next'
import { SaveStatus } from './ConfigRowParts'

interface ProjectDirectoryViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
    status: ServiceDataStatus
}

interface ChdirState {
    enabled: boolean
    path: string
}

export function ProjectDirectoryView({ selectedEnvironmentId, serviceData, status }: ProjectDirectoryViewProps) {
    const { t } = useTranslation()
    const { updateCustomServiceChdir, applyServiceMetadata } = useCustomService()
    const [path, setPath] = useState('')
    const [enabled, setEnabled] = useState(false)
    const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
    const isServiceDataActive = status === ServiceDataStatus.Active

    // 与后端 custom_commands.rs 中实际调用的命令保持一致，用于 tooltip 提示
    const isWindows = typeof navigator !== 'undefined' && navigator.userAgent.includes('Windows')
    const isMac = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac')
    const vscodeCommand = isMac ? 'open -a "Visual Studio Code"' : 'code'
    const folderCommand = isWindows ? 'explorer' : isMac ? 'open' : 'xdg-open'
    const terminalCommand = isWindows
        ? 'start cmd /K "cd /d <path>"'
        : isMac
            ? 'osascript → Terminal.app'
            : 'x-terminal-emulator -e bash'

    // 最后一次成功落盘的状态：作后端差分的旧值，也用于识别 store 回显
    const lastSavedRef = useRef<ChdirState>({ enabled: false, path: '' })

    const serialize = (state: ChdirState) =>
        JSON.stringify({ enabled: state.enabled, path: state.path.trim() })

    // 从 metadata 加载配置
    useEffect(() => {
        const fromMetadata: ChdirState = {
            path: (serviceData.metadata?.autoChdirPath as string) || '',
            // autoChdirEnabled 未设置时默认为 false
            enabled: serviceData.metadata?.autoChdirEnabled === true,
        }
        if (serialize(fromMetadata) === serialize(lastSavedRef.current)) return
        lastSavedRef.current = fromMetadata
        setPath(fromMetadata.path)
        setEnabled(fromMetadata.enabled)
    }, [serviceData])

    const save = useCallback(async (next: ChdirState) => {
        const newPath = next.path.trim()
        const prev = lastSavedRef.current
        const oldChdir = prev.enabled && prev.path.trim() ? prev.path.trim() : null
        const newChdir = next.enabled && newPath ? newPath : null

        const res = await updateCustomServiceChdir(
            selectedEnvironmentId, serviceData, oldChdir, newChdir
        )
        if (!res || !res.success) {
            toast.error(t('custom_service.save_dir_failed', { message: res?.message || t('common.unknown_error') }))
            return false
        }

        const applyRes = await applyServiceMetadata(selectedEnvironmentId, serviceData.id, {
            ...(serviceData.metadata || {}),
            autoChdirEnabled: next.enabled,
            autoChdirPath: newPath,
        })
        if (!applyRes || !applyRes.success) {
            toast.error(t('custom_service.save_local_failed'))
            return false
        }

        lastSavedRef.current = { enabled: next.enabled, path: newPath }
        return true
    }, [selectedEnvironmentId, serviceData, applyServiceMetadata, updateCustomServiceChdir, t])

    const { schedule, flush, isSaving, justSaved } = useAutoSave(save)

    // 路径改动后延迟生效
    const handlePathChange = (value: string) => {
        setPath(value)
        schedule({ enabled, path: value })
    }

    // 开关是明确的动作，立即生效
    const handleToggle = (nextEnabled: boolean) => {
        setEnabled(nextEnabled)
        schedule({ enabled: nextEnabled, path })
        flush()
    }

    // 打开 VSCode
    const handleOpenVSCode = async () => {
        const currentPath = path.trim()
        if (!currentPath) {
            toast.error(t('custom_service.project_dir_required'))
            return
        }
        try {
            await ipcOpenProjectInVSCode(currentPath, selectedEnvironmentId)
            toast.success(t('custom_service.opening_vscode'))
        } catch (error) {
            toast.error(t('custom_service.open_vscode_failed'))
        }
    }

    // 打开文件夹
    const handleOpenFolder = async () => {
        const currentPath = path.trim()
        if (!currentPath) {
            toast.error(t('custom_service.project_dir_required'))
            return
        }
        try {
            await ipcOpenFolderInFinder(currentPath)
            toast.success(t('custom_service.opening_folder'))
        } catch (error) {
            toast.error(t('custom_service.open_folder_failed'))
        }
    }

    // 打开终端
    const handleOpenTerminal = async () => {
        const currentPath = path.trim()
        if (!currentPath) {
            toast.error(t('custom_service.project_dir_required'))
            return
        }
        try {
            await ipcOpenTerminalInFolder(currentPath)
            toast.success(t('custom_service.opening_terminal'))
        } catch (error) {
            toast.error(t('custom_service.open_terminal_failed'))
        }
    }

    return (
        <TooltipProvider delayDuration={0}>
            <div className="p-3 rounded-xl border border-divider bg-content1">
                {/* 项目目录标题 */}
                <div className="flex items-start justify-between gap-2 mb-2">
                    <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        {t('custom_service.project_dir_label')}
                    </Label>
                    <SaveStatus isSaving={isSaving} justSaved={justSaved} />
                </div>
                <p className="text-[10px] text-muted-foreground mb-3">
                    {t('custom_service.project_dir_desc')}
                </p>

                {/* 输入框：改动后自动生效，回车立即生效 */}
                <div className="mb-3">
                    <Input
                        value={path}
                        onChange={(e) => handlePathChange(e.target.value)}
                        placeholder="/path/to/project"
                        className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                        disabled={!isServiceDataActive}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') flush()
                        }}
                    />
                </div>

                {/* 快速打开按钮组：名称 + 图标，hover 立即提示实际执行的命令 */}
                <div className="flex flex-wrap items-center gap-2 mb-3">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleOpenVSCode}
                                disabled={!path.trim() || !isServiceDataActive}
                                aria-label={t('custom_service.open_vscode_title')}
                                title={t('custom_service.open_vscode_title')}
                                className="h-8 px-2 gap-1.5 text-xs"
                            >
                                <Code2 className="h-4 w-4" />
                                <span>{t('custom_service.open_vscode_short')}</span>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-xs">{t('custom_service.open_with_command', { command: vscodeCommand })}</p>
                        </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleOpenFolder}
                                disabled={!path.trim() || !isServiceDataActive}
                                aria-label={t('custom_service.open_folder_title')}
                                title={t('custom_service.open_folder_title')}
                                className="h-8 px-2 gap-1.5 text-xs"
                            >
                                <FolderOpen className="h-4 w-4" />
                                <span>{t('custom_service.open_folder_short')}</span>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-xs">{t('custom_service.open_with_command', { command: folderCommand })}</p>
                        </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleOpenTerminal}
                                disabled={!path.trim() || !isServiceDataActive}
                                aria-label={t('custom_service.open_terminal_title')}
                                title={t('custom_service.open_terminal_title')}
                                className="h-8 px-2 gap-1.5 text-xs"
                            >
                                <Terminal className="h-4 w-4" />
                                <span>{t('custom_service.open_terminal_short')}</span>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-xs">{t('custom_service.open_with_command', { command: terminalCommand })}</p>
                        </TooltipContent>
                    </Tooltip>
                </div>

                {/* 高级选项 - 自动跳转终端 */}
                <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
                    <CollapsibleTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground w-full justify-start"
                        >
                            <ChevronDown className={`h-3 w-3 mr-1.5 transition-transform ${isAdvancedOpen ? 'rotate-180' : ''}`} />
                            {t('custom_service.advanced_options')}
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2 pt-2 border-t border-divider">
                        <div className="flex items-center justify-between">
                            <div>
                                <Label className="text-xs font-medium text-foreground">
                                    {t('custom_service.auto_chdir_label')}
                                </Label>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                    {t('custom_service.auto_chdir_desc')}
                                </p>
                            </div>
                            <Switch
                                checked={enabled}
                                onCheckedChange={handleToggle}
                                disabled={!isServiceDataActive}
                            />
                        </div>
                    </CollapsibleContent>
                </Collapsible>
            </div>
        </TooltipProvider>
    )
}
