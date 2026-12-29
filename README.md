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

Apple Home has no electricity or gas meter. The values are shown as light sensors, so Home displays "lux" after them:

| Sensor | "lux" means | Option |
| --- | --- | --- |
| Power Usage | watts | `showPower` |
| Power Return | watts | `showReturn` |
| Gas Last Hour | litres | `showGasHour` |
| Gas Today | litres (1000 = 1 m³) | `showGasToday` |
| Gas Meter | m³ | `showGasTotal` |

Set an option to `false` to hide that sensor. `pollInterval` sets how often the meter is read, in seconds (default 10).

## Good to know

- Gas usage is counted from the moment you install the plugin, so the first day is not complete.
- Gas values change less often than electricity, because the gas meter only sends a new reading every few minutes, or once an hour on older meters.
- Home shows the lowest possible value, 0.0001 lux, when a value is zero.

## Nederlands

Bekijk je stroomverbruik, teruglevering **en gasverbruik** van de HomeWizard P1-meter in Apple Woning. De plugin leest de meter uit via de lokale API, zonder cloudaccount. Dit is geen officiële plugin van HomeWizard.

1. Zet in de HomeWizard Energy-app bij je P1-meter de **lokale API** aan.
2. Installeer `homebridge-homewizard-p1` in Homebridge.
3. Vul het adres van je P1-meter in en herstart Homebridge.

Apple Woning kent geen stroom- of gasmeter. Daarom staat er "lux" achter de waarden: bij stroom is dat watt, bij Gas Last Hour en Gas Today liter en bij Gas Meter m³. Je kunt de sensoren in Woning zelf een Nederlandse naam geven.

## License

[MIT](LICENSE)
