import type { Requester } from "./requester";

export type AppHeaders = Record<string, string | string[] | undefined>;

export type AppRequest = {
  method?: string;
  url?: string;
  headers: AppHeaders;
  requester?: Requester;
  requestId?: string;
};
