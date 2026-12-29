import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { GasTracker, readGas } from './gas.js';
import { MatterMeter } from './meter.js';

const PLUGIN = 'homebridge-homewizard-p1';
const PLATFORM = 'HomeWizardP1';

const SENSORS = [
  { id: 'power', name: 'Power Usage', option: 'showPower' },
  { id: 'return', name: 'Power Return', option: 'showReturn' },
  { id: 'gasHour', name: 'Gas Last Hour', option: 'showGasHour' },
  { id: 'gasToday', name: 'Gas Today', option: 'showGasToday' },
  { id: 'gasTotal', name: 'Gas Meter', option: 'showGasTotal' },
];

class HomeWizardP1 {
  constructor(log, config, api) {
    this.log = log;
    this.config = config ?? {};
    this.api = api;
    this.cached = new Map();
    this.services = new Map();
    this.online = null;
    this.stopped = false;
    this.host = String(this.config.host ?? '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    this.stateFile = join(api.user.storagePath(), 'homewizard-p1.json');
    api.on('didFinishLaunching', () => this.start());
    api.on('shutdown', () => {
      this.stopped = true;
      clearTimeout(this.timer);
    });
  }

  configureAccessory(accessory) {
    this.cached.set(accessory.UUID, accessory);
  }

  configureMatterAccessory(accessory) {
    this.cachedMeter = accessory;
  }

  async start() {
    if (!this.host) {
      this.log.error('Enter the address of your P1 Meter in the plugin settings.');
      return;
    }
    let state;
    try {
      state = JSON.parse(await readFile(this.stateFile, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') this.log.warn(`Could not read saved gas readings: ${error.message}`);
    }
    this.gas = new GasTracker(state);
    this.setupSensors();
    this.meter = new MatterMeter(this.log, this.api, PLUGIN, PLATFORM, this.config.showEnergyMeter !== false);
    await this.meter.removeIfDisabled(this.cachedMeter);
    await this.poll();
  }

  setupSensors() {
    const { Service, Characteristic, uuid } = this.api.hap;
    for (const sensor of SENSORS) {
      const id = uuid.generate(`${PLUGIN}:${sensor.id}`);
      let accessory = this.cached.get(id);
      if (this.config[sensor.option] === false) {
        if (accessory) this.api.unregisterPlatformAccessories(PLUGIN, PLATFORM, [accessory]);
        continue;
      }
      const isNew = !accessory;
      accessory ??= new this.api.platformAccessory(sensor.name, id);
      accessory.getService(Service.AccessoryInformation)
        .setCharacteristic(Characteristic.Manufacturer, 'HomeWizard')
        .setCharacteristic(Characteristic.Model, 'HWE-P1')
        .setCharacteristic(Characteristic.SerialNumber, `P1-${sensor.id}`);
      const service = accessory.getService(Service.LightSensor)
        ?? accessory.addService(Service.LightSensor, sensor.name);
      this.services.set(sensor.id, service);
      if (isNew) this.api.registerPlatformAccessories(PLUGIN, PLATFORM, [accessory]);
    }
  }

  async poll() {
    try {
      const response = await fetch(`http://${this.host}/api/v1/data`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await this.update(await response.json());
      if (this.online !== true) this.log.info('Connected to the P1 Meter.');
      this.setOnline(true);
    } catch (error) {
      // Report only the first failure, to keep the log readable.
      if (this.online !== false) {
        this.log.error(`Could not read the P1 Meter: ${error.cause?.message ?? error.message}`);
      }
      this.setOnline(false);
    }
    if (this.stopped) return;
    const seconds = Math.max(1, Number(this.config.pollInterval) || 10);
    this.timer = setTimeout(() => this.poll(), seconds * 1000);
  }

  async update(data) {
    const watt = data.active_power_w;
    if (Number.isFinite(watt)) {
      this.show('power', Math.max(0, watt));
      this.show('return', Math.max(0, -watt));
    }
    await this.meter.update(data);
    const reading = readGas(data);
    if (!reading) {
      if (!this.gasWarned) this.log.warn('The P1 Meter does not report a gas reading.');
      this.gasWarned = true;
      return;
    }
    const changed = this.gas.add(reading);
    const usage = this.gas.usage();
    this.show('gasHour', usage.hourM3);
    this.show('gasToday', usage.todayM3);
    this.show('gasTotal', usage.totalM3);
    this.log.debug(`${watt} W, gas ${JSON.stringify(usage)}`);
    if (changed) {
      await writeFile(this.stateFile, JSON.stringify(this.gas.state))
        .catch((error) => this.log.warn(`Could not save the gas reading: ${error.message}`));
    }
  }

  show(id, value) {
    // HomeKit only allows 0.0001 to 100000 lux.
    this.services.get(id)?.updateCharacteristic(
      this.api.hap.Characteristic.CurrentAmbientLightLevel,
      Math.min(100000, Math.max(0.0001, value)),
    );
  }

  setOnline(online) {
    this.online = online;
    for (const service of this.services.values()) {
      service.updateCharacteristic(this.api.hap.Characteristic.StatusActive, online);
    }
  }
}

export default (api) => api.registerPlatform(PLUGIN, PLATFORM, HomeWizardP1);
