# homebridge-homewizard-p1

See your electricity usage, solar return **and gas usage** from the [HomeWizard P1 Meter](https://www.homewizard.com/p1-meter/) in Apple Home. The plugin reads the meter through its local API, without a cloud account.

> This is an unofficial plugin. It is not made or supported by HomeWizard.

[Nederlands](#nederlands)

## Setup

1. In the HomeWizard Energy app, open the settings of your P1 Meter and turn on the **local API**.
2. Install `homebridge-homewizard-p1` in the Homebridge UI.
3. Enter the address of your P1 Meter in the plugin settings and restart Homebridge.

```json
{
  "platform": "HomeWizardP1",
  "name": "HomeWizard P1",
  "host": "p1meter-xxxxxx.local"
}
```

## Sensors

These sensors work on every version of Apple Home. HomeKit has no sensor type for electricity or gas, so they are light sensors and Home displays "lux" after them:

| Sensor | "lux" means | Option |
| --- | --- | --- |
| Power Usage | watts | `showPower` |
| Power Return | watts | `showReturn` |
| Gas Last Hour | m³ | `showGasHour` |
| Gas Today | m³ | `showGasToday` |
| Gas Meter | m³ | `showGasTotal` |

Set an option to `false` to hide that sensor. `pollInterval` sets how often the meter is read, in seconds (default 10).

## Electricity in kWh (Matter)

The plugin can also publish the P1 Meter as a real electricity meter, with watts and kWh in the **Energy** section of Apple Home. There is no gas meter for Apple Home yet, so gas stays a light sensor.

You need Homebridge 2, iOS 27 and a home hub (HomePod or Apple TV) on version 27.

1. Turn on Matter for the bridge that runs this plugin, in the Homebridge UI, and restart Homebridge.
2. Add the bridge to Apple Home with the Matter code from the Homebridge UI. This code is separate from the HomeKit code.

Set `showEnergyMeter` to `false` to turn this off.

## Good to know

- Gas usage is counted from the moment you install the plugin, so the first day is not complete.
- Gas values change less often than electricity, because the gas meter only sends a new reading every few minutes, or once an hour on older meters.
- Home shows the lowest possible value, 0.0001 lux, when a value is zero.

## Nederlands

Bekijk je stroomverbruik, teruglevering **en gasverbruik** van de HomeWizard P1-meter in Apple Woning. De plugin leest de meter uit via de lokale API, zonder cloudaccount. Dit is geen officiële plugin van HomeWizard.

1. Zet in de HomeWizard Energy-app bij je P1-meter de **lokale API** aan.
2. Installeer `homebridge-homewizard-p1` in Homebridge.
3. Vul het adres van je P1-meter in en herstart Homebridge.

Apple Woning kent geen stroom- of gasmeter. Daarom staat er "lux" achter de waarden: bij stroom is dat watt en bij gas m³. Je kunt de sensoren in Woning zelf een Nederlandse naam geven.

Met Homebridge 2, iOS 27 en een woninghub kun je stroom ook als echte meter in kWh zien, bij Energie in Woning. Zet daarvoor Matter aan voor de bridge in Homebridge en voeg de bridge met de Matter-code toe aan Woning.

## License

[MIT](LICENSE)
