import { Check, Loader2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * 模块标题右侧的保存状态。
 * 改成自动保存后没有「保存」按钮了，需要一点非打扰的反馈：
 * 写盘中显示 spinner，成功后短暂显示「已保存」，其余时间不占位。
 */
export function SaveStatus({ isSaving, justSaved }: { isSaving: boolean; justSaved: boolean }) {
    const { t } = useTranslation()
    if (!isSaving && !justSaved) return null

    return (
        <span className="inline-flex items-center gap-1 shrink-0 text-2xs text-muted-foreground">
            {isSaving ? (
                <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
                <Check className="h-3 w-3" />
            )}
            {isSaving ? t('custom_service.saving') : t('custom_service.saved')}
        </span>
    )
}

/**
 * 行内删除按钮：贴在输入框内部的右侧，仅在该行 hover（或输入框获得焦点）时出现，
 * 悬停到图标本身时变红。宿主行需要挂 `group`，输入框需要留出 pr-8。
 */
export function RowDelete({
    onDelete,
    disabled,
}: {
    onDelete: () => void
    disabled?: boolean
}) {
    const { t } = useTranslation()

    return (
        <button
            type="button"
            onClick={onDelete}
            disabled={disabled}
            aria-label={t('common.delete')}
            title={t('common.delete')}
            className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-xs text-muted-foreground opacity-0 transition-[opacity,color] duration-150 hover:text-danger focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group-hover:opacity-100 group-focus-within:opacity-100 disabled:pointer-events-none"
        >
            <Trash2 className="h-3.5 w-3.5" />
        </button>
    )
}
