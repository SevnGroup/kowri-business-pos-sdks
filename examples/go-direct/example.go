// Direct capture example - Go
// Run from sdk-go: go run ../../examples/go-direct/example.go
// Or copy into sdk-go/examples and run
package main

import (
	"context"
	"fmt"
	"log"

	kowri "github.com/kowri/pos-sdk-go"
)

func main() {
	client := kowri.NewClient(kowri.ClientConfig{
		BaseURL:      "https://kbposapi.mykowri.com",
		AppReference: "your-app-ref",
		Secret:       "your-secret",
	})
	ctx := context.Background()

	opts, err := client.ListPayOptions(ctx)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Payment options:", len(opts))

	res, err := client.PayNow(ctx, kowri.PayNowParams{
		Amount:         10,
		Currency:       "GHS",
		Reference:      "order-1",
		Provider:       "MTN_MONEY",
		WalletRef:      "233244733999",
		CustomerName:   "Kofi Asamoah",
		CustomerMobile: "0208418857",
	})
	if err != nil {
		log.Fatal(err)
	}
	if res.RedirectURL != "" {
		fmt.Println("Redirect to:", res.RedirectURL)
	} else {
		fmt.Println("Payment initiated, transactionId:", res.TransactionID)
	}
}
