![A Doberman jumps out of a TV and a Shih Tzu runs over the name, In the TV now. Dogs who live in your screens. Phone, PC and TV.](pictures/cover.png)

# In the TV now

“Where is he?”

“In the TV now.”

A dog lives in your screens. You don't open an app to see him. He is just there, walking over whatever you are doing.

**Download here:** [Phone and TV (Android)](https://github.com/Amar-Pathak/in-the-tv-now/releases/latest/download/In-the-TV-now.apk) | [Windows PC](https://github.com/Amar-Pathak/in-the-tv-now/releases/latest/download/In-the-TV-now-windows.zip)

## He goes where he likes

You are on your phone, and he is lying at the bottom of it. You look away for a moment and he is gone. He won't wait for you. Then something moves on the TV. It's him.

![Out of one screen, into the next. He jumps from the PC into the TV.](pictures/screens.png)

Phone, PC, TV, it is all one home to him. Throw him a ball and see where it lands.

## Pick your troublemaker

![Doberman: tall, brave, watches the door. Shih Tzu: small, fluffy, thinks he is big.](pictures/dogs.png)

Give him a name, a coat and a collar. From then on he is yours.

## He has a rhythm

It may look like he just does things. He doesn't. He follows the clock on your device, like a real dog follows the day.

![He follows the clock. Morning, 6 to 10: wakes up and stretches. Day, 10 to 5: calm. Evening, 5 to 9: wants to play. Late, 9 to 11: slower and slower. Night, 11 to 6: asleep.](pictures/rhythm.png)

In the evening he is at his wildest, and visits your other screens the most. Then he gets slower and slower, until he falls asleep on whichever screen he is.

He notices you, too. Play with him and he is happy, then tired, then he needs a nap. Forget him for a whole day and he gets a little sad. One stroke and he is fine again.

So give him a whole day, not five minutes. The dog you meet in the morning isn't the one you meet in the evening.

## And his own little habits

Some you see all the time. For others you have to be a bit lucky.

![Happy to see you. Wants to play. Barks at news. Sleeps at night. Howls, now and then. Gives you a paw. Brings you updates. Belly, please.](pictures/day.png)

I won't tell you everything he does. You'll find out.

## Film night

He never asks what is on. He just turns his back to you and watches. If a friend is visiting, they watch together.

![Play a film, and he sits down to watch it with you.](pictures/film.png)

## Take him to the café

Your friend has one too? Good. Sit down, join the same WiFi and open your doors.

![Take him to the café. Everyone brings a dog. On the same WiFi, they find each other. Remember to keep the doors open.](pictures/cafe.png)

First there is a bark. Then they go nose to nose. Next time, they are old friends.

## And when you need some peace

Close the door and he stays in. Or switch him off, and he is really off. He will be happy to see you later.

![The app on the phone, the PC and the TV, with the On switch at the top](pictures/apps.png)

## Download here

> [!IMPORTANT]
> **Every screen needs the app, and it has to stay on.**
>
> Install it on every phone, PC and TV you want him to visit, and leave it running. You can close the window, he stays. **After a restart, open the app once**, or he can't come in. Then all he needs is the same WiFi and open doors.

He is free. No accounts, no ads, no tracking. Look for this icon:

![The icon on the PC, the phone and the TV: a Doberman jumps out of a TV](pictures/icon.png)

**Phone** (Android 6 or newer). Download [In-the-TV-now.apk](https://github.com/Amar-Pathak/in-the-tv-now/releases/latest/download/In-the-TV-now.apk), open it and follow the screens.

**PC** (Windows 10 or 11, 64-bit). Download [In-the-TV-now-windows.zip](https://github.com/Amar-Pathak/in-the-tv-now/releases/latest/download/In-the-TV-now-windows.zip), unzip it and open `In the TV now.exe`.

> [!NOTE]
> **Windows will probably warn you, and it hides the button.** Click **More info**, then **Run anyway**. It says that because I haven't paid for a certificate.

**TV** (Android TV or Google TV, Android 6 or newer). It's the same file as for the phone. Copy it to a USB stick, open it on the TV with a file manager app and install it. That's how I did it.

Then he needs your OK to walk over other apps. If the button in the app doesn't open that page, go there yourself: **Settings, Apps, Special app access, Display over other apps**. Switch on In the TV now and go back to the app. The names can differ a little on your TV.

## If your TV has no page to allow him

Some TVs don't have it. Then you allow him once from a computer, and that's it.

![Look in the TV first: Settings, Apps, Special app access, Display over other apps. If the page is there, allow In the TV now and skip everything below.](pictures/help-look-first.png)

![Red means demo. Type your own. Everything in red on this page is an example I made up. It will not work on your TV. Put the address your own TV shows in its place.](pictures/help-red-is-demo.png)

### Step 1, on the TV: make the hidden menu appear

<img src="pictures/help-1.png" width="460" alt="The About page in the TV's settings. Build is marked: press OK 7 times.">

Open Settings, Device Preferences, About. Go down to Build and **press OK on it seven times**. The TV tells you that you are a developer now.

The names can differ a little on your TV.

### Step 2, on the TV: switch on USB debugging

<img src="pictures/help-2.png" width="460" alt="The Developer options page. USB debugging is switched on.">

Press Back once. Device Preferences now has a new menu, **Developer options**. Open it and **switch on USB debugging**.

### Step 3, on the TV: find your TV's address

<img src="pictures/help-3.png" width="460" alt="The page of your WiFi. The IP address is marked, with a made-up address in red.">

Open Settings, Network & Internet, and choose your WiFi. Write down the **IP address**. Yours will be different from the one in the picture.

### Step 4, on a computer, same WiFi: type two lines

<img src="pictures/help-4.png" width="460" alt="A window on the computer with the two lines typed in">

Download [SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools) and unzip it. On Windows, open the platform-tools folder, click the address bar, type `cmd` and press Enter.

Put your own TV's address in the first line. Say yes when the TV asks.

```
adb connect YOUR-TV-ADDRESS
```

Copy this one exactly as it is.

```
adb shell appops set com.amarpathak.tvdog SYSTEM_ALERT_WINDOW allow
```

On a Mac or Linux, type `./adb` instead of `adb`.

No USB stick? Put the app in the platform-tools folder and type `adb install In-the-TV-now.apk` between the two lines.

### Step 5, on the TV: switch USB debugging off again

<img src="pictures/help-5.png" width="460" alt="He walks on the TV, and USB debugging is switched off">

Open In the TV now. He can walk. Then **switch USB debugging off**, in the same place as step 2, so nobody else on your WiFi can use it. He keeps his permission.

You only need this again if you uninstall the app. I tried this on my Mi TV with Android 9.

## What he tells your other screens

He works without internet. Your devices talk straight to each other on your WiFi, and only about the dogs: their name and look, where they are, what kind of device it is, whether it is in use, whether a film is on, and the app version.

- **On a WiFi with strangers,** anyone there who has the app can see your dog and his name, and their dogs can visit you. Close the door and that stops.
- **If two dogs can't find each other,** the WiFi may keep devices apart, as in some cafés. A phone hotspot should help, but I haven't tried that yet.
- **To notice a film, a game or a call,** the PC app looks at which program fills the screen and whether a program is using the microphone. The phone and TV only ask Android whether something is playing. The app never listens, and it never saves or sends which program or film it was.
- **About once a day the app looks on GitHub for a new version,** and your dog brings you the news. Nothing downloads until you say so, and only files signed by me are installed.

## Make your own

**The code is open source.** Use it, change it, build your own version and share it under [GPL-3.0](LICENSE). How to run the PC app is in [windows/README.md](windows/README.md).

**The design is mine.** I designed the dogs, their poses, the way they move, the interactions, the screens, the icon and the pictures on this page. Those are copyright Amar Pathak, all rights reserved, and so is the project name. So please bring your own dog, artwork, icon and name. The details are in [art/LICENSE.md](art/LICENSE.md).

Libraries made by other people are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Designed by Amar Pathak
