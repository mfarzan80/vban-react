import { AgChartsEnterpriseModule } from 'ag-charts-enterprise';
import { ModuleRegistry } from 'ag-grid-community';
import { AllEnterpriseModule, LicenseManager } from 'ag-grid-enterprise';

/**
 * Registers every AG Grid feature once for the whole app.
 * The licence key is read from VITE_AG_GRID_LICENSE_KEY. Without a key AG Grid
 * Enterprise runs in trial mode (all features work, with a watermark and a console notice).
 */
export function setupDataGrid() {
  const licenseKey = import.meta.env?.VITE_AG_GRID_LICENSE_KEY as string | undefined;
  if (licenseKey) LicenseManager.setLicenseKey(licenseKey);

  ModuleRegistry.registerModules([AllEnterpriseModule.with(AgChartsEnterpriseModule)]);
}
