# Telegram feedback setup

The `/home` suggestion and bug report form sends plain text to one Telegram chat through a server route. The bot token is only read on the server and must never use a `NEXT_PUBLIC_` variable.

Feedback may include one optional JPG, PNG, or WebP image up to 5 MB. Image notes are limited to 900 characters to fit Telegram's photo caption limit.

1. Create a bot with Telegram's `@BotFather` using `/newbot`, then copy its token.
2. Choose where feedback should arrive. For a private chat, open the new bot and send `/start`. For a group, add the bot and send a message there.
3. Find the destination chat ID from the bot's `getUpdates` response. Keep the bot token private; anyone with it can control the bot.
4. Add these values to the local `.env` file (or your deployment's server environment):

   ```dotenv
   TELEGRAM_BOT_TOKEN=your_bot_token
   TELEGRAM_CHAT_ID=your_chat_id
   ```

5. Restart the Next.js server after changing environment variables. A successful form submission will arrive in that chat as either a suggestion or a bug report.

The API limits each client to three submissions per minute and rejects cross-origin requests. The rate limiter is in memory, so it resets when the server restarts and is not shared between serverless instances.
