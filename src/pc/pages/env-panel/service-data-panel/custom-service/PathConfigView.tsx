import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { ServiceData, ServiceDataStatus } from '@/types/index'
import { Plus, Info } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCustomService } from '@/hooks/services/custom'
import { useAutoSave } from '@/hooks/useAutoSave'
import { toast } from 'sonner'
import { Trans, useTranslation } from 'react-i18next'
import { RowDelete, SaveStatus } from './ConfigRowParts'

interface PathConfigViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
    status: ServiceDataStatus
}

export function PathConfigView({
    selectedEnvironmentId,
    serviceData,
    status,
}: PathConfigViewProps) {
    const { t } = useTranslation()
    const { updateCustomServicePaths, applyServiceMetadata } = useCustomService()
    const [paths, setPaths] = useState<string[]>([])
    const isServiceDataActive = status === ServiceDataStatus.Active
    const isWindows = typeof navigator !== 'undefined' && navigator.platform.includes('Win')

    // 最后一次成功落盘的值。
    // 1) 作为后端差分的「旧值」——后端是先删旧再加新，用 store 里的值当旧值可能漏删；
    // 2) 用来识别 store 回显：保存后 metadata 会更新，不能拿它覆盖用户正在编辑的行
    //    （例如刚点「添加路径」还没输入的空行）。
    const lastSavedRef = useRef<string[]>([])

    const toStored = useCallback((list: string[]) => list.filter(p => p.trim() !== ''), [])

    useEffect(() => {
        const fromMetadata = Array.isArray(serviceData.metadata?.paths)
            ? (serviceData.metadata?.paths as string[])
            : []
        if (JSON.stringify(toStored(fromMetadata)) === JSON.stringify(toStored(lastSavedRef.current))) return
        lastSavedRef.current = fromMetadata
        setPaths(fromMetadata)
    }, [serviceData, toStored])

    const save = useCallback(async (next: string[]) => {
        const valid = toStored(next)
        const res = await updateCustomServicePaths(
            selectedEnvironmentId, serviceData, valid, toStored(lastSavedRef.current)
        )
        if (!res || !res.success) {
            toast.error(t('custom_service.save_path_failed', { message: res?.message || t('common.unknown_error') }))
            return false
        }
        const applyRes = await applyServiceMetadata(selectedEnvironmentId, serviceData.id, {
            ...(serviceData.metadata || {}),
            paths: valid,
        })
        if (!applyRes || !applyRes.success) {
            toast.error(t('custom_service.save_local_failed'))
            return false
        }
        lastSavedRef.current = valid
        return true
    }, [selectedEnvironmentId, serviceData, applyServiceMetadata, updateCustomServicePaths, toStored, t])

    const { schedule, isSaving, justSaved } = useAutoSave(save)

    const addPath = () => setPaths(prev => [...prev, ''])

    const updatePath = (index: number, value: string) => {
        const next = paths.map((item, i) => (i === index ? value : item))
        setPaths(next)
        schedule(next)
    }

    const removePath = (index: number) => {
        const next = paths.filter((_, i) => i !== index)
        setPaths(next)
        schedule(next)
    }

    return (
        <div className="p-3 rounded-xl border border-divider bg-content1">
            <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                    {t('custom_service.path_config_label')}
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    {isWindows ? (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.path_windows_view"
                                                    components={[<code key="cmd" />, <code key="pwsh" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.path_windows_set"
                                                    components={[<code key="setx" />]}
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.path_unix_view"
                                                    components={[<code key="view" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.path_unix_set"
                                                    components={[<code key="set" />]}
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                        {t('custom_service.path_config_desc')}
                    </p>
                </div>
                <SaveStatus isSaving={isSaving} justSaved={justSaved} />
            </div>

            <div className="space-y-2">
                {paths.map((path, index) => (
                    <div key={index} className="group relative flex items-center">
                        <Input
                            value={path}
                            onChange={(e) => updatePath(index, e.target.value)}
                            placeholder="/usr/local/bin"
                            className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider pr-8 input-row-delete"
                            disabled={!isServiceDataActive}
                        />
                        {isServiceDataActive && (
                            <RowDelete onDelete={() => removePath(index)} />
                        )}
                    </div>
                ))}

                {/* 添加按钮作为列表的最后一项，铺满整行 */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={addPath}
                    disabled={!isServiceDataActive}
                    className="w-full h-8 justify-start gap-1.5 text-xs border-dashed text-muted-foreground hover:text-foreground hover:border-default"
                >
                    <Plus className="h-3.5 w-3.5" />
                    {t('custom_service.add_path')}
                </Button>
            </div>
        </div>
    )
}
