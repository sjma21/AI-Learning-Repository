import { v4 as uuidv4 } from "uuid";
import type { AuditEventType, AuditLogEntry } from "../types/index.js";
import { logger } from "./logger.js";

const MAX_AUDIT_ENTRIES = 10_000;
const auditStore: AuditLogEntry[] = [];

export function writeAuditLog(
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): AuditLogEntry {
  const record: AuditLogEntry = {
    ...entry,
    id: uuidv4(),
    timestamp: new Date(),
  };

  auditStore.push(record);
  if (auditStore.length > MAX_AUDIT_ENTRIES) {
    auditStore.shift();
  }

  logger.info(
    {
      auditId: record.id,
      traceId: record.traceId,
      userId: record.userId,
      eventType: record.eventType,
    },
    "audit_event"
  );

  return record;
}

export function getAuditLogs(filters?: {
  userId?: string;
  traceId?: string;
  eventType?: AuditEventType;
  limit?: number;
}): AuditLogEntry[] {
  let results = [...auditStore];

  if (filters?.userId) {
    results = results.filter((e) => e.userId === filters.userId);
  }
  if (filters?.traceId) {
    results = results.filter((e) => e.traceId === filters.traceId);
  }
  if (filters?.eventType) {
    results = results.filter((e) => e.eventType === filters.eventType);
  }

  const limit = filters?.limit ?? 100;
  return results.slice(-limit).reverse();
}
