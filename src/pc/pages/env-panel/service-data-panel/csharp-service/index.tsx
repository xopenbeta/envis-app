import { useMemo } from 'react'
import { Environment, ServiceData } from '@/types/index'
import { Button } from '@/components/ui/button'
import { useFileOperations } from '@/hooks/file-operations'
import { useSettings } from '@/hooks/appSettings'
import { FolderOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface CsharpServiceProps {
    serviceData: ServiceData
    selectedEnvironment: Environment
}

export function CsharpService({ serviceData }: CsharpServiceProps) {
    const { t } = useTranslation()
    const { systemSettings } = useSettings()
    const { openFolderInFinder } = useFileOperations()

    const isWindows = typeof navigator !== 'undefined' && navigator.platform.includes('Win')
    // ~/.envis/services/csharp/{version}
    const installDir = systemSettings?.envisFolder
        ? `${systemSettings.envisFolder}/services/csharp/${serviceData.version}`
        : ''
    const ext = isWindows ? '.exe' : ''
    const binaryPath = `${installDir}/dotnet${ext}`
    const sdkDir = `${installDir}/sdk`

    const summaryRows = useMemo(() => ([
        { label: t('csharp_service.version'), value: serviceData.version },
        {
            label: t('csharp_service.install_dir'),
            value: installDir || t('csharp_service.not_configured'),
            onOpen: installDir ? () => openFolderInFinder(installDir) : undefined,
        },
        { label: t('csharp_service.binary'), value: binaryPath },
        { label: t('csharp_service.sdk_dir'), value: sdkDir },
    ]), [t, serviceData.version, installDir, binaryPath, sdkDir, openFolderInFinder])

    return (
        <div className="w-full p-3 space-y-3">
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
                                        aria-label={t('csharp_service.open_folder')}
                                        title={t('csharp_service.open_folder')}
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-content2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                    >
                                        <FolderOpen className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <p className="text-[10px] text-muted-foreground">
                    {t('csharp_service.dotnet_root_hint')}
                </p>

                <div className="flex items-center gap-2 pt-2 border-t border-divider">
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => installDir && openFolderInFinder(installDir)}
                        disabled={!installDir}
                    >
                        <FolderOpen className="h-3.5 w-3.5 mr-1.5" />
                        {t('csharp_service.open_install_dir')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
