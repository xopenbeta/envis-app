import { useEffect, useState, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { ipcReadFileContent } from '@/ipc/file-operations'

export type ConfigTabKey = 'overview' | 'source'
export type ConfigLanguage = 'ini' | 'keyValue' | 'yaml' | 'redis'

/** 按配置格式切出「代码 + 注释」，注释判断会跳过引号内内容 */
function splitComment(line: string, markers: string[]): [string, string] {
    let quote: string | null = null
    for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (quote) {
            if (ch === quote) quote = null
            continue
        }
        if (ch === '"' || ch === "'") {
            quote = ch
            continue
        }
        if (markers.includes(ch)) {
            return [line.slice(0, i), line.slice(i)]
        }
    }
    return [line, '']
}

function highlightLine(line: string, language: ConfigLanguage): ReactNode {
    if (!line) return '\u00A0'

    const markers = language === 'ini' ? ['#', ';'] : ['#']
    const [code, comment] = splitComment(line, markers)
    const tokens = language === 'yaml'
        ? (code.match(/"[^"]*"|'[^']*'|[^\s]+|\s+/g) || [])
        : (code.match(/"[^"]*"|'[^']*'|[=]|[^\s=]+|\s+/g) || [])

    let isFirstToken = true

    return (
        <>
            {tokens.map((token, index) => {
                if (/^\s+$/.test(token)) {
                    return <span key={index}>{token}</span>
                }

                let className = 'text-foreground'
                if (/^["']/.test(token)) {
                    className = 'text-[hsl(var(--code-string))]'
                } else if (token === '=') {
                    className = 'text-[hsl(var(--code-punctuation))]'
                } else if (language === 'ini' && /^\[.*\]$/.test(token)) {
                    className = 'text-[hsl(var(--code-type))] font-medium'
                } else if (language === 'yaml' && token.endsWith(':')) {
                    className = 'text-[hsl(var(--code-keyword))] font-medium'
                } else if (isFirstToken) {
                    className = 'text-[hsl(var(--code-keyword))] font-medium'
                    isFirstToken = false
                } else if (/^\d+$/.test(token)) {
                    className = 'text-[hsl(var(--code-number))]'
                }

                return (
                    <span key={index} className={className}>
                        {token}
                    </span>
                )
            })}
            {comment ? (
                <span className="text-[hsl(var(--code-comment))] italic">{comment}</span>
            ) : null}
        </>
    )
}

interface ConfigSectionTabsProps {
    activeTab: ConfigTabKey
    onChange: (tab: ConfigTabKey) => void
    overview: ReactNode
    source: ReactNode
}

/** 配置概览 / 配置源码 双 tab，样式与服务器面板一致 */
export function ConfigSectionTabs({ activeTab, onChange, overview, source }: ConfigSectionTabsProps) {
    const { t } = useTranslation()

    const tabs: Array<{ key: ConfigTabKey; label: string }> = [
        { key: 'overview', label: t('common.config_overview') },
        { key: 'source', label: t('common.config_source') },
    ]

    return (
        <div className="pt-2 border-t border-divider">
            <div className="flex items-center gap-4 border-b border-divider">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => onChange(tab.key)}
                        className={cn(
                            "relative -mb-px pb-2 text-xs font-medium transition-colors",
                            activeTab === tab.key
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {tab.label}
                        {activeTab === tab.key && (
                            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
                        )}
                    </button>
                ))}
            </div>
            <div className="pt-3">
                {activeTab === 'overview' ? overview : source}
            </div>
        </div>
    )
}

interface ConfigSourceViewProps {
    content: string
    language: ConfigLanguage
    loading?: boolean
    emptyText: string
}

/** 配置源码展示（带高亮、可滚动） */
export function ConfigSourceView({ content, language, loading, emptyText }: ConfigSourceViewProps) {
    if (loading) {
        return (
            <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            </div>
        )
    }

    if (!content) {
        return <div className="text-xs text-muted-foreground py-2">{emptyText}</div>
    }

    return (
        <div className="max-h-[420px] overflow-auto rounded-lg border border-divider bg-content2/60 p-3">
            <pre className="m-0 font-mono text-xs leading-relaxed">
                {content.split('\n').map((line, index) => (
                    <div key={index} className="whitespace-pre">
                        {highlightLine(line, language)}
                    </div>
                ))}
            </pre>
        </div>
    )
}

interface ConfigTabsPanelProps {
    overview: ReactNode
    configPath: string
    language: ConfigLanguage
    emptyText: string
}

/** 自带 tab 状态与源码读取的配置面板，各服务面板直接使用 */
export function ConfigTabsPanel({ overview, configPath, language, emptyText }: ConfigTabsPanelProps) {
    const [activeTab, setActiveTab] = useState<ConfigTabKey>('overview')
    const { content, isLoading } = useConfigSource(configPath, activeTab === 'source')

    return (
        <ConfigSectionTabs
            activeTab={activeTab}
            onChange={setActiveTab}
            overview={overview}
            source={
                <ConfigSourceView
                    content={content}
                    language={language}
                    loading={isLoading}
                    emptyText={emptyText}
                />
            }
        />
    )
}

/** 读取配置文件内容（配置路径变化时自动失效重读） */
export function useConfigSource(configPath: string, enabled: boolean) {
    const [content, setContent] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        if (!enabled || !configPath) {
            return
        }

        let cancelled = false
        setIsLoading(true)

        ipcReadFileContent(configPath)
            .then((res) => {
                if (cancelled) return
                const text = (res as { data?: { content?: string } })?.data?.content
                setContent(res?.success && text ? text : '')
            })
            .catch(() => {
                if (!cancelled) setContent('')
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [configPath, enabled])

    return { content, isLoading }
}
