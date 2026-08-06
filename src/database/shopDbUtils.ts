export function getShopDatabaseName(shopId: string): string { return "dukanflow_shop_" + shopId.replace(/[^a-zA-Z0-9_]/g, "_"); }
