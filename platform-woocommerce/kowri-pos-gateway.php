<?php
/**
 * Plugin Name: Kowri POS Payment Gateway
 * Description: Kowri WebPOS payment integration for WooCommerce
 * Version: 1.0.0
 * Author: Kowri
 */

defined('ABSPATH') || exit;

add_action('plugins_loaded', 'kowri_pos_gateway_init');

function kowri_pos_gateway_init() {
    if (!class_exists('WC_Payment_Gateway')) return;

    class WC_Gateway_Kowri_POS extends WC_Payment_Gateway {

        public function __construct() {
            $this->id = 'kowri_pos';
            $this->method_title = 'Kowri POS';
            $this->has_fields = true;
            $this->init_form_fields();
            $this->init_settings();
            $this->title = $this->get_option('title');
            $this->base_url = $this->get_option('base_url', 'https://posapi.kowri.app');
            $this->app_reference = $this->get_option('app_reference');
            $this->secret = $this->get_option('secret');
            $this->api_version = $this->get_option('api_version', 'v1');
            add_action('woocommerce_update_options_payment_gateways_' . $this->id, [$this, 'process_admin_options']);
            add_action('woocommerce_thankyou_' . $this->id, [$this, 'thankyou_page']);
        }

        public function init_form_fields() {
            $this->form_fields = [
                'enabled' => [
                    'title' => 'Enable/Disable',
                    'type' => 'checkbox',
                    'label' => 'Enable Kowri POS',
                    'default' => 'no',
                ],
                'title' => [
                    'title' => 'Title',
                    'type' => 'text',
                    'description' => 'Payment method title.',
                    'default' => 'Mobile Money & Card (Kowri)',
                ],
                'base_url' => [
                    'title' => 'API Base URL',
                    'type' => 'text',
                    'default' => 'https://posapi.kowri.app',
                ],
                'app_reference' => ['title' => 'App Reference', 'type' => 'text'],
                'secret' => ['title' => 'Secret', 'type' => 'password'],
                'api_version' => [
                    'title' => 'API Version',
                    'type' => 'select',
                    'options' => ['v1' => 'V1', 'v2' => 'V2'],
                    'default' => 'v1',
                ],
            ];
        }

        public function process_payment($order_id) {
            $order = wc_get_order($order_id);
            $client = new \Kowri\POS\KowriClient([
                'baseUrl' => $this->base_url,
                'appReference' => $this->app_reference,
                'secret' => $this->secret,
                'apiVersion' => $this->api_version,
            ]);
            $res = $client->createInvoice([
                'merchantOrderId' => (string) $order_id,
                'currency' => $order->get_currency(),
                'reference' => $order->get_billing_email(),
                'amount' => (float) $order->get_total(),
                'webhookUrl' => rest_url('kowri/v1/callback'),
            ]);
            $checkout_url = $res['result']['checkoutUrl'] ?? '';
            if (empty($checkout_url)) {
                wc_add_notice('Unable to create payment', 'error');
                return ['result' => 'failure'];
            }
            return [
                'result' => 'success',
                'redirect' => $checkout_url,
            ];
        }

        public function thankyou_page($order_id) {
            // Payment complete / return handling
        }
    }
}

add_filter('woocommerce_payment_gateways', function ($gateways) {
    $gateways[] = 'WC_Gateway_Kowri_POS';
    return $gateways;
});
