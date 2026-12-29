const ENERGY_INTERVAL = 60 * 1000;

/** Converts an /api/v1/data response to Matter units: mW and mWh. */
export function toMatter(data) {
  const milli = (value, factor) => (Number.isFinite(value) ? Math.round(value * factor) : null);
  const energy = (kwh) => (Number.isFinite(kwh) ? { energy: milli(kwh, 1_000_000) } : null);
  return {
    power: { activePower: milli(data.active_power_w, 1000) },
    energy: {
      cumulativeEnergyImported: energy(data.total_power_import_kwh),
      cumulativeEnergyExported: energy(data.total_power_export_kwh),
    },
  };
}

/** Publishes the P1 Meter as a Matter electrical meter, when the bridge has Matter turned on. */
export class MatterMeter {
  constructor(log, api, plugin, platform, enabled) {
    this.log = log;
    this.api = api;
    this.plugin = plugin;
    this.platform = platform;
    this.enabled = enabled;
    this.uuid = api.hap.uuid.generate(`${plugin}:electrical-meter`);
    this.energySentAt = 0;
  }

  async removeIfDisabled(accessory) {
    if (this.enabled || !accessory) return;
    try {
      await this.api.matter?.unregisterPlatformAccessories(this.plugin, this.platform, [accessory]);
    } catch (error) {
      this.log.warn(`Matter meter not removed: ${error.message}`);
    }
  }

  async update(data) {
    const matter = this.api.matter;
    if (!this.enabled || !matter?.deviceTypes?.ElectricalMeter) return;
    const { power, energy } = toMatter(data);
    try {
      if (!this.registered) {
        await matter.registerPlatformAccessories(this.plugin, this.platform, [{
          UUID: this.uuid,
          displayName: 'P1 Meter',
          deviceType: matter.deviceTypes.ElectricalMeter,
          manufacturer: 'HomeWizard',
          model: 'HWE-P1',
          serialNumber: 'P1-electricity',
          context: {},
          clusters: { electricalPowerMeasurement: power, electricalEnergyMeasurement: energy },
        }]);
        this.registered = true;
        this.energySentAt = Date.now();
        return;
      }
      await matter.updateAccessoryState(this.uuid, 'electricalPowerMeasurement', power);
      // Every energy update is pushed to all controllers, so send it once a minute.
      if (Date.now() - this.energySentAt >= ENERGY_INTERVAL) {
        await matter.updateAccessoryState(this.uuid, 'electricalEnergyMeasurement', energy);
        this.energySentAt = Date.now();
      }
      this.failed = false;
    } catch (error) {
      if (!this.failed) this.log.warn(`Matter meter not updated: ${error.message}`);
      this.failed = true;
    }
  }
}
