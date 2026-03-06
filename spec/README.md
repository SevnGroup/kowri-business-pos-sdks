# Kowri WebPOS API Specification

Canonical contracts for SDK and platform adapter implementation.

## Contents

- **api-endpoints.json** – V1/V2 endpoint paths, auth, request/response shapes
- **callback-payload.json** – Server-to-server callback structure, future HMAC support
- **websocket-topics.json** – SockJS/STOMP topics for real-time updates
- **models.json** – Shared data models

## Base URLs

| Environment | URL |
|-------------|-----|
| Live | https://posapi.kowri.app |
| UAT | https://kbposapi.mykowri.com |

## V2 Path Prefix

All V2 endpoints use `/webpos/v2/` instead of `/webpos/`.
