import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * 行内删除按钮：常驻在输入框内部的右侧，悬停到图标本身时变红。
 * 输入框需要留出 pr-8 给它让位。
 */
export function RowDelete({ onDelete }: { onDelete: () => void }) {
    const { t } = useTranslation()

    return (
        <button
            type="button"
            onClick={onDelete}
            aria-label={t('common.delete')}
            title={t('common.delete')}
            className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
            <Trash2 className="h-3.5 w-3.5" />
        </button>
    )
}
