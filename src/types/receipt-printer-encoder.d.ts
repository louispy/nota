declare module '@point-of-sale/receipt-printer-encoder' {
  /**
   * Minimal TypeScript shim for @point-of-sale/receipt-printer-encoder@3.x.
   * Covers only the surface area used by `src/printing/encoder.ts`.
   * The package ships no type definitions of its own.
   */
  export interface ReceiptPrinterEncoderOptions {
    language?: 'esc-pos' | 'star-line' | 'star-prnt'
    columns?: number
    wordWrap?: boolean
    printerModel?: string
  }

  export interface TableColumn {
    width: number
    align?: 'left' | 'right' | 'center'
    marginLeft?: number
    marginRight?: number
  }

  export type TableRow = string[]

  export default class ReceiptPrinterEncoder {
    constructor(options?: ReceiptPrinterEncoderOptions)
    initialize(): this
    codepage(name: string): this
    text(value: string): this
    line(value: string): this
    newline(count?: number): this
    align(value: 'left' | 'center' | 'right'): this
    bold(on?: boolean): this
    underline(on?: boolean): this
    italic(on?: boolean): this
    invert(on?: boolean): this
    width(value: number): this
    height(value: number): this
    size(value: number): this
    table(columns: TableColumn[], rows: TableRow[]): this
    rule(opts?: { style?: 'single' | 'double'; width?: number }): this
    box(opts?: Record<string, unknown>, callback?: (e: ReceiptPrinterEncoder) => void): this
    barcode(value: string, symbology?: string, opts?: Record<string, unknown>): this
    qrcode(value: string, opts?: Record<string, unknown>): this
    pdf417(value: string, opts?: Record<string, unknown>): this
    image(image: unknown, width: number, height: number, dither?: string): this
    cut(mode?: 'partial' | 'full'): this
    pulse(opts?: Record<string, unknown>): this
    raw(bytes: Uint8Array | number[]): this
    encode(): Uint8Array
  }
}
