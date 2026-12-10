import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Environment, ServiceData } from '@/types/index'
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useFileOperations } from "@/hooks/file-operations"
import { useSettings } from "@/hooks/appSettings"
import { useAutoSave } from "@/hooks/useAutoSave"
import { ipcReadFileContent, ipcWriteFileContent } from "@/ipc/file-operations"
import { ConfigTabsPanel } from '../common/ConfigTabs'
import { ConfigPathField } from '../common/ConfigPathField'
import { FolderOpen, Info } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

interface PhpServiceProps {
    serviceData: ServiceData
    selectedEnvironment: Environment
}

/** php.ini 里可直接编辑的常用指令 */
const INI_FIELDS = [
    { key: 'memory_limit', labelKey: 'php_service.ini_memory_limit', placeholder: '128M' },
    { key: 'upload_max_filesize', labelKey: 'php_service.ini_upload_max_filesize', placeholder: '2M' },
    { key: 'post_max_size', labelKey: 'php_service.ini_post_max_size', placeholder: '8M' },
    { key: 'max_execution_time', labelKey: 'php_service.ini_max_execution_time', placeholder: '30' },
    { key: 'date.timezone', labelKey: 'php_service.ini_timezone', placeholder: 'Asia/Shanghai' },
] as const

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 从 ini 原文里取某个指令的值（忽略被注释掉的行） */
function getIniValue(content: string, key: string): string {
    const re = new RegExp(`^[ \\t]*${escapeRegExp(key)}[ \\t]*=[ \\t]*(.*)$`, 'm')
    const match = content.match(re)
    if (!match) return ''
    return match[1].trim().replace(/^["']|["']$/g, '')
}

/**
 * 把某个指令写回 ini 原文。
 * 已存在且未注释的行就地替换，否则追加到末尾（PHP 允许顶层指令出现在任意位置）。
 */
function setIniValue(content: string, key: string, value: string): string {
    const lines = content.split('\n')
    const re = new RegExp(`^[ \\t]*${escapeRegExp(key)}[ \\t]*=`)
    for (let i = 0; i < lines.length; i++) {
        if (re.test(lines[i])) {
            lines[i] = `${key} = ${value}`
            return lines.join('\n')
        }
    }
    if (lines.length > 0 && lines[lines.length - 1].trim() !== '') {
        lines.push('')
    }
    lines.push(`${key} = ${value}`)
    return lines.join('\n')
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
    const contentRef = useRef('')

    const loadIni = useCallback(async (path: string) => {
        if (!path) {
            contentRef.current = ''
            setIniContent('')
            setValues({})
            return
        }
        try {
            const res = await ipcReadFileContent(path)
            const text = (res as { data?: { content?: string } })?.data?.content ?? ''
            contentRef.current = text
            setIniContent(text)
            const next: Record<string, string> = {}
            for (const field of INI_FIELDS) next[field.key] = getIniValue(text, field.key)
            setValues(next)
        } catch (error) {
            console.error('[php-service] 读取 php.ini 失败:', error)
            contentRef.current = ''
            setIniContent('')
            setValues({})
        }
    }, [])

    useEffect(() => {
        void loadIni(iniPath)
    }, [iniPath, loadIni])

    const save = useCallback(async ({ key, value }: { key: string; value: string }) => {
        if (!iniPath) return false
        const next = setIniValue(contentRef.current, key, value)
        try {
            const res = await ipcWriteFileContent(iniPath, next)
            if (!res?.success) {
                toast.error(t('php_service.ini_save_failed'))
                return false
            }
            contentRef.current = next
            setIniContent(next)
            return true
        } catch (error) {
            console.error('[php-service] 写入 php.ini 失败:', error)
            toast.error(t('php_service.ini_save_failed'))
            return false
        }
    }, [iniPath, t])

    const { schedule } = useAutoSave(save)

    const handleChange = (key: string, value: string) => {
        setValues(prev => ({ ...prev, [key]: value }))
        schedule({ key, value })
    }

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
            <Alert className="border border-divider bg-content1">
                <Info className="h-4 w-4" />
                <AlertTitle>{t('php_service.title')}</AlertTitle>
                <AlertDescription className="text-xs leading-5">
                    {t('php_service.description')}
                </AlertDescription>
            </Alert>

            {/* 服务信息 */}
            <div className="p-3 rounded-xl border border-divider bg-content1 space-y-3">
                <div className="text-xs divide-y divide-divider">
                    {summaryRows.map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-2 py-1.5">
                            <span className="text-muted-foreground shrink-0">{row.label}</span>
                            <div className="flex items-center gap-1 min-w-0">
                                <span className="font-mono truncate" title={row.value}>{row.value}</span>
                                {row.onOpen && (
                                    <button
                                        type="button"
                                        onClick={row.onOpen}
                                        aria-label={t('php_service.open_folder')}
                                        title={t('php_service.open_folder')}
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                    >
                                        <FolderOpen className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-divider">
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => installDir && openFolderInFinder(installDir)}
                        disabled={!installDir}
                    >
                        <FolderOpen className="h-3.5 w-3.5 mr-1.5" />
                        {t('php_service.open_install_dir')}
                    </Button>
                </div>
            </div>

            {/* php.ini 配置 */}
            <div className="p-3 rounded-xl border border-divider bg-content1 space-y-4">
                <div>
                    <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        {t('php_service.ini_title')}
                    </Label>
                    <p className="text-[10px] text-muted-foreground">
                        {t('php_service.ini_desc')}
                    </p>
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
                            <div className="space-y-3">
                                {INI_FIELDS.map((field) => (
                                    <div key={field.key}>
                                        <Label htmlFor={`ini-${field.key}`} className="text-xs font-medium text-foreground">
                                            {t(field.labelKey)}
                                        </Label>
                                        <p className="text-[10px] text-muted-foreground">{field.key}</p>
                                        <Input
                                            id={`ini-${field.key}`}
                                            value={values[field.key] ?? ''}
                                            onChange={(e) => handleChange(field.key, e.target.value)}
                                            placeholder={field.placeholder}
                                            className="h-8 text-xs bg-content1 dark:bg-content1/40 border-divider mt-1"
                                        />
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
