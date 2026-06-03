/**
 * Composite valued_asset_id format: "{collateralId}__{facilityId}"
 * For display purposes we always show only the collateral part.
 */
export function displayAssetId(valuedAssetId: string | null | undefined): string {
  if (!valuedAssetId) return '';
  const sepIdx = valuedAssetId.indexOf('__');
  return sepIdx !== -1 ? valuedAssetId.slice(0, sepIdx) : valuedAssetId;
}
