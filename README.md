# NOIR — Stories in Motion

Ein responsiver Streaming-Website-Prototyp mit dunklem Liquid-Glass-Look und Crimson-Red-Akzenten. Die Oberfläche zeigt Anime- und Manhwa-Beispielwelten, Suche, Genre-Filter, „Meine Liste“, einen Player-Dialog und ein Creator Studio.

## Lokal starten

Im Projektordner einen einfachen Webserver starten:

```bash
python3 -m http.server 8000
```

Danach `http://localhost:8000` öffnen. Für die lokale Vorschau lassen sich eigene Videodateien über **Creator Studio** hinzufügen. Die Videos werden im IndexedDB-Speicher dieses Browsers abgelegt und sind nur auf diesem Gerät und unter dieser Website-Adresse wieder auffindbar.

## Wichtige Produktionsgrenze

Dies ist eine Frontend-Vorschau, noch kein öffentlicher Video-Streamingdienst. GitHub Pages kann statische Dateien kostenlos über eine `github.io`-Adresse ausliefern, bietet aber keine sichere serverseitige Anmeldung oder Videoablage. Der lokale Upload ist daher kein Creator-Login und stellt Videos nicht anderen Zuschauern bereit.

Für einen echten Admin-Zugang per verifizierter E-Mail und öffentliche Uploads braucht es zusätzlich einen Auth-/Backend-Dienst mit serverseitiger Rollenprüfung und geschütztem Videospeicher. Die Admin-E-Mail darf nicht als Sicherheitsprüfung in den öffentlichen Browser-Code geschrieben werden. Vor einer echten Veröffentlichung müssen außerdem Nutzungsrechte, Alterskennzeichnungen und ein geeigneter Lösch-/Meldeprozess geklärt sein.

## GitHub Pages

Der Workflow unter `.github/workflows/deploy.yml` ist vorbereitet. Nach dem Push auf den Branch `main` kann GitHub Pages die Website aus diesem Repository veröffentlichen. Bei einem kostenlosen GitHub-Konto ist dafür ein **öffentliches Repository** nötig; der Quellcode ist dann öffentlich einsehbar. Die voraussichtliche Adresse ist `https://<github-benutzername>.github.io/noir-stream/`. Der Workflow wird erst wirksam, wenn das Repository existiert und Pages in den Repository-Einstellungen aktiviert wurde.

Die Bilddateien unter `assets/` sind lokale Hintergrund- und Cover-Assets für die Vorschau. Alle Titel und Storytexte sind fiktionale Platzhalter.
