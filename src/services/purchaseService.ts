import {
  ErrorCode,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  type Purchase,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases as restoreNativePurchases,
} from "expo-iap";

import { getCachedEntitlements, setEntitlement } from "@/data/repositories/entitlementRepository";
import { ENTITLEMENT_REMOVE_ADS, type EntitlementMap } from "@/domain/entitlements";

/**
 * App Store / Play Store product id for the one-time, non-consumable "Remove
 * Ads" purchase. Must match the product configured in App Store Connect and Play
 * Console. Distinct from the local entitlement key
 * (`ENTITLEMENT_REMOVE_ADS`) we cache in SQLite — this is the *store* id.
 */
export const REMOVE_ADS_PRODUCT_ID = "com.barrymichaeldoyle.sudokuoffline.remove_ads";

/** Give up on a purchase that never resolves (e.g. the modal was dismissed by the OS). */
const PURCHASE_TIMEOUT_MS = 120_000;

/**
 * Purchase boundary, backed by `expo-iap` (StoreKit 2 on iOS, Play Billing on
 * Android). Cached entitlements in SQLite remain the offline source of truth;
 * this service reconciles them with the store on purchase / restore / refresh.
 *
 * `requestPurchase` is *event-based* — the outcome arrives via the
 * `purchaseUpdatedListener` / `purchaseErrorListener`, never the return value —
 * so we keep one set of listeners alive for the session and resolve the in-flight
 * purchase promise from there. The web build uses `purchaseService.web.ts`, which
 * stubs all of this out (no native store SDK in the browser).
 */
export type PurchaseService = {
  getCachedEntitlements(): Promise<EntitlementMap>;
  refreshEntitlements(): Promise<void>;
  purchaseRemoveAds(): Promise<boolean>;
  restorePurchases(): Promise<void>;
  /** Called whenever a purchase is granted, including one that outlives its request. */
  setOnGranted(callback: () => void): void;
};

let connection: Promise<void> | null = null;
let listening = false;
let onGranted: (() => void) | null = null;
/** Resolver for the purchase currently awaiting a store callback, if any. */
let pendingPurchaseResolve: ((ok: boolean) => void) | null = null;

/**
 * The paid-for "Remove Ads" purchase among those the store reports, if any. Play
 * also reports purchases whose payment has not cleared yet; those grant nothing.
 */
function findOwned(purchases: Purchase[]): Purchase | undefined {
  return purchases.find(
    (p) => p.productId === REMOVE_ADS_PRODUCT_ID && p.purchaseState !== "pending",
  );
}

/**
 * Cache the entitlement, then finish the transaction. In that order, so a paying
 * player gets what they bought even if the store cannot be reached to finish it;
 * the next launch finishes it instead (StoreKit replays it, and
 * `refreshEntitlements` acknowledges it on Play).
 */
async function grant(purchase: Purchase): Promise<void> {
  await setEntitlement(ENTITLEMENT_REMOVE_ADS, true);
  onGranted?.();
  if ("isAcknowledgedAndroid" in purchase && purchase.isAcknowledgedAndroid === true) {
    return;
  }
  try {
    await finishTransaction({ purchase, isConsumable: false });
  } catch (error) {
    console.warn("[purchase] could not finish the transaction yet", error);
  }
}

/**
 * Wire the purchase listeners, once per session. The update listener also handles
 * StoreKit replaying unfinished transactions on connect, so an interrupted
 * purchase is still granted on next launch.
 */
function listen(): void {
  if (listening) {
    return;
  }
  listening = true;
  purchaseUpdatedListener(async (purchase) => {
    if (purchase.productId !== REMOVE_ADS_PRODUCT_ID) {
      return;
    }
    // Payment has not cleared (Ask to Buy, cash payment). Stop waiting for it; it
    // is granted by a later update or by the refresh on a later launch.
    if (purchase.purchaseState === "pending") {
      pendingPurchaseResolve?.(false);
      return;
    }
    try {
      await grant(purchase);
      pendingPurchaseResolve?.(true);
    } catch {
      pendingPurchaseResolve?.(false);
    }
  });
  purchaseErrorListener((error) => {
    if (error.code !== ErrorCode.UserCancelled) {
      console.warn("[purchase] error", error.code, error.message);
    }
    pendingPurchaseResolve?.(false);
  });
}

/** Connect to the store once per session. A failed attempt is retried on the next call. */
function ensureConnected(): Promise<void> {
  if (!connection) {
    listen();
    connection = initConnection().then(
      () => undefined,
      (error: unknown) => {
        connection = null;
        throw error;
      },
    );
  }
  return connection;
}

export const purchaseService: PurchaseService = {
  getCachedEntitlements,

  setOnGranted(callback) {
    onGranted = callback;
  },

  async refreshEntitlements() {
    await ensureConnected();
    const owned = findOwned(await getAvailablePurchases());
    if (!owned) {
      return;
    }
    // Play refunds a purchase that is not acknowledged within three days, and
    // does not replay one that cleared while the app was closed, so finish it here.
    if ("isAcknowledgedAndroid" in owned && owned.isAcknowledgedAndroid === false) {
      await grant(owned);
    } else {
      await setEntitlement(ENTITLEMENT_REMOVE_ADS, true);
    }
  },

  async purchaseRemoveAds() {
    try {
      await ensureConnected();
    } catch {
      return false;
    }
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) {
          return;
        }
        settled = true;
        pendingPurchaseResolve = null;
        clearTimeout(timer);
        resolve(ok);
      };
      const timer = setTimeout(() => done(false), PURCHASE_TIMEOUT_MS);
      pendingPurchaseResolve = done;
      requestPurchase({
        request: {
          apple: { sku: REMOVE_ADS_PRODUCT_ID },
          google: { skus: [REMOVE_ADS_PRODUCT_ID] },
        },
        type: "in-app",
      }).catch(() => done(false));
    });
  },

  async restorePurchases() {
    await ensureConnected();
    try {
      await restoreNativePurchases();
    } catch {
      // Best-effort sync; fall through to reading what the store has on file.
    }
    const owned = findOwned(await getAvailablePurchases());
    if (owned) {
      await grant(owned);
    }
  },
};
