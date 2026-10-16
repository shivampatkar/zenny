export type CaptureSource = "sms" | "app";

export type ParseStatus = "new" | "parsed" | "partial" | "unparsed" | "ignored";

export interface RawCapture {
  id: number | string;
  source: CaptureSource;
  sender: string; // SMS sender id (e.g. "AX-KOTAKB-S") or app package name
  title?: string | null;
  body: string;
  received_at: number; // epoch ms
  parse_status: ParseStatus;
  parsed_json?: string | null;
  transaction_id?: string | null;
  error?: string | null;
}

export interface ParsedTransaction {
  source: CaptureSource;
  amountPaise: number;
  direction: "out" | "in";
  last4?: string | null;
  merchant?: string | null;
  merchantKey?: string | null;
  upiRef?: string | null;
  date?: string | null; // YYYY-MM-DD
  occurredAt: string; // ISO string
  rawText: string;
}

export interface NativeCapturePayload {
  id: string;
  source: CaptureSource;
  sender: string;
  title?: string;
  body: string;
  receivedAt: number;
}

export interface PermissionStatus {
  hasSmsPermission: boolean;
  hasNotificationListenerPermission: boolean;
  isIgnoringBatteryOptimizations?: boolean;
}
