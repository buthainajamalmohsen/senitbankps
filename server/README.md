# SenitBankPS Backend Server

This backend handles:
1.  **Twilio Webhooks**: Real-time integration for incoming WhatsApp messages (`POST /webhook/twilio`).
2.  **OpenRouter AI Integration**: Processes messages and conversations using LLMs.
3.  **Supabase Integration**: Stores messages and updates conversation status.

## Setup

1.  Navigate to `server` directory:
    ```bash
    cd server
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Copy `.env.example` to `.env` and fill in your keys:
    ```bash
    cp .env.example .env
    ```
    Required keys:
    - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (from Supabase Project Settings)
    - `OPENROUTER_API_KEY` (from OpenRouter)
    - `TWILIO_AUTH_TOKEN` (from Twilio Console)

## Running

-   **Development**: `npm run dev` (starts on port 5000 with nodemon)
-   **Production**: `npm start`

## Webhook URL
Expose your local server (e.g., using ngrok) and set the Twilio Webhook URL to:
`https://your-domain.com/webhook/twilio`

## AI Evaluation
The server also exposes `/api/evaluate-conversation` which mirrors the logic of the Edge Function but runs on this Node.js server.
