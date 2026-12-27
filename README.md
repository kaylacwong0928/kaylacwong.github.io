# Kayla Wong portfolio: how to edit, preview, and upload

Everything here is a plain website. There is nothing to install and nothing to pay for.

## What is in this folder

| File | What it is |
| --- | --- |
| `index.html` | Homepage with the koi pond |
| `gaming-content.html` | Gaming & Content |
| `kissa-matcha.html` | Kissa Matcha |
| `ugc-content.html` | UGC Content |
| `about-me.html` | About Me |
| `resume-contact.html` | Resume & Contact |
| `resume.pdf` | Your resume |
| `kissa` | The Kissa Matcha website |
| `assets/videos` | Your videos |
| `assets/images` | Koi, lily pads, and any pictures you add |
| `assets/css/style.css` | Colors, fonts, and layout |
| `assets/js` | Pond animation and menu. You do not need to edit these |

## Preview on your computer

1. Unzip the folder.
2. Double-click `index.html`. The whole site works from your computer, including the pond.

One exception: embedded YouTube players show as a link until the site is online.

## Upload to GitHub

Your site is in the repository **kaylacwong0928/kaylacwong.github.io**.

1. Open https://github.com/kaylacwong0928/kaylacwong.github.io and sign in.
2. Click **Add file**, then **Upload files**.
3. On your computer, open the unzipped folder and select everything **inside** it. Never drag the .zip file itself: GitHub refuses single files over 25 MB.
4. Drag it all onto the GitHub page. Drag the contents, not the outer folder, so `index.html` lands at the top level.
5. Wait for the list of files to finish loading. Type a note such as "New koi pond site", then click **Commit changes**.
6. Wait a minute or two, then visit https://kaylacwong0928.github.io/kaylacwong.github.io/

Still seeing the old site? Hard refresh: Cmd + Shift + R on a Mac, Ctrl + Shift + R on Windows.

This replaces your current `index.html` and `README.md`. The old versions stay in the repository history: click **Commits** to find them.

If the site does not appear, go to **Settings**, then **Pages**. The source should be "Deploy from a branch", with branch **main** and folder **/ (root)**.

## Before you send it to a recruiter

- Unfinished boxes are hidden. To see them again, open `assets/js/settings.js` and change `false` to `true`.
- Read the text on every page out loud once. Change anything that does not sound like you or is not accurate.
- Keep the pink Riot notice on that page.

## Edit a page

On GitHub, click the file, then the pencil icon. Make your change and click **Commit changes**. Or edit on your computer with VS Code (free) and upload the file again.

Tip: press Ctrl + F (Cmd + F on a Mac) and search for the word `Placeholder` to find everything still waiting for you.

### Change text

Edit the words between the tags and leave the tags alone.

    <dd class="todo">Placeholder: what you did, start to finish.</dd>

becomes

    <dd>I planned, filmed, and edited each clip.</dd>

Delete ` class="todo"` too. It is what makes placeholder text look italic.

### Add a picture

1. Put the picture in `assets/images`. Use a simple name with no spaces, such as `matcha-latte.jpg`. Pictures about 1600 pixels wide or smaller load fastest.
2. Find the box you want to fill. It looks like this:

        <figure class="slot is-empty portrait" data-image="" data-video="" data-alt="">

3. Type between the quotes:

        <figure class="slot is-empty portrait" data-image="assets/images/matcha-latte.jpg" data-video="" data-alt="Iced matcha latte on a wooden counter">

The placeholder disappears by itself. `data-alt` describes the picture for people who use a screen reader.

To change your headshot, do the same thing in `about-me.html`.

### Add a video

Use the same box and fill in `data-video`:

- **YouTube link:** plays on the page.
- **TikTok, Instagram, or Twitch link:** shows your thumbnail with a "Watch on TikTok" button. Add the thumbnail in `data-image`.
- **Video file:** put it in a folder named `assets/videos` and use `assets/videos/clip-1.mp4`. GitHub's website only accepts files up to 25 MB, so a link is better for long videos.

### Change the shape of a box

Swap the shape word after `is-empty`: `tall` (9:16), `portrait` (4:5), `square` (1:1), or `wideish` (3:2). With no shape word, the box is 16:9.

### Add or remove a box or project

Copy or delete everything from `<figure` to `</figure>` for one box, or from `<section class="project">` to `</section>` for a whole project.

### Personal concept labels

Boxes on the UGC page say "Personal concept". If you add a real collaboration, change the words inside that `<span class="tag">`.

### Social links

Open `resume-contact.html` and find `SOCIAL LINKS`. Each line has the address after `href` and the name visitors see.

### Kissa Matcha website

The `kissa` folder is a working copy of the Kissa site, with ordering turned off. The "Visit the website" button on `kissa-matcha.html` opens it. It only runs fully once it is online: the film does not play when you open it straight from your computer.

If the Kissa site gets its own address, find `LIVE LINK` in `kissa-matcha.html` and paste the address there.

### Resume

Replace `resume.pdf` with your new file and keep the same name. Both buttons update by themselves.

### Colors

Open `assets/css/style.css`. The colors are listed at the top.

## Good to know

- Visitors who turn on "reduce motion" see a still pond. All the links work the same.
- Fonts: Rosarivo and Figtree, both free under the SIL Open Font License. They are included, so nothing loads from another company.
