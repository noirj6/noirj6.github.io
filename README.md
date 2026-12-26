# NOIR — Stories in the Dark

Ein responsiver Website-Prototyp mit dunklem Crimson-Liquid-Glass-Look. Die Bibliothek startet ohne Beispielgeschichten. Im Creator Studio lassen sich lokale Episoden hinzufügen und über einen gemeinsamen Seriennamen gruppieren. Suche, Genre-Filter, „My List“ und ein Player sind enthalten. Der Mood Finder ist eine lokale, regelbasierte Keyword-Demo und noch kein KI-Modell.

## Lokal starten

Im Projektordner einen einfachen Webserver starten:

```bash
python3 -m http.server 8000
```

Danach `http://localhost:8000` öffnen. Für die lokale Vorschau lassen sich eigene Videodateien über **Creator Studio** hinzufügen. Ein optionaler Serienname gruppiert Episoden in der Serienansicht. Die Videos werden im IndexedDB-Speicher des Browserprofils für diese Website-Adresse abgelegt, sind nicht öffentlich und können beim Löschen der Websitedaten verloren gehen.

## Wichtige Produktionsgrenze

Dies ist eine Frontend-Vorschau, noch kein öffentlicher Video-Streamingdienst. GitHub Pages kann statische Dateien kostenlos über eine `github.io`-Adresse ausliefern, bietet aber keine sichere serverseitige Anmeldung oder Videoablage. Der lokale Upload ist daher kein Creator-Login und stellt Videos nicht anderen Zuschauern bereit.

Für einen echten Admin-Zugang per verifizierter E-Mail und öffentliche Uploads braucht es zusätzlich einen Auth-/Backend-Dienst mit serverseitiger Rollenprüfung und geschütztem Videospeicher. Die Admin-E-Mail darf nicht als Sicherheitsprüfung in den öffentlichen Browser-Code geschrieben werden. Vor einer echten Veröffentlichung müssen außerdem Nutzungsrechte, Alterskennzeichnungen und ein geeigneter Lösch-/Meldeprozess geklärt sein.

## GitHub Pages

Der Workflow unter `.github/workflows/deploy.yml` ist vorbereitet. Nach dem Push auf den Branch `main` kann GitHub Pages die Website aus diesem Repository veröffentlichen. Bei einem kostenlosen GitHub-Konto ist dafür ein **öffentliches Repository** nötig; der Quellcode ist dann öffentlich einsehbar. Die voraussichtliche Adresse ist `https://<github-benutzername>.github.io/noir-stream/`. Der Workflow wird erst wirksam, wenn das Repository existiert und Pages in den Repository-Einstellungen aktiviert wurde.

Die Bilddateien unter `assets/` sind lokale Hintergrund- und Cover-Assets für die Vorschau.
