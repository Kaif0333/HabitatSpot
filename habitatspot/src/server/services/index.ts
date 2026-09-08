/**
 * The service register, in one import.
 *
 * Plain English: everything HabitatSpot needs from outside — email, the map,
 * the satellite picture, address lookup, the bot check, exchange rates, error
 * capture, payments and backups — is reached through this folder and nowhere
 * else. No page, component or job ever calls a company directly.
 *
 * Three rules hold the folder together:
 *
 *  1. **Named once.** `registry.ts` is the only place a company's name, region
 *     and monthly cost is written. The processors table on the privacy page is
 *     printed from it, so the page can never fall behind what we really use.
 *  2. **Loud when it is not set up.** Every service hands back either a working
 *     object or a stub whose methods refuse with a message naming the missing
 *     setting. Nothing silently does nothing.
 *  3. **Nothing leaves that should not.** The map and address lookup are
 *     proxied through our own domain so no company learns who is reading;
 *     fonts are our own files; error capture is our own table and scrubs
 *     anything personal before it writes a line.
 *
 * Swapping a company is one file: change its module, change its row in the
 * register, and the privacy page, the start-up check and `.env.example` follow.
 */

export {
  SERVICE_REGISTER,
  serviceById,
  allSettingNames,
} from "./registry";
export type {
  ServiceDueBy,
  ServiceId,
  ServiceReach,
  ServiceRecord,
  ServiceSetting,
  SettingName,
} from "./registry";

export {
  ServiceNotConfiguredError,
  isConfigured,
  isServiceNotConfigured,
  missingSettings,
  readSetting,
  servicesAwaitingSettings,
  settingOr,
} from "./config";

export { UpstreamError, isUpstreamError } from "./http";

export {
  checkRateLimit,
  callerKeyFrom,
  setRateLimiter,
} from "./rateLimit";
export type { RateBudget, RateDecision, RateLimiter } from "./rateLimit";

export { reportServiceConfiguration, serviceReport } from "./boot";
export type { ServiceGap, ServiceReport } from "./boot";

export { getEmailService } from "./email";
export type { EmailMessage, EmailService, SentEmail } from "./email";

export { getMapTilesService, rewriteStyleDocument } from "./mapTiles";
export type { MapAsset, MapTilesService } from "./mapTiles";

export { getSatelliteTilesService } from "./satelliteTiles";
export type {
  SatelliteTile,
  SatelliteTilesService,
  TileCoordinates,
} from "./satelliteTiles";

export { getAddressLookupService, addressLookupQuerySchema } from "./addressLookup";
export type {
  AddressLookupQuery,
  AddressLookupService,
  Place,
} from "./addressLookup";

export { getBotCheckService, GUARDED_ACTIONS } from "./botCheck";
export type { BotCheckResult, BotCheckService, GuardedAction } from "./botCheck";

export {
  getExchangeRatesService,
  ratesAreStale,
  RATES_STALE_AFTER_HOURS,
} from "./exchangeRates";
export type { ExchangeRates, ExchangeRatesService } from "./exchangeRates";

export { getErrorCaptureService, setErrorLogSink, scrub } from "./errorCapture";
export type {
  CapturedError,
  ErrorCaptureService,
  ErrorLogSink,
  ErrorSeverity,
} from "./errorCapture";

export { getPaymentsService } from "./payments";
export type {
  CheckoutRequest,
  CheckoutSession,
  PaymentsService,
  PurchaseKind,
} from "./payments";

export { getBackupsService } from "./backups";
export type { BackupsService, StoredBackup } from "./backups";
