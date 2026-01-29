
export class FeishuRuntime {
  private tokenCache: { token: string; expiresAt: number } | null = null;

  async getTenantAccessToken(appId: string, appSecret: string): Promise<string> {
    if (this.tokenCache && this.tokenCache.expiresAt > Date.now()) {
      return this.tokenCache.token;
    }

    const res = await fetch("https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
    });

    if (!res.ok) {
      throw new Error(`Failed to get access token: ${res.statusText}`);
    }

    const data: any = await res.json();
    if (data.code !== 0) {
       throw new Error(`Feishu auth error: ${data.msg}`);
    }

    this.tokenCache = {
      token: data.tenant_access_token,
      expiresAt: Date.now() + (data.expire * 1000) - 60000, // buffer 1 min
    };
    return data.tenant_access_token;
  }

  async sendMessage(params: {
    appId: string;
    appSecret: string;
    receiveId: string;
    text: string;
    receiveIdType?: string;
  }) {
    const token = await this.getTenantAccessToken(params.appId, params.appSecret);
    const receiveIdType = params.receiveIdType || "open_id";
    const url = `https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=${receiveIdType}`;

    // Feishu text content must be a JSON string inside the JSON body
    const content = JSON.stringify({ text: params.text });

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        receive_id: params.receiveId,
        msg_type: "text",
        content: content,
      }),
    });

    if (!res.ok) {
       const text = await res.text();
       throw new Error(`Feishu send error: ${res.status} ${text}`);
    }
    
    const data: any = await res.json();
    if (data.code !== 0) {
        throw new Error(`Feishu send API error: ${data.msg}`);
    }
    return data.data;
  }
}

let runtime: FeishuRuntime | undefined;

export function getFeishuRuntime() {
  if (!runtime) {
    runtime = new FeishuRuntime();
  }
  return runtime;
}
