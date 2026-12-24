import {
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
} from "expo-iap";

import { setEntitlement } from "@/data/repositories/entitlementRepository";
import { ENTITLEMENT_REMOVE_ADS } from "@/domain/entitlements";
import { purchaseService, REMOVE_ADS_PRODUCT_ID } from "@/services/purchaseService";

jest.mock("expo-iap", () => ({
  ErrorCode: { UserCancelled: "user-cancelled" },
  finishTransaction: jest.fn(async () => undefined),
  getAvailablePurchases: jest.fn(async () => []),
  initConnection: jest.fn(async () => true),
  purchaseErrorListener: jest.fn(),
  purchaseUpdatedListener: jest.fn(),
  requestPurchase: jest.fn(async () => null),
  restorePurchases: jest.fn(async () => undefined),
}));
jest.mock("@/data/repositories/entitlementRepository", () => ({
  getCachedEntitlements: jest.fn(),
  setEntitlement: jest.fn(async () => undefined),
}));

function storeReports(purchase: Record<string, unknown>) {
  jest
    .mocked(getAvailablePurchases)
    .mockResolvedValue([{ productId: REMOVE_ADS_PRODUCT_ID, ...purchase }] as never);
}

/** The listeners are wired once per session, so capture them before mocks are cleared. */
let emitUpdate: (purchase: Record<string, unknown>) => Promise<void>;
let emitError: (error: Record<string, unknown>) => void;

/** Let the purchase request reach the store before it answers. */
const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

const paid = {
  productId: REMOVE_ADS_PRODUCT_ID,
  purchaseState: "purchased",
  isAcknowledgedAndroid: false,
};

beforeEach(() => jest.clearAllMocks());

describe("purchaseService", () => {
  // Runs first: a session starts unconnected, and this is the only way to see that.
  it("retries the store connection after a failed attempt", async () => {
    jest.mocked(initConnection).mockRejectedValueOnce(new Error("billing unavailable"));
    expect(await purchaseService.purchaseRemoveAds()).toBe(false);
    expect(requestPurchase).not.toHaveBeenCalled();

    await purchaseService.refreshEntitlements();
    expect(initConnection).toHaveBeenCalledTimes(2);
    expect(purchaseUpdatedListener).toHaveBeenCalledTimes(1);
    emitUpdate = jest.mocked(purchaseUpdatedListener).mock.calls[0]![0] as never;
    emitError = jest.mocked(purchaseErrorListener).mock.calls[0]![0] as never;
    jest.clearAllMocks();
  });

  it("grants, acknowledges and announces a completed purchase", async () => {
    const onGranted = jest.fn();
    purchaseService.setOnGranted(onGranted);
    const result = purchaseService.purchaseRemoveAds();
    await flush();
    await emitUpdate(paid);
    expect(await result).toBe(true);
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
    expect(finishTransaction).toHaveBeenCalledWith({
      purchase: paid,
      isConsumable: false,
    });
    expect(onGranted).toHaveBeenCalledTimes(1);
  });

  it("still grants a paid purchase when acknowledging it fails", async () => {
    jest.mocked(finishTransaction).mockRejectedValueOnce(new Error("offline"));
    jest.spyOn(console, "warn").mockImplementationOnce(() => undefined);
    const result = purchaseService.purchaseRemoveAds();
    await flush();
    await emitUpdate(paid);
    expect(await result).toBe(true);
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("stops waiting on a pending payment, then grants it when it clears", async () => {
    const result = purchaseService.purchaseRemoveAds();
    await flush();
    await emitUpdate({ ...paid, purchaseState: "pending" });
    expect(await result).toBe(false);
    expect(setEntitlement).not.toHaveBeenCalled();
    await emitUpdate(paid);
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("grants nothing when the player cancels", async () => {
    const result = purchaseService.purchaseRemoveAds();
    await flush();
    emitError({ code: "user-cancelled" });
    expect(await result).toBe(false);
    expect(setEntitlement).not.toHaveBeenCalled();
  });

  it("restores an acknowledged Play purchase without acknowledging it again", async () => {
    storeReports({ purchaseState: "purchased", isAcknowledgedAndroid: true });
    await purchaseService.restorePurchases();
    expect(finishTransaction).not.toHaveBeenCalled();
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("acknowledges a Play purchase that cleared while the app was closed", async () => {
    storeReports({ purchaseState: "purchased", isAcknowledgedAndroid: false });
    await purchaseService.refreshEntitlements();
    expect(finishTransaction).toHaveBeenCalledTimes(1);
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("does not acknowledge a purchase twice", async () => {
    storeReports({ purchaseState: "purchased", isAcknowledgedAndroid: true });
    await purchaseService.refreshEntitlements();
    expect(finishTransaction).not.toHaveBeenCalled();
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("caches an App Store purchase without finishing it again", async () => {
    storeReports({ purchaseState: "purchased" });
    await purchaseService.refreshEntitlements();
    expect(finishTransaction).not.toHaveBeenCalled();
    expect(setEntitlement).toHaveBeenCalledWith(ENTITLEMENT_REMOVE_ADS, true);
  });

  it("grants nothing while payment is pending", async () => {
    storeReports({ purchaseState: "pending", isAcknowledgedAndroid: false });
    await purchaseService.refreshEntitlements();
    await purchaseService.restorePurchases();
    expect(finishTransaction).not.toHaveBeenCalled();
    expect(setEntitlement).not.toHaveBeenCalled();
  });
});
