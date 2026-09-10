/// <reference types="vite/client" />

import type NumberFlow from 'number-flow'

declare module 'solid-js' {
  namespace JSX {
    interface IntrinsicElements {
      'number-flow': {
        ref?: NumberFlow | ((el: NumberFlow) => void)
        class?: string
        style?: JSX.CSSProperties | string
        'data-will-change'?: boolean | ''
      }
    }
  }
}
