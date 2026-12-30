export type ChallengeMode = "strict" | "builder";

export type BillingPlan = "free" | "pass_90d";

export type BillingStatus = "active" | "expired" | "none";

export type BillingEntitlement = {
  plan: BillingPlan;
  status: BillingStatus;
  validUntil: number | null; // epoch ms
  cashfreeOrderId?: string | null;
  updatedAt?: number;
};

export const FREE_MAX_RULES = 5;
export const PASS_PRICE_INR = 149;
export const PASS_DURATION_DAYS = 90;

export function isPassActive(entitlement?: BillingEntitlement | null): boolean {
  if (!entitlement) return false;
  return (
    entitlement.plan === "pass_90d" &&
    entitlement.status === "active" &&
    typeof entitlement.validUntil === "number" &&
    entitlement.validUntil > Date.now()
  );
}

export type EntitlementFlags = {
  isPass: boolean;
  maxDailyRules: number;
  canAddUnlimitedRules: boolean;
  canViewAttemptArchive: boolean;
  canUsePhotoVault: boolean;
  canRemoveWatermark: boolean;
  canUseCustomTimer: boolean;
  canExportCsvPdf: boolean;
  canUseGracePass: boolean;
};

export function getEntitlementFlags(
  entitlement?: BillingEntitlement | null,
): EntitlementFlags {
  const isPass = isPassActive(entitlement);
  return {
    isPass,
    maxDailyRules: isPass ? Infinity : FREE_MAX_RULES,
    canAddUnlimitedRules: isPass,
    canViewAttemptArchive: isPass,
    canUsePhotoVault: isPass,
    canRemoveWatermark: isPass,
    canUseCustomTimer: isPass,
    canExportCsvPdf: isPass,
    canUseGracePass: isPass,
  };
}
