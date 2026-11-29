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

interface EnvironmentVariable {
    key: string
    value: string
}

interface EnvironmentVariablesViewProps {
    selectedEnvironmentId: string
    serviceData: ServiceData
    status: ServiceDataStatus
}

export function EnvironmentVariablesView({
    selectedEnvironmentId,
    serviceData,
    status,
}: EnvironmentVariablesViewProps) {
    const { t } = useTranslation()
    const { updateCustomServiceEnvVars, applyServiceMetadata } = useCustomService()
    const [envVars, setEnvVars] = useState<EnvironmentVariable[]>([])
    const isServiceDataActive = status === ServiceDataStatus.Active
    const isWindows = typeof navigator !== 'undefined' && navigator.platform.includes('Win')

    // 最后一次成功落盘的值：既作后端差分的旧值，也用于识别 store 回显（避免冲掉正在编辑的行）
    const lastSavedRef = useRef<Record<string, string>>({})

    const toStored = useCallback((items: EnvironmentVariable[]) => {
        return items
            .filter(item => item.key.trim() !== '' && item.value.trim() !== '')
            .reduce((acc, item) => {
                acc[item.key.trim()] = item.value.trim()
                return acc
            }, {} as Record<string, string>)
    }, [])

    useEffect(() => {
        const fromMetadata = (serviceData.metadata?.envVars || {}) as Record<string, string>
        if (JSON.stringify(toStored(Object.entries(fromMetadata).map(([key, value]) => ({ key, value: String(value) }))))
            === JSON.stringify(lastSavedRef.current)) return
        lastSavedRef.current = fromMetadata
        setEnvVars(Object.entries(fromMetadata).map(([key, value]) => ({ key, value: String(value) })))
    }, [serviceData, toStored])

    const save = useCallback(async (next: EnvironmentVariable[]) => {
        const valid = toStored(next)
        const res = await updateCustomServiceEnvVars(
            selectedEnvironmentId, serviceData, valid, lastSavedRef.current
        )
        if (!res || !res.success) {
            toast.error(t('custom_service.save_env_var_failed', { message: res?.message || t('common.unknown_error') }))
            return false
        }
        const applyRes = await applyServiceMetadata(selectedEnvironmentId, serviceData.id, {
            ...(serviceData.metadata || {}),
            envVars: valid,
        })
        if (!applyRes || !applyRes.success) {
            toast.error(t('custom_service.save_local_failed'))
            return false
        }
        lastSavedRef.current = valid
        return true
    }, [selectedEnvironmentId, serviceData, applyServiceMetadata, updateCustomServiceEnvVars, toStored, t])

    const { schedule, isSaving, justSaved } = useAutoSave(save)

    const addEnvVar = () => setEnvVars(prev => [...prev, { key: '', value: '' }])

    const commit = (next: EnvironmentVariable[]) => {
        setEnvVars(next)
        schedule(next)
    }

    const updateEnvVarKey = (index: number, key: string) => {
        commit(envVars.map((item, i) => (i === index ? { ...item, key } : item)))
    }

    const updateEnvVarValue = (index: number, value: string) => {
        commit(envVars.map((item, i) => (i === index ? { ...item, value } : item)))
    }

    const removeEnvVar = (index: number) => {
        commit(envVars.filter((_, i) => i !== index))
    }

    return (
        <div className="p-3 rounded-xl border border-divider bg-content1">
            <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Label className="cursor-help flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                    {t('custom_service.env_var_config_label')}
                                    <Info className="h-3 w-3 text-muted-foreground" />
                                </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="text-xs space-y-1">
                                    {isWindows ? (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.env_windows_view"
                                                    components={[<code key="cmd" />, <code key="pwsh" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.env_windows_set"
                                                    components={[<code key="setx" />, <code key="pwshset" />]}
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.env_unix_view"
                                                    components={[<code key="view" />]}
                                                />
                                            </div>
                                            <div>
                                                <Trans
                                                    i18nKey="custom_service.env_unix_set"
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
                        {t('custom_service.env_var_config_desc')}
                    </p>
                </div>
                <SaveStatus isSaving={isSaving} justSaved={justSaved} />
            </div>

            <div className="space-y-3">
                {envVars.map((envVar, index) => (
                    <div key={index} className="group flex items-center gap-2">
                        <Input
                            value={envVar.key}
                            onChange={(e) => updateEnvVarKey(index, e.target.value)}
                            placeholder={t('custom_service.env_var_key_placeholder')}
                            className="w-1/3 h-8 text-xs bg-content1 dark:bg-content1/40 border-divider"
                            disabled={!isServiceDataActive}
                        />
                        <span className="text-muted-foreground shrink-0">=</span>
                        <div className="relative flex-1 min-w-0">
                            <Input
                                value={envVar.value}
                                onChange={(e) => updateEnvVarValue(index, e.target.value)}
                                placeholder={t('custom_service.env_var_value_placeholder')}
                                className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider pr-8 input-row-delete"
                                disabled={!isServiceDataActive}
                            />
                            {isServiceDataActive && (
                                <RowDelete onDelete={() => removeEnvVar(index)} />
                            )}
                        </div>
                    </div>
                ))}

                {/* 添加按钮作为列表的最后一项，铺满整行 */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={addEnvVar}
                    disabled={!isServiceDataActive}
                    className="w-full h-8 justify-start gap-1.5 text-xs border-dashed text-muted-foreground hover:text-foreground hover:border-default"
                >
                    <Plus className="h-3.5 w-3.5" />
                    {t('custom_service.add_env_var')}
                </Button>
            </div>
        </div>
    )
}
