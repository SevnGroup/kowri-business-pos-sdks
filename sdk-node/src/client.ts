import { v4 as uuid } from 'uuid';
import * as crypto from 'crypto';
import type {
  ClientConfig,
  ApiResponse,
  PayOption,
  CreateInvoiceParams,
  PayNowParams,
  InvoiceItem,
} from './types';
import { KowriError } from './errors';

const DEFAULT_BASE_URL = 'https://posapi.kowri.app';

export class KowriClient {
  private config: ClientConfig;

  constructor(config: ClientConfig) {
    const { baseUrl, apiVersion, ...rest } = config;
    this.config = {
      ...rest,
      baseUrl: baseUrl ?? DEFAULT_BASE_URL,
      apiVersion: apiVersion ?? 'v1',
    };
  }

  private getBasePath(): string {
    return this.config.apiVersion === 'v2' ? '/webpos/v2' : '/webpos';
  }

  private async request<T>(path: string, body: Record<string, unknown>): Promise<ApiResponse<T>> {
    const url = `${(this.config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '')}${path}`;
    const requestId = uuid();
    const payload = { ...body, requestId };

    if (this.config.apiVersion === 'v2' && this.config.apiKey && this.config.deviceSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const bodyStr = JSON.stringify(payload);
      const data = `${timestamp}:${bodyStr}`;
      const signature = crypto.createHmac('sha256', this.config.deviceSecret).update(data).digest('hex');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
        'X-Signature': signature,
        'X-Request-Timestamp': timestamp.toString(),
      };
      if (this.config.appId) headers['appId'] = this.config.appId;

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: bodyStr,
        signal: AbortSignal.timeout(this.config.timeout ?? 30000),
      });
      const json = await res.json();
      if (!res.ok) throw new KowriError(json.statusMessage ?? 'Request failed', json.statusCode);
      return json;
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.config.appId) headers['appId'] = this.config.appId;

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...payload,
        appReference: this.config.appReference,
        secret: this.config.secret,
      }),
      signal: AbortSignal.timeout(this.config.timeout ?? 30000),
    });
    const json = await res.json();
    if (!res.ok) throw new KowriError(json.statusMessage ?? 'Request failed', json.statusCode);
    return json;
  }

  async listPayOptions(): Promise<ApiResponse<PayOption[]>> {
    return this.request(this.getBasePath() + '/listPayOptions', {});
  }

  async createInvoice(params: CreateInvoiceParams): Promise<ApiResponse<{ checkoutUrl: string; invoiceNum: string }>> {
    const body: Record<string, unknown> = {
      merchantOrderId: params.merchantOrderId,
      currency: params.currency,
      reference: params.reference ?? params.merchantOrderId,
      invoiceItems: params.invoiceItems,
      amount: params.amount,
    };
    if (params.webhookUrl) {
      body.metadata = [{ key: 'webhookUrl', value: params.webhookUrl }];
    }
    return this.request(this.getBasePath() + '/createInvoice', body);
  }

  async payNow(params: PayNowParams) {
    const transactionId = params.transactionId ?? uuid();
    const res = await this.request<{
      status: string;
      redirectUrl?: string;
      reference?: string;
      transactionId?: string;
    }>(this.getBasePath() + '/payNow', {
      amount: params.amount,
      currency: params.currency,
      reference: params.reference,
      transactionId,
      provider: params.provider,
      walletRef: params.walletRef,
      customerName: params.customerName,
      customerMobile: params.customerMobile,
      customerSegment: params.customerSegment,
    });
    if (res.result) res.result.transactionId = transactionId;
    return res;
  }

  async checkPaymentStatus(transactionId: string): Promise<ApiResponse<{ status: string; success: boolean }>> {
    return this.request(this.getBasePath() + '/checkPaymentStatus', { transactionId });
  }

  startRedirectCheckout(params: CreateInvoiceParams): Promise<ApiResponse<{ checkoutUrl: string }>> {
    return this.createInvoice(params);
  }

  async pollPaymentStatus(
    transactionId: string,
    options?: { maxBackoffMs?: number; onStatus?: (status: string) => void }
  ): Promise<{ success: boolean; status: string }> {
    const maxBackoff = options?.maxBackoffMs ?? 300_000;
    let delay = 30_000;
    for (;;) {
      const res = await this.checkPaymentStatus(transactionId);
      const result = res.result as { status?: string; success?: boolean } | undefined;
      const status = result?.status ?? 'PENDING';
      options?.onStatus?.(status);
      if (status !== 'PENDING' && status !== 'PROCESSING') {
        return { success: result?.success ?? false, status };
      }
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 2, maxBackoff);
    }
  }
}
