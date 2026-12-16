/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

declare module 'mammoth' {
  export interface ConversionResult {
    value: string;
    messages: Array<{
      type: string;
      message: string;
    }>;
  }

  export function convertToHtml(
    input: { arrayBuffer: ArrayBuffer } | { buffer: any } | { path: string },
    options?: Record<string, any>
  ): Promise<ConversionResult>;

  export function extractRawText(
    input: { arrayBuffer: ArrayBuffer } | { buffer: any } | { path: string },
    options?: Record<string, any>
  ): Promise<ConversionResult>;
}
