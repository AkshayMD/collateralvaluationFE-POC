/**
 * Application Constants
 * Note: Asset types are loaded from config API via useAssetTypes() hook; do not hardcode here.
 */

export const ASSET_STATUSES = {
  ACTIVE: 'Active',
  DUE: 'Due',
  OVERDUE: 'Overdue',
  RELEASED: 'Released',
};

export const USER_ROLES = {
  VIEWER: 'Viewer',
  CREDIT: 'Credit',
  ADMIN: 'Admin',
};

export const VALUATION_METHODS = {
  MANUAL: 'Manual',
  SYSTEM: 'System',
};

export const VALUATION_CATEGORIES = {
  MANUAL: 'Manual Valuation',
  FORMULA: 'Formula-based Valuation',
  PRICE_TABLE: 'Admin Price Table Valuation',
  CONSTANT: 'Constant Valuation',
};

