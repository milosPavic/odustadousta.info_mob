# Od usta do usta Mobile

Expo aplikacija za Android i iOS koja prikazuje `https://www.odustadousta.info/` kroz native WebView.

## Pokretanje

```sh
npm install
npm start
```

## Native build

```sh
npm run android
npm run ios
```

Za EAS build:

```sh
npx eas build --platform android
npx eas build --platform ios
```

## Sertifikati

Sertifikati nisu upisani u projekat i ne treba ih commitovati.

Za Android postojeći keystore možeš dodati kroz EAS credentials:

```sh
npx eas credentials -p android
```

Za Apple koristi svoj Apple Developer nalog i svoje certificate/profiles kroz:

```sh
npx eas credentials -p ios
```
