package kowri

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/google/uuid"
)

const defaultBaseURL = "https://posapi.kowri.app"

type APIVersion string

const (
	APIV1 APIVersion = "v1"
	APIV2 APIVersion = "v2"
)

type ClientConfig struct {
	BaseURL      string
	AppID        string
	AppReference string
	Secret       string
	APIKey       string
	DeviceSecret string
	APIVersion   APIVersion
	Timeout      time.Duration
}

type Client struct {
	config ClientConfig
	client *http.Client
}

func NewClient(config ClientConfig) *Client {
	if config.BaseURL == "" {
		config.BaseURL = defaultBaseURL
	}
	if config.APIVersion == "" {
		config.APIVersion = APIV1
	}
	if config.Timeout == 0 {
		config.Timeout = 30 * time.Second
	}
	return &Client{
		config: config,
		client: &http.Client{Timeout: config.Timeout},
	}
}

func (c *Client) basePath() string {
	if c.config.APIVersion == APIV2 {
		return "/webpos/v2"
	}
	return "/webpos"
}

func (c *Client) do(ctx context.Context, path string, body interface{}) (*json.Decoder, error) {
	bodyBytes, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.config.BaseURL+path, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	if c.config.APIVersion == APIV2 && c.config.APIKey != "" && c.config.DeviceSecret != "" {
		ts := time.Now().Unix()
		data := fmt.Sprintf("%d:%s", ts, string(bodyBytes))
		mac := hmac.New(sha256.New, []byte(c.config.DeviceSecret))
		mac.Write([]byte(data))
		sig := hex.EncodeToString(mac.Sum(nil))
		req.Header.Set("X-API-Key", c.config.APIKey)
		req.Header.Set("X-Signature", sig)
		req.Header.Set("X-Request-Timestamp", strconv.FormatInt(ts, 10))
		if c.config.AppID != "" {
			req.Header.Set("appId", c.config.AppID)
		}
	} else {
		if c.config.AppID != "" {
			req.Header.Set("appId", c.config.AppID)
		}
	}

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return nil, &APIError{StatusCode: resp.StatusCode, Message: string(body)}
	}

	dec := json.NewDecoder(resp.Body)
	return dec, nil
}

type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("api error %d: %s", e.StatusCode, e.Message)
}

type ApiResponse struct {
	RequestID     string          `json:"requestId"`
	Success       bool            `json:"success"`
	StatusCode    string          `json:"statusCode"`
	StatusMessage string          `json:"statusMessage"`
	Result        json.RawMessage `json:"result"`
}

type PayOption struct {
	Name         string `json:"name"`
	Description  string `json:"description"`
	Logo         string `json:"logo"`
	MaxAmount    int    `json:"maxAmount"`
	MinAmount    int    `json:"minAmount"`
	WalletRef    string `json:"walletRef"`
	RefRegex     string `json:"refRegex"`
	Type         string `json:"type"`
	Provider     string `json:"provider"`
	PreAuthNotice string `json:"preAuthNotice"`
	AuthNotice   string `json:"authNotice"`
}

type CreateInvoiceParams struct {
	MerchantOrderID string        `json:"merchantOrderId"`
	Currency        string        `json:"currency"`
	Reference       string        `json:"reference,omitempty"`
	Amount          float64       `json:"amount,omitempty"`
	InvoiceItems    []InvoiceItem `json:"invoiceItems,omitempty"`
	WebhookURL      string        `json:"-"`
}

type InvoiceItem struct {
	Code        string  `json:"code,omitempty"`
	Name        string  `json:"name"`
	Description string  `json:"description,omitempty"`
	ImgURL      string  `json:"imgUrl,omitempty"`
	UnitPrice   float64 `json:"unitPrice"`
	Quantity    int     `json:"quantity"`
	SubTotal    float64 `json:"subTotal,omitempty"`
}

func (c *Client) ListPayOptions(ctx context.Context) ([]PayOption, error) {
	payload := map[string]string{
		"requestId":     uuid.New().String(),
		"appReference":  c.config.AppReference,
		"secret":        c.config.Secret,
	}
	dec, err := c.do(ctx, c.basePath()+"/listPayOptions", payload)
	if err != nil {
		return nil, err
	}
	var resp ApiResponse
	if err := dec.Decode(&resp); err != nil {
		return nil, err
	}
	var opts []PayOption
	if err := json.Unmarshal(resp.Result, &opts); err != nil {
		return nil, err
	}
	return opts, nil
}

func (c *Client) CreateInvoice(ctx context.Context, params CreateInvoiceParams) (*CreateInvoiceResult, error) {
	if params.Reference == "" {
		params.Reference = params.MerchantOrderID
	}
	payload := map[string]interface{}{
		"requestId":       uuid.New().String(),
		"appReference":    c.config.AppReference,
		"secret":          c.config.Secret,
		"merchantOrderId": params.MerchantOrderID,
		"currency":        params.Currency,
		"reference":       params.Reference,
		"invoiceItems":    params.InvoiceItems,
		"amount":          params.Amount,
	}
	if params.WebhookURL != "" {
		payload["metadata"] = []map[string]string{{"key": "webhookUrl", "value": params.WebhookURL}}
	}
	dec, err := c.do(ctx, c.basePath()+"/createInvoice", payload)
	if err != nil {
		return nil, err
	}
	var resp ApiResponse
	if err := dec.Decode(&resp); err != nil {
		return nil, err
	}
	var result CreateInvoiceResult
	if err := json.Unmarshal(resp.Result, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

type CreateInvoiceResult struct {
	InvoiceNum      string `json:"invoiceNum"`
	CheckoutURL     string `json:"checkoutUrl"`
	MerchantOrderID string `json:"merchantOrderId"`
	Status          string `json:"status"`
	GrandTotal      string `json:"grandTotal"`
}

func (c *Client) StartRedirectCheckout(ctx context.Context, params CreateInvoiceParams) (string, error) {
	res, err := c.CreateInvoice(ctx, params)
	if err != nil {
		return "", err
	}
	return res.CheckoutURL, nil
}
