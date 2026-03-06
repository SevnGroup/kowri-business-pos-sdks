import type { ClientConfig, ApiResponse, PayOption, CreateInvoiceParams, PayNowParams } from './types';
export declare class KowriClient {
    private config;
    constructor(config: ClientConfig);
    private getBasePath;
    private request;
    listPayOptions(): Promise<ApiResponse<PayOption[]>>;
    createInvoice(params: CreateInvoiceParams): Promise<ApiResponse<{
        checkoutUrl: string;
        invoiceNum: string;
    }>>;
    payNow(params: PayNowParams): Promise<ApiResponse<{
        status: string;
        redirectUrl?: string;
        reference?: string;
        transactionId?: string;
    }>>;
    checkPaymentStatus(transactionId: string): Promise<ApiResponse<{
        status: string;
        success: boolean;
    }>>;
    startRedirectCheckout(params: CreateInvoiceParams): Promise<ApiResponse<{
        checkoutUrl: string;
    }>>;
    pollPaymentStatus(transactionId: string, options?: {
        maxBackoffMs?: number;
        onStatus?: (status: string) => void;
    }): Promise<{
        success: boolean;
        status: string;
    }>;
}
