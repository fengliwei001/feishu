import type { IncomingMessage, ServerResponse } from "node:http";
import type { PluginRuntime } from "clawdbot/plugin-sdk";
import type { MoltbotConfig } from "../../../src/config/config.js";

import { getFeishuRuntime } from "./runtime.js";

export function createFeishuWebhookHandler(
  runtime: PluginRuntime,
  config: MoltbotConfig
) {
  const logger = runtime.logging.getChildLogger({ name: "feishu-webhook" });
  
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.end("Method Not Allowed");
      return;
    }

    const body = await readBody(req);
    let payload: any;
    try {
      payload = JSON.parse(body);
    } catch (e) {
      res.statusCode = 400;
      res.end("Invalid JSON");
      return;
    }

    // Handle URL verification
    if (payload.type === "url_verification") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ challenge: payload.challenge }));
      return;
    }

    // Handle V2 events
    if (payload.schema === "2.0") {
      // Check verification token if configured
      const feishuConfig = (config.channels as any)?.feishu?.accounts?.default;
      if (feishuConfig?.verificationToken && payload.header?.token !== feishuConfig.verificationToken) {
         logger.warn(`Token mismatch: received ${payload.header?.token}, expected ${feishuConfig.verificationToken}`);
      }

      const eventType = payload.header?.event_type;
      if (eventType === "im.message.receive_v1") {
        const message = payload.event?.message;
        const sender = payload.event?.sender;
        
        if (message?.message_type === "text") {
          const content = JSON.parse(message.content);
          const text = content.text;
          const chatId = message.chat_id; // Use chat_id for group/p2p
          const senderId = sender?.sender_id?.open_id; // or user_id

          // Ack first
          res.statusCode = 200;
          res.end("ok");

          try {
            const feishuRuntime = getFeishuRuntime();
            const { appId, appSecret } = feishuConfig || {};

            if (!appId || !appSecret) {
               logger.error("Feishu credentials not found");
               return;
            }

            const { dispatcher, replyOptions } = runtime.channel.reply.createReplyDispatcherWithTyping({
               deliver: async (payload) => {
                  if (payload.text) {
                     await feishuRuntime.sendMessage({
                        appId,
                        appSecret,
                        receiveId: chatId,
                        text: payload.text,
                        receiveIdType: "chat_id"
                     });
                  }
               }
            });

            const ctx = runtime.channel.reply.finalizeInboundContext({
              Body: text,
              From: senderId,
              To: chatId,
              AccountId: "default",
              Provider: "feishu",
              Surface: "feishu",
              ChatType: message.chat_type === "p2p" ? "direct" : "group"
            });

            await runtime.channel.reply.dispatchReplyFromConfig({
              ctx: ctx,
              cfg: config,
              dispatcher: dispatcher,
              replyOptions: replyOptions
            });
          } catch (err) {
            logger.error(`Feishu dispatch failed: ${err}`);
          }
          return;
        }
      }
    }

    res.statusCode = 200;
    res.end("ok");
  };
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      resolve(data);
    });
    req.on("error", (err) => {
      reject(err);
    });
  });
}
