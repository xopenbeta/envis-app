import { useCallback, useEffect, useMemo, useState } from 'react'
import { Environment, ServiceData } from '@/types/index'
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useFileOperations } from "@/hooks/file-operations"
import { useSettings } from "@/hooks/appSettings"
import { ipcReadFileContent } from "@/ipc/file-operations"
import { ConfigTabsPanel } from '../common/ConfigTabs'
import { ConfigPathField } from '../common/ConfigPathField'
import { FolderOpen, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface PhpServiceProps {
    serviceData: ServiceData
    selectedEnvironment: Environment
}

/** 配置概览里展示的常用 php.ini 指令 */
const INI_FIELDS = [
    { key: 'memory_limit', labelKey: 'php_service.ini_memory_limit' },
    { key: 'upload_max_filesize', labelKey: 'php_service.ini_upload_max_filesize' },
    { key: 'post_max_size', labelKey: 'php_service.ini_post_max_size' },
    { key: 'max_execution_time', labelKey: 'php_service.ini_max_execution_time' },
    { key: 'date.timezone', labelKey: 'php_service.ini_timezone' },
] as const

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 从 ini 原文里取某个指令的值（忽略被注释掉的行） */
function getIniValue(content: string, key: string): string {
    const re = new RegExp(`^[ \\t]*${escapeRegExp(key)}[ \\t]*=[ \\t]*(.*)$`, 'm')
    const match = content.match(re)
    if (!match) return ''
    return match[1].trim().replace(/^["']|["']$/g, '')
}

export function PhpService({ serviceData, selectedEnvironment }: PhpServiceProps) {
    const { t } = useTranslation()
    const { systemSettings } = useSettings()
    const { openFolderInFinder } = useFileOperations()

    const isWindows = typeof navigator !== 'undefined' && navigator.platform.includes('Win')
    // ~/.envis/services/php/{version}
    const installDir = systemSettings?.envisFolder
        ? `${systemSettings.envisFolder}/services/php/${serviceData.version}`
        : ''
    const binaryPath = isWindows ? `${installDir}/php.exe` : `${installDir}/bin/php`
    const configDir = isWindows ? installDir : `${installDir}/etc`
    const defaultIniPath = configDir ? `${configDir}/php.ini` : ''
    const iniPath = (serviceData.metadata?.['PHP_INI'] as string | undefined) || defaultIniPath

    const [iniContent, setIniContent] = useState('')
    const [values, setValues] = useState<Record<string, string>>({})

    const loadIni = useCallback(async (path: string) => {
        if (!path) {
            setIniContent('')
            setValues({})
            return
        }
        try {
            const res = await ipcReadFileContent(path)
            const text = (res as { data?: { content?: string } })?.data?.content ?? ''
            setIniContent(text)
            const next: Record<string, string> = {}
            for (const field of INI_FIELDS) next[field.key] = getIniValue(text, field.key)
            setValues(next)
        } catch (error) {
            console.error('[php-service] 读取 php.ini 失败:', error)
            setIniContent('')
            setValues({})
        }
    }, [])

    useEffect(() => {
        void loadIni(iniPath)
    }, [iniPath, loadIni])

    const summaryRows = useMemo(() => ([
        { label: t('php_service.version'), value: serviceData.version },
        {
            label: t('php_service.install_dir'),
            value: installDir || t('php_service.not_configured'),
            onOpen: installDir ? () => openFolderInFinder(installDir) : undefined,
        },
        { label: t('php_service.binary'), value: binaryPath },
        {
            label: t('php_service.config_dir'),
            value: configDir || t('php_service.not_configured'),
            onOpen: installDir ? () => openFolderInFinder(configDir) : undefined,
        },
    ]), [t, serviceData.version, installDir, binaryPath, configDir, openFolderInFinder])

    return (
        <div className="w-full p-3 space-y-3">
            {/* php.ini 配置 */}
            <div className="p-3 rounded-xl border border-divider bg-content1 space-y-4">
                <div>
                    <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        {t('php_service.ini_title')}
                    </Label>
                    <ConfigPathField
                        metadataKey="PHP_INI"
                        value={iniPath}
                        placeholder={defaultIniPath || 'php.ini'}
                        serviceData={serviceData}
                        environmentId={selectedEnvironment.id}
                        onSelected={(updated) => {
                            const nextPath = (updated?.metadata?.['PHP_INI'] as string | undefined) || ''
                            void loadIni(nextPath)
                        }}
                    />
                </div>

                <ConfigTabsPanel
                    configPath={iniPath}
                    language="ini"
                    emptyText={t('common.no_config_content')}
                    overview={
                        iniContent ? (
                            <div className="text-xs divide-y divide-divider">
                                {INI_FIELDS.map((field) => (
                                    <div key={field.key} className="flex items-center justify-between gap-2 py-1.5">
                                        <span className="text-muted-foreground shrink-0">{t(field.labelKey)}</span>
                                        <div className="flex items-center gap-1 min-w-0">
                                            <span
                                                className="font-mono truncate"
                                                title={values[field.key] || undefined}
                                            >
                                                {values[field.key] || t('php_service.not_configured')}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-xs text-muted-foreground py-2">
                                {t('php_service.ini_not_found')}
                            </div>
                        )
                    }
                />
            </div>
        </div>
    )
}
