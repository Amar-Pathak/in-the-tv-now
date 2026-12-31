# The PC app

    cd app
    npm ci
    npm start

`npm run exe` builds the app into `app/dist`.

Double-click him for the toys, drag one and let go to throw it. Click him and he looks at you, move the mouse back and
forth over him to stroke him, with or without the button. Hold the button and pull up to pick him up. Right-click him to open the app or switch him off.

He goes by the clock: he wakes in the morning, is calm by day, plays in the evening and gets sleepier as the night darkens.
When a film fills the screen he sits down with his back to you and watches along. In a full-screen game or a call he runs off until you are done.
To know that, the app looks at which program fills a monitor and whether a program uses the microphone. It never listens, and nothing about it is saved or sent.

He barks now and then, but you never hear it at night, during a film or in a call. The Sound switch in Settings keeps him quiet all day.
The switch on his home screen turns him off completely: no dog, no visitors and nothing over the WiFi until you switch him on again.

With the door open he also visits other devices on the same WiFi that run the app. `DOG_HOUR=22.5 npm start` pretends it is half past ten in the evening.

Releases are made with `node tools/release.mjs "What is new"`, for all three apps at once. Your own version needs its own keys (`node tools/keys.mjs`) and its own GitHub address in `app/release.json`.
