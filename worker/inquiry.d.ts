export type InquiryChannel = 'email' | 'feishu' | 'wecom' | 'wechat';

export interface InquiryEnv {
  RESEND_API_KEY?: string;
  RESEND_API_URL?: string;
  INQUIRY_TO_EMAIL?: string;
  INQUIRY_FROM_EMAIL?: string;
  FEISHU_WEBHOOK_URL?: string;
  FEISHU_WEBHOOK_SECRET?: string;
  WECOM_WEBHOOK_URL?: string;
  SERVERCHAN_SENDKEY?: string;
  SERVERCHAN_API_BASE?: string;
}

export function getConfiguredChannels(env?: InquiryEnv): InquiryChannel[];
export function computeFeishuSignature(timestamp: string, secret: string): Promise<string>;
export function handleInquiryRequest(request: Request, env?: InquiryEnv): Promise<Response>;
