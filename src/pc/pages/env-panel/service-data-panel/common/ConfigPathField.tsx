import { useState } from 'react'
import { FolderOpen, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { ServiceData } from '@/types/index'
import { ipcOpenFileDialog } from '@/ipc/file-operations'
import { useEnvironmentServiceData } from '@/hooks/env-serv-data'

interface ConfigPathFieldProps {
    /** 配置路径写在 serviceData.metadata 的哪个键上，例如 MYSQL_CONFIG */
    metadataKey: string
    value: string
    placeholder: string
    serviceData: ServiceData
    environmentId: string
    /** 配置解析失败时标红描边（MongoDB 用） */
    invalid?: boolean
    /** 写回 store 之后回调，供调用方重新加载解析结果 */
    onSelected?: (updated: ServiceData | null) => void
}

/**
 * 配置文件路径：只读展示 + 内嵌「选择文件」按钮。
 *
 * 和服务器面板（nginx / apache）一致：点击按钮打开系统文件选择框，
 * 选中后直接把路径写进 metadata，不需要额外的保存按钮、也没有单独的编辑态。
 */
export function ConfigPathField({
    metadataKey,
    value,
    placeholder,
    serviceData,
    environmentId,
    invalid,
    onSelected,
}: ConfigPathFieldProps) {
    const { t } = useTranslation()
    const { updateServiceData, selectedServiceDatas } = useEnvironmentServiceData()
    const [isSelecting, setIsSelecting] = useState(false)

    const handleSelect = async () => {
        try {
            setIsSelecting(true)
            const result = await ipcOpenFileDialog({
                title: t('common.select_config_file'),
                defaultPath: value || undefined,
            })
            const selected = (result as { data?: { path?: string } })?.data?.path
            if (!result?.success || !selected) return

            const updated = await updateServiceData({
                environmentId,
                serviceId: serviceData.id,
                updates: { metadata: { ...(serviceData.metadata || {}), [metadataKey]: selected } },
                serviceDatas: selectedServiceDatas,
            })
            if (updated) {
                toast.success(t('common.config_path_set_success'))
                onSelected?.(updated)
            } else {
                toast.error(t('common.config_path_set_failed'))
            }
        } catch (error) {
            console.error('[ConfigPathField] 选择配置文件失败:', error)
            toast.error(t('common.config_path_set_failed'))
        } finally {
            setIsSelecting(false)
        }
    }

    return (
        <div className="relative mt-2">
            <Input
                value={value}
                readOnly
                placeholder={placeholder}
                className={cn(
                    'h-8 text-xs bg-content2 cursor-default border-divider pr-8',
                    invalid && 'border-danger'
                )}
            />
            <button
                type="button"
                onClick={handleSelect}
                disabled={isSelecting}
                aria-label={t('common.select_config_file')}
                title={t('common.select_config_file')}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50"
            >
                {isSelecting ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                    <FolderOpen className="h-3.5 w-3.5" />
                )}
            </button>
        </div>
    )
}
