import { handleInquiryRequest } from './inquiry.mjs';
import type { InquiryEnv } from './inquiry';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface Env extends InquiryEnv {
  ASSETS: AssetsBinding;
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/inquiry') {
      return handleInquiryRequest(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
