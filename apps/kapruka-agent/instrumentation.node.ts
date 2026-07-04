/**
 * Next.js instrumentation hook.
 *
 * Called once on server startup. Sets up:
 *   1. OpenTelemetry TracerProvider + MeterProvider (OTLP/HTTP exporters)
 *   2. Sigil client singleton (triggers lazy init)
 *
 * The OTel providers read OTEL_EXPORTER_OTLP_ENDPOINT and
 * OTEL_EXPORTER_OTLP_HEADERS env vars automatically.
 *
 * This file is a no-op when SIGIL_ENDPOINT is not set.
 */
export async function register() {
  // Only run in the Node.js runtime (Next.js calls register() on both 'nodejs' and 'edge' runtimes)
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const endpoint = process.env.SIGIL_ENDPOINT
  if (!endpoint) {
    console.log('[instrumentation] SIGIL_ENDPOINT not set — skipping OTel + Sigil setup')
    return
  }

  try {
    const { trace, metrics } = await import('@opentelemetry/api')
    const { NodeTracerProvider } = await import('@opentelemetry/sdk-trace-node')
    const { BatchSpanProcessor } = await import('@opentelemetry/sdk-trace-base')
    const { OTLPTraceExporter } = await import('@opentelemetry/exporter-trace-otlp-http')
    const { MeterProvider, PeriodicExportingMetricReader } =
      await import('@opentelemetry/sdk-metrics')
    const { OTLPMetricExporter } = await import('@opentelemetry/exporter-metrics-otlp-http')
    const { resourceFromAttributes } = await import('@opentelemetry/resources')
    const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } =
      await import('@opentelemetry/semantic-conventions')

    const resource = resourceFromAttributes({
      [ATTR_SERVICE_NAME]: 'kalpa-agent',
      [ATTR_SERVICE_VERSION]: '0.1.0',
    })

    // Traces
    const traceExporter = new OTLPTraceExporter()
    const tracerProvider = new NodeTracerProvider({
      resource,
      spanProcessors: [new BatchSpanProcessor(traceExporter)],
    })
    tracerProvider.register()
    console.log('[instrumentation] TracerProvider registered')

    // Metrics
    const metricExporter = new OTLPMetricExporter()
    const meterProvider = new MeterProvider({
      resource,
      readers: [new PeriodicExportingMetricReader({ exporter: metricExporter })],
    })
    metrics.setGlobalMeterProvider(meterProvider)
    console.log('[instrumentation] MeterProvider registered')

    // Pre-warm the Sigil client singleton
    const { getSigilClient } = await import('./lib/sigil')
    getSigilClient()

    // Graceful shutdown
    const shutdown = async () => {
      const { shutdownSigil } = await import('./lib/sigil')
      await shutdownSigil()
      await tracerProvider.shutdown()
      await meterProvider.shutdown()
      console.log('[instrumentation] All providers shut down')
    }

    process.on('SIGTERM', () => void shutdown())
    process.on('SIGINT', () => void shutdown())
  } catch (err) {
    console.error(
      '[instrumentation] OTel/Sigil setup failed:',
      err instanceof Error ? err.message : err,
    )
  }
}
