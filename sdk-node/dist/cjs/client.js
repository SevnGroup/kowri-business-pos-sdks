"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.KowriClient = void 0;
const uuid_1 = require("uuid");
const crypto = __importStar(require("crypto"));
const errors_1 = require("./errors");
const DEFAULT_BASE_URL = 'https://posapi.kowri.app';
class KowriClient {
    constructor(config) {
        const { baseUrl, apiVersion, ...rest } = config;
        this.config = {
            baseUrl: baseUrl ?? DEFAULT_BASE_URL,
            apiVersion: apiVersion ?? 'v1',
            ...rest,
        };
    }
    getBasePath() {
        return this.config.apiVersion === 'v2' ? '/webpos/v2' : '/webpos';
    }
    async request(path, body) {
        const url = `${this.config.baseUrl.replace(/\/$/, '')}${path}`;
        const requestId = (0, uuid_1.v4)();
        const payload = { ...body, requestId };
        if (this.config.apiVersion === 'v2' && this.config.apiKey && this.config.deviceSecret) {
            const timestamp = Math.floor(Date.now() / 1000);
            const bodyStr = JSON.stringify(payload);
            const data = `${timestamp}:${bodyStr}`;
            const signature = crypto.createHmac('sha256', this.config.deviceSecret).update(data).digest('hex');
            const headers = {
                'Content-Type': 'application/json',
                'X-API-Key': this.config.apiKey,
                'X-Signature': signature,
                'X-Request-Timestamp': timestamp.toString(),
            };
            if (this.config.appId)
                headers['appId'] = this.config.appId;
            const res = await fetch(url, {
                method: 'POST',
                headers,
                body: bodyStr,
                signal: AbortSignal.timeout(this.config.timeout ?? 30000),
            });
            const json = await res.json();
            if (!res.ok)
                throw new errors_1.KowriError(json.statusMessage ?? 'Request failed', json.statusCode);
            return json;
        }
        const headers = { 'Content-Type': 'application/json' };
        if (this.config.appId)
            headers['appId'] = this.config.appId;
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
        if (!res.ok)
            throw new errors_1.KowriError(json.statusMessage ?? 'Request failed', json.statusCode);
        return json;
    }
    async listPayOptions() {
        return this.request(this.getBasePath() + '/listPayOptions', {});
    }
    async createInvoice(params) {
        const body = {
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
    async payNow(params) {
        const transactionId = params.transactionId ?? (0, uuid_1.v4)();
        const res = await this.request(this.getBasePath() + '/payNow', {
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
        if (res.result)
            res.result.transactionId = transactionId;
        return res;
    }
    async checkPaymentStatus(transactionId) {
        return this.request(this.getBasePath() + '/checkPaymentStatus', { transactionId });
    }
    startRedirectCheckout(params) {
        return this.createInvoice(params);
    }
    async pollPaymentStatus(transactionId, options) {
        const maxBackoff = options?.maxBackoffMs ?? 300000;
        let delay = 30000;
        for (;;) {
            const res = await this.checkPaymentStatus(transactionId);
            const result = res.result;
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
exports.KowriClient = KowriClient;
