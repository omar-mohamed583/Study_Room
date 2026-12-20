export function queryKeyForEndpoint(endpoint: string | undefined) {
  if (!endpoint) return ["missing-event-endpoint"] as const;

  return endpoint;
}
