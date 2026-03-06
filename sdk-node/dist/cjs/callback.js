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
exports.verifyCallback = verifyCallback;
const crypto = __importStar(require("crypto"));
/**
 * Verify Kowri payment callback payload.
 * Future: HMAC-SHA256 signatures will be supported.
 * - strict: Reject callbacks without valid signature
 * - permissive: Accept callbacks without signature (current behavior)
 */
function verifyCallback(rawBody, options) {
    const payload = JSON.parse(rawBody);
    const { mode, secret, signatureHeader, timestampHeader } = options;
    if (mode === 'permissive') {
        return { valid: true, payload };
    }
    if (mode === 'strict') {
        if (!secret || !signatureHeader || !timestampHeader) {
            return { valid: false, error: 'Strict mode requires secret, signatureHeader, timestampHeader' };
        }
        const expected = crypto
            .createHmac('sha256', secret)
            .update(`${timestampHeader}:${rawBody}`)
            .digest('hex');
        if (signatureHeader !== expected) {
            return { valid: false, error: 'Invalid signature' };
        }
        return { valid: true, payload };
    }
    return { valid: false, error: 'Invalid mode' };
}
