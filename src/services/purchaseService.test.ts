import { finishTransaction, getAvailablePurchases } from "expo-iap";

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
  requestPurchase: jest.fn(),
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

beforeEach(() => jest.clearAllMocks());

describe("purchaseService", () => {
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
