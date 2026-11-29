import { useCallback, useEffect, useRef, useState } from 'react'
import { ServiceData, ServiceDataStatus } from '@/types/index'
import { useCustomService } from '@/hooks/services/custom'
import { useAutoSave } from '@/hooks/useAutoSave'
import { ipcExecuteCustomServiceAlias } from '@/ipc/services/custom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Plus, Play, Info } from 'lucide-react'
import { toast } from 'sonner'
import { Trans, useTranslation } from 'react-i18next'
import { RowDelete, SaveStatus } from './ConfigRowParts'

interface AliasItem {
    key: string
    value: string
}

interface AliasesConfigViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
    status: ServiceDataStatus
}

export function AliasesConfigView({
    selectedEnvironmentId,
    serviceData,
    status,
}: AliasesConfigViewProps) {
    const { t } = useTranslation()
    const { updateCustomServiceAliases, applyServiceMetadata } = useCustomService()
    const [aliases, setAliases] = useState<AliasItem[]>([])
    const isServiceDataActive = status === ServiceDataStatus.Active
    const isWindows = typeof navigator !== 'undefined' && navigator.platform.includes('Win')

    // 最后一次成功落盘的值：既作后端差分的旧值，也用于识别 store 回显（避免冲掉正在编辑的行）
    const lastSavedRef = useRef<Record<string, string>>({})

    const toStored = useCallback((items: AliasItem[]) => {
        return items
            .filter(item => item.key.trim() !== '' && item.value.trim() !== '')
            .reduce((acc, item) => {
                acc[item.key.trim()] = item.value.trim()
                return acc
            }, {} as Record<string, string>)
    }, [])

    useEffect(() => {
        const fromMetadata = (serviceData.metadata?.aliases || {}) as Record<string, string>
        if (JSON.stringify(toStored(Object.entries(fromMetadata).map(([key, value]) => ({ key, value: String(value) }))))
            === JSON.stringify(lastSavedRef.current)) return
        lastSavedRef.current = fromMetadata
        setAliases(Object.entries(fromMetadata).map(([key, value]) => ({ key, value: String(value) })))
    }, [serviceData, toStored])

    const save = useCallback(async (next: AliasItem[]) => {
        const valid = toStored(next)
        const res = await updateCustomServiceAliases(
            selectedEnvironmentId, serviceData, valid, lastSavedRef.current
        )
        if (!res || !res.success) {
            toast.error(t('custom_service.save_alias_failed', { message: res?.message || t('common.unknown_error') }))
            return false
        }
        const applyRes = await applyServiceMetadata(selectedEnvironmentId, serviceData.id, {
            ...(serviceData.metadata || {}),
            aliases: valid,
        })
        if (!applyRes || !applyRes.success) {
            toast.error(t('custom_service.save_local_failed'))
            return false
        }
        lastSavedRef.current = valid
        return true
    }, [selectedEnvironmentId, serviceData, applyServiceMetadata, updateCustomServiceAliases, toStored, t])

    const { schedule, isSaving, justSaved } = useAutoSave(save)

    const addAlias = () => setAliases(prev => [...prev, { key: '', value: '' }])

    const commit = (next: AliasItem[]) => {
        setAliases(next)
        schedule(next)
    }

    const updateAliasKey = (index: number, key: string) => {
        commit(aliases.map((item, i) => (i === index ? { ...item, key } : item)))
    }

    const updateAliasValue = (index: number, value: string) => {
        commit(aliases.map((item, i) => (i === index ? { ...item, value } : item)))
    }

    const removeAlias = (index: number) => {
        commit(aliases.filter((_, i) => i !== index))
    }

    // 执行 Alias 命令
    const executeAlias = async (alias: AliasItem) => {
        if (!alias.key || !alias.value) {
            toast.error(t('custom_service.alias_empty_error'))
            return
        }

        try {
            toast.info(t('custom_service.executing_cmd', { cmd: alias.value }))

            const result = await ipcExecuteCustomServiceAlias(alias.key, alias.value)

            if (result.success) {
                const data = result.data as { stdout?: string; stderr?: string; exitCode?: number }
                toast.success(t('custom_service.cmd_success', { alias: alias.key }), {
                    description: data.stdout ? data.stdout.substring(0, 200) : t('custom_service.cmd_done')
                })
            } else {
                const data = result.data as { stdout?: string; stderr?: string; exitCode?: number }
                toast.error(t('custom_service.cmd_failed', { alias: alias.key }), {
                    description: data?.stderr || result.message || t('common.unknown_error')
                })
            }
        } catch (error) {
            console.error('执行命令失败:', error)
            toast.error(t('custom_service.cmd_error'), {
                description: String(error)
            })
        }
    }

    return (
        <div className="p-3 rounded-xl border border-divider bg-content1">
            <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                    {t('custom_service.alias_config_label')}
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    {isWindows ? (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.alias_windows_view"
                                                    components={[<code key="view" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.alias_windows_set"
                                                    components={[<code key="set" />]}
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.alias_unix_view"
                                                    components={[<code key="view" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.alias_unix_set"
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
                        {t('custom_service.alias_config_desc')}
                    </p>
                </div>
                <SaveStatus isSaving={isSaving} justSaved={justSaved} />
            </div>

            <div className="space-y-3">
                {aliases.map((item, index) => (
                    <div key={index} className="group flex items-center gap-2">
                        <Input
                            value={item.key}
                            onChange={(e) => updateAliasKey(index, e.target.value)}
                            placeholder={t('custom_service.alias_placeholder_key')}
                            className="w-1/3 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            disabled={!isServiceDataActive}
                        />
                        <span className="text-muted-foreground shrink-0">=</span>
                        <div className="relative flex-1 min-w-0">
                            <Input
                                value={item.value}
                                onChange={(e) => updateAliasValue(index, e.target.value)}
                                placeholder={t('custom_service.alias_placeholder_value')}
                                className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider pr-8 input-row-delete"
                                disabled={!isServiceDataActive}
                            />
                            {isServiceDataActive && (
                                <RowDelete onDelete={() => removeAlias(index)} />
                            )}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => executeAlias(item)}
                            disabled={!isServiceDataActive || !item.key || !item.value}
                            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-success dark:hover:text-success"
                            aria-label={t('custom_service.execute_cmd_title')}
                            title={t('custom_service.execute_cmd_title')}
                        >
                            <Play className="h-4 w-4" />
                        </Button>
                    </div>
                ))}

                {/* 添加按钮作为列表的最后一项，铺满整行 */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={addAlias}
                    disabled={!isServiceDataActive}
                    className="w-full h-8 justify-start gap-1.5 text-xs border-dashed text-muted-foreground hover:text-foreground hover:border-default"
                >
                    <Plus className="h-3.5 w-3.5" />
                    {t('custom_service.add_alias')}
                </Button>
            </div>
        </div>
    )
}
