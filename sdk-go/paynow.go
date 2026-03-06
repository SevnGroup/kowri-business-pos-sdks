package kowri

import (
	"context"
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

type PayNowParams struct {
	Amount          float64
	Currency        string
	Reference       string
	Provider        string
	WalletRef       string
	CustomerName    string
	CustomerMobile  string
	CustomerSegment string
	TransactionID   string
}

type PayNowResult struct {
	Status        string `json:"status"`
	RedirectURL   string `json:"redirectUrl"`
	Reference     string `json:"reference"`
	TransactionID string
}

func (c *Client) PayNow(ctx context.Context, params PayNowParams) (*PayNowResult, error) {
	txID := params.TransactionID
	if txID == "" {
		txID = uuid.New().String()
	}
	payload := map[string]interface{}{
		"requestId":      uuid.New().String(),
		"appReference":   c.config.AppReference,
		"secret":         c.config.Secret,
		"amount":         params.Amount,
		"currency":       params.Currency,
		"reference":      params.Reference,
		"transactionId":  txID,
		"provider":       params.Provider,
		"walletRef":      params.WalletRef,
		"customerName":   params.CustomerName,
		"customerMobile": params.CustomerMobile,
		"customerSegment": params.CustomerSegment,
	}
	dec, err := c.do(ctx, c.basePath()+"/payNow", payload)
	if err != nil {
		return nil, err
	}
	var resp ApiResponse
	if err := dec.Decode(&resp); err != nil {
		return nil, err
	}
	var result PayNowResult
	if err := json.Unmarshal(resp.Result, &result); err != nil {
		return nil, err
	}
	result.TransactionID = txID
	return &result, nil
}

func (c *Client) CheckPaymentStatus(ctx context.Context, transactionID string) (*PaymentStatusResult, error) {
	payload := map[string]interface{}{
		"requestId":     uuid.New().String(),
		"appReference":  c.config.AppReference,
		"secret":        c.config.Secret,
		"transactionId": transactionID,
	}
	dec, err := c.do(ctx, c.basePath()+"/checkPaymentStatus", payload)
	if err != nil {
		return nil, err
	}
	var resp ApiResponse
	if err := dec.Decode(&resp); err != nil {
		return nil, err
	}
	var result PaymentStatusResult
	if err := json.Unmarshal(resp.Result, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

type PaymentStatusResult struct {
	TransactionID string `json:"transactionId"`
	Status        string `json:"status"`
	Success       bool   `json:"success"`
	Amount        string `json:"amount"`
	OrderID       string `json:"orderId"`
	ReceiptNo     string `json:"receiptNo"`
}

func (c *Client) PollPaymentStatus(ctx context.Context, transactionID string, opts *PollOptions) (*PaymentStatusResult, error) {
	maxBackoff := 5 * time.Minute
	if opts != nil && opts.MaxBackoff > 0 {
		maxBackoff = opts.MaxBackoff
	}
	delay := 30 * time.Second
	for {
		res, err := c.CheckPaymentStatus(ctx, transactionID)
		if err != nil {
			return nil, err
		}
		if opts != nil && opts.OnStatus != nil {
			opts.OnStatus(res.Status)
		}
		if res.Status != "PENDING" && res.Status != "PROCESSING" {
			return res, nil
		}
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(delay):
			delay *= 2
			if delay > maxBackoff {
				delay = maxBackoff
			}
		}
	}
}

type PollOptions struct {
	MaxBackoff time.Duration
	OnStatus   func(status string)
}
