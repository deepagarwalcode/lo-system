export function logInfo(event: string, meta: Record<string, unknown> = {}): void {
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ level: "info", event, ...meta, at: new Date().toISOString() }));
}

export function logError(event: string, error: unknown, meta: Record<string, unknown> = {}): void {
  const err = error instanceof Error ? error : new Error(String(error));
  // eslint-disable-next-line no-console
  console.error(
    JSON.stringify({
      level: "error",
      event,
      message: err.message,
      stack: err.stack,
      ...meta,
      at: new Date().toISOString()
    })
  );
}
