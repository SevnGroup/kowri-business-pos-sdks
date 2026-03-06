export type ApiVersion = 'v1' | 'v2';
export interface ClientConfig {
    baseUrl: string;
    appId?: string;
    appReference: string;
    secret: string;
    apiKey?: string;
    deviceSecret?: string;
    apiVersion?: ApiVersion;
    timeout?: number;
}
export interface PayOption {
    name: string;
    description: string;
    logo?: string;
    maxAmount: number;
    minAmount: number;
    walletRef: string;
    refRegex: string;
    type: string;
    provider: string;
    preAuthNotice?: string;
    authNotice?: string;
}
export interface InvoiceItem {
    code?: string;
    name: string;
    description?: string;
    imgUrl?: string;
    unitPrice: number;
    quantity: number;
    subTotal?: number;
}
export interface CreateInvoiceParams {
    merchantOrderId: string;
    currency: string;
    reference?: string;
    amount?: number;
    invoiceItems?: InvoiceItem[];
    webhookUrl?: string;
}
export interface PayNowParams {
    amount: number;
    currency: string;
    reference: string;
    provider: string;
    walletRef: string;
    customerName: string;
    customerMobile: string;
    customerSegment?: string;
    transactionId?: string;
}
export interface ApiResponse<T> {
    requestId?: string;
    success: boolean;
    statusCode: string;
    statusMessage?: string;
    result?: T;
}
