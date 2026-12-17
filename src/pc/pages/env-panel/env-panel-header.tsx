import { Button } from "@/components/ui/button"
import { Bot, CircleAlert } from 'lucide-react'
import { useAtom } from 'jotai'
import { useTranslation } from 'react-i18next'
import { isAIPanelOpenAtom } from "@/store"
import { useEnvironmentServiceData } from '@/hooks/env-serv-data'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ServiceType } from '@/types/index'
import { openExternal } from '@/lib/tauri-api'
import { normalizeLanguage } from '@/i18n/languages'

export function EnvPanelHeader() {
  const { t, i18n } = useTranslation()
  const [, setIsAIPanelOpen] = useAtom(isAIPanelOpenAtom)
  const { selectedServiceData } = useEnvironmentServiceData()

  if (!selectedServiceData) {
    return null
  }

  const isNodejs = selectedServiceData.type === ServiceType.Nodejs
  // 站点 URL 的语种段只取主语言（zh-CN → zh、en-US → en）
  // 站点目前只有 zh / en 两套文章，其它界面语言落到英文页
  const language = normalizeLanguage(i18n.resolvedLanguage || i18n.language) === 'zh' ? 'zh' : 'en'
  const nodeVersionsUrl = `https://envis.app/${language}/blog/nodejs-versions/`

  const handleOpenNodeVersions = () => {
    void openExternal(nodeVersionsUrl).catch((error) => {
      console.error('打开 Node.js 版本说明失败:', error)
    })
  }

  return (
    <div className="p-2 border-b border-divider flex items-center justify-between">
      <div className="flex items-center ml-2">
        <div className="flex flex-col">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <h2 className="text-base font-semibold text-foreground cursor-default hover:underline underline-offset-4">
                  {isNodejs ? (
                    <button
                      type="button"
                      onClick={handleOpenNodeVersions}
                      title={t('node_service.version_blog')}
                      aria-label={t('node_service.version_blog')}
                      className="inline-flex items-center gap-1.5 text-left cursor-pointer"
                    >
                      {selectedServiceData.name}
                      <span className="text-xs text-muted-foreground dark:text-muted-foreground">
                        {selectedServiceData.version}
                      </span>
                      <CircleAlert className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    </button>
                  ) : (
                    <>
                      {selectedServiceData.name}
                      <span className="text-xs text-muted-foreground dark:text-muted-foreground">
                        &nbsp;&nbsp;{selectedServiceData.version}
                      </span>
                    </>
                  )}
                </h2>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">{t('base_service.serv_id')}{selectedServiceData.id}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setIsAIPanelOpen(true)}
          className="h-7 w-7 p-0 mr-1 hover:bg-content2"
          aria-label={t('dashboard.ai_assistant')}
          title={t('dashboard.ai_assistant')}
        >
          <Bot className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
