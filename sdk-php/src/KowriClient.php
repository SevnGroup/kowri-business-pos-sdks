<?php

namespace Kowri\POS;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;

class KowriClient
{
    private const DEFAULT_BASE_URL = 'https://posapi.kowri.app';

    private string $baseUrl;
    private ?string $appId;
    private string $appReference;
    private string $secret;
    private ?string $apiKey;
    private ?string $deviceSecret;
    private string $apiVersion;
    private Client $http;

    public function __construct(array $config)
    {
        $this->baseUrl = rtrim($config['baseUrl'] ?? self::DEFAULT_BASE_URL, '/');
        $this->appId = $config['appId'] ?? null;
        $this->appReference = $config['appReference'] ?? '';
        $this->secret = $config['secret'] ?? '';
        $this->apiKey = $config['apiKey'] ?? null;
        $this->deviceSecret = $config['deviceSecret'] ?? null;
        $this->apiVersion = $config['apiVersion'] ?? 'v1';
        $this->http = new Client([
            'base_uri' => $this->baseUrl,
            'timeout' => $config['timeout'] ?? 30,
        ]);
    }

    private function basePath(): string
    {
        return $this->apiVersion === 'v2' ? '/webpos/v2' : '/webpos';
    }

    private function request(string $path, array $body): array
    {
        $body['requestId'] = $this->uuid();
        if ($this->apiVersion !== 'v2') {
            $body['appReference'] = $this->appReference;
            $body['secret'] = $this->secret;
        }

        $bodyJson = json_encode($body, JSON_UNESCAPED_SLASHES);
        $headers = ['Content-Type' => 'application/json'];
        if ($this->appId) {
            $headers['appId'] = $this->appId;
        }

        if ($this->apiVersion === 'v2' && $this->apiKey && $this->deviceSecret) {
            $ts = time();
            $data = $ts . ':' . $bodyJson;
            $headers['X-API-Key'] = $this->apiKey;
            $headers['X-Signature'] = hash_hmac('sha256', $data, $this->deviceSecret);
            $headers['X-Request-Timestamp'] = (string) $ts;
        }

        try {
            $resp = $this->http->post($this->basePath() . $path, [
                'body' => $bodyJson,
                'headers' => $headers,
            ]);
            return json_decode((string) $resp->getBody(), true) ?? [];
        } catch (GuzzleException $e) {
            throw new KowriException($e->getMessage());
        }
    }

    private function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }

    public function listPayOptions(): array
    {
        return $this->request('/listPayOptions', []);
    }

    public function createInvoice(array $params): array
    {
        $body = [
            'merchantOrderId' => $params['merchantOrderId'],
            'currency' => $params['currency'],
            'reference' => $params['reference'] ?? $params['merchantOrderId'],
            'invoiceItems' => $params['invoiceItems'] ?? null,
            'amount' => $params['amount'] ?? null,
        ];
        if (!empty($params['webhookUrl'])) {
            $body['metadata'] = [['key' => 'webhookUrl', 'value' => $params['webhookUrl']]];
        }
        return $this->request('/createInvoice', $body);
    }

    public function payNow(array $params): array
    {
        $txId = $params['transactionId'] ?? $this->uuid();
        $body = [
            'amount' => $params['amount'],
            'currency' => $params['currency'],
            'reference' => $params['reference'],
            'transactionId' => $txId,
            'provider' => $params['provider'],
            'walletRef' => $params['walletRef'],
            'customerName' => $params['customerName'],
            'customerMobile' => $params['customerMobile'],
            'customerSegment' => $params['customerSegment'] ?? null,
        ];
        $res = $this->request('/payNow', $body);
        if (isset($res['result'])) {
            $res['result']['transactionId'] = $txId;
        }
        return $res;
    }

    public function checkPaymentStatus(string $transactionId): array
    {
        return $this->request('/checkPaymentStatus', ['transactionId' => $transactionId]);
    }
}
