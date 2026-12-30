# Irondash

Magyar nyelvű Garmin-edződashboard. Privát Grok Build app: a belépést a platform adja, saját login nincs. A közzétett cím továbbra is garmindash.

## Garmin kapcsolat

A live adat a **Garmin Connect Personal API**-n jön. A kulcs neve: `GARMIN_PERSONAL_API_KEY`.

1. Garmin Connect → [Personal API Key](https://connect.garmin.com/app/settings/personalApiToken)
2. A kulcsot az [Apps → App Secrets](https://cursor.com/dashboard/apps/security/secrets) oldalon add meg. Chatbe ne másold.
3. A közzétett appban: **Garmin csatlakozás → Adatok szinkronizálása**

Ezen a fejlesztőgépen a titok nincs jelen; a felület mintaadattal vagy FIT/GPX/CSV importtal működik.

Az edzésterv és a betekintések a napló (terhelés, alvás, HRV) alapján, szabálymotorral készülnek. Nem orvosi tanács.

## Oldalak

Áttekintés, tevékenységek, edzésterhelés, pulzus/HRV, alvás, Body Battery, lépések, egészségi mutatók, testösszetétel, versenyek, AI edzésterv, betekintések, csatlakozás.
