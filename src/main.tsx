import React from 'react'
import ReactDOM from 'react-dom/client'
import './global.css'
import './pc/i18n/config'
import PcApp from './pc/App'
import { startupBegin, startupMark } from './pc/utils/startupTiming'

startupBegin()

function suppressConsoleInProduction() {
  if (!import.meta.env.PROD || typeof console === 'undefined') {
    return
  }

  const noop = () => {}
  const methods: Array<keyof Console> = [
    'log',
    'info',
    'debug',
    'warn',
    'error',
    'trace',
  ]

  for (const method of methods) {
    try {
      ;(console[method] as (...args: unknown[]) => void) = noop
    } catch {
      // Ignore non-writable console methods in some runtimes.
    }
  }
}

suppressConsoleInProduction()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <PcApp />
  </React.StrictMode>
)

// 首帧真正画出来后再记一次，用来区分「JS 就绪」和「界面可见」
requestAnimationFrame(() => startupMark('首帧渲染'))
