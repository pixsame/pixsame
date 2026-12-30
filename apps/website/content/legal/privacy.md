---
title: Privacy Policy
description: What pixsame.com collects, why, who processes it and how long we keep it.
---

Last updated: 30 December 2026

## Who we are

The controller is FRS JAKUB FREISLER (pixsame.com), a sole proprietorship, al. Kijowska 48/24, 30-079 Kraków, Poland (VAT ID PL6783179514). You can reach us at pixsame@frsource.org. We call ourselves "we" and "pixsame" below.

This policy covers **pixsame.com** and the **GitHub App** that we run at github.pixsame.com ("the App"). It does not cover the open-source software itself, which runs on your machine or on a server you run (see "The software" below), and it does not cover other sites we link to.

## The short version

No ads, no data sales, no tracking cookies. We count page views with a privacy-focused tool. If you open a page with a form, a Cloudflare bot check sets one security cookie, but only after you start filling in a form. If you use a form, we keep what you typed, for the reasons and time below. The App has no accounts, no database and no analytics. It keeps the screenshots it needs for 24 hours and technical logs for about two weeks, and it does not use what it sees for anything else (see "The hosted GitHub App").

## Cookies and local storage

| Name                                            | Set by               | When                                                                                                      | Purpose                                                                                                                                   | Lifetime                                                                                                                                                                                  |
| ----------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cf_clearance` (cookie, on pixsame.com)         | Cloudflare Turnstile | Only after you start filling in a contact or waitlist form (or send it); never while you only read a page | Remembers that the bot check passed, so you are not challenged again. Strictly necessary for security of the form.                        | 1 year, see [Cloudflare cookie policy](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/#cf_clearance-cookie-for-cloudflare-bot-products) |
| `pixsame-theme` (local storage)                 | pixsame.com          | When you choose light/dark                                                                                | Remembers your theme choice on your device. Never sent to us.                                                                             | Until you clear it                                                                                                                                                                        |
| `pixsame_setup` (cookie, on github.pixsame.com) | The App              | Only on the App's setup page, after you install the App and sign in with GitHub                           | Holds a random value and the installation id, so the App can check that the installation you are confirming is yours. Strictly necessary. | 10 minutes                                                                                                                                                                                |

Cloudflare Web Analytics, which counts page views, uses no cookies or local storage according to Cloudflare.

Nothing is requested from Cloudflare and no cookie is set while you only read a page. The bot check starts when you first click or tab into a form, and its cookie is strictly necessary to protect the form, so we show no cookie banner.

## What we collect and why

| What                                                                                                         | When                                                                                                                                                                                                                                        | Why (legal basis)                                                                                                                                                     | How long                                                                                    |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Page views: URL, referrer, country, browser and device type. No cookies, no fingerprinting (per Cloudflare). | Every visit. Cloudflare Web Analytics.                                                                                                                                                                                                      | We want to know which pages are useful (legitimate interest, Art. 6(1)(f) GDPR).                                                                                      | Cloudflare keeps raw data 7 days, then aggregates it.                                       |
| Request logs: IP address, user agent, time                                                                   | Every visit. Cloudflare serves the site.                                                                                                                                                                                                    | Delivering the site and keeping it secure (legitimate interest).                                                                                                      | Cloudflare's log retention; we keep no logs of our own.                                     |
| Bot-check signals about your browser                                                                         | When you start filling in a form. Cloudflare Turnstile.                                                                                                                                                                                     | Keeping spam out (legitimate interest).                                                                                                                               | Per the Cloudflare Turnstile privacy addendum.                                              |
| Waitlist: email, product, language, time and version of consent, whether you confirmed                       | When you join. We send one confirmation email; you are on the list only after you press the button in it (double opt-in). The link works for 7 days, and an entry that is not confirmed is deleted automatically within 14 days of sign-up. | Your consent (Art. 6(1)(a)). We email you when that product launches and about later updates to it, including related changes to the pixsame ecosystem. Nothing else. | Until you withdraw consent, or 24 months after the product launches, whichever is first.    |
| Contact form: name, email, message, time and version of consent                                              | When you write to us. The message goes to our mailbox only.                                                                                                                                                                                 | Your consent (Art. 6(1)(a)), which you give by ticking the box.                                                                                                       | 12 months after the last message, unless a longer period is needed to defend a legal claim. |
| Email you send us directly at pixsame@frsource.org                                                           | When you write.                                                                                                                                                                                                                             | Your message to us, and our legitimate interest in answering (Art. 6(1)(f)).                                                                                          | 12 months after the last message.                                                           |

You can withdraw consent at any time. Withdrawing for the contact form means we stop and delete your message and details. Withdrawing for the waitlist means we remove you from it and stop emailing. A sign-up from someone else's address cannot put you on the list: nothing is sent to the list until the address owner confirms. Earlier processing stays lawful.

We do not use your data for automated decisions or profiling. We do not sell it or share it for marketing.

## Who processes it for us

- **Cloudflare** (hosting, analytics, and the bot check on the forms).
- **Google (Google Workspace, paid plan)** runs the contact and waitlist forms and our mailbox. The forms are sent to Google Apps Scripts in our Workspace account. The waitlist script stores the entry in a Google Sheet: your email address, the product, your language, the time and version of your consent, and whether you confirmed it. The contact script stores nothing: it emails your message to our mailbox together with the time and version of your consent. Only we can open the Sheet and the mailbox (two-step verification, no sharing). The waitlist script also sends you one confirmation email from our mailbox. Google processes this data for us under its Cloud Data Processing Addendum, which is part of our Workspace agreement.
- **Direct email** to pixsame@frsource.org is received in our Google Workspace (Gmail) mailbox, under the same agreement. Cloudflare does not forward or store it.
- **Launch and update emails** are sent with **Mailjet** (Mailjet SAS, part of the Sinch group), which acts as our processor under its data processing agreement. At launch time we import the addresses of that product's waitlist into Mailjet, send the email with open and click tracking switched off, then delete the list there. Until the first launch no email is sent.

- **Vultr** hosts the server that runs the App, in Warsaw, Poland. It processes the App's data on our behalf (the files and logs described under "The hosted GitHub App").

These providers may process data outside the EU. Where they do, they rely on the EU-US Data Privacy Framework or the EU's Standard Contractual Clauses.

## The hosted GitHub App

The App reads the files that your CI uploads after a visual test, posts a report on your pull request, and, when a maintainer approves, commits the new baseline images to the pull request branch. This section says what that involves for personal data. The technical detail is on the [Privacy and data](/docs/integrations/github-app-privacy) page.

### Who is responsible for what

- **We are the controller** for the data the App needs to work and stay secure: the GitHub logins, ids and names that GitHub sends us, the setup page, Marketplace events, the technical logs, and anything you write to us.
- **You are the controller of your repository's content.** The screenshots, manifests and other files in your CI artifacts belong to you or to the organization that owns the repository, and you decide what goes into them and whether to install the App. We process them only on your behalf, to build the report and to apply an approval. If your screenshots can show personal data or secrets, use the text-only report (`images: false`) or run your own copy. If you need a data processing agreement, write to us.
- **GitHub is a separate controller** for its own processing of your account, repositories, pull requests, comments and commits, under [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). We do not control that.

### What the App processes

| What                                                                                                                                                                                                                                                                                                                  | When                                                                                    | Why (legal basis)                                                                | How long                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Events from GitHub: account, repository and installation ids and names, workflow run and pull request numbers, the login of the sender, and the text of comments, which it reads to look for the `/pixsame approve` command                                                                                           | When GitHub reports a workflow run, a check run, a comment or a Marketplace purchase    | Running the App for the people who installed it (Art. 6(1)(b))                   | Not stored. Only the technical logs below keep traces.                                                                               |
| Artifact files of a run: the manifest (`.json`) and the images (`.png`). The zip is deleted as soon as it is unpacked.                                                                                                                                                                                                | When a run finishes, and again when an old image link is opened after the cache is gone | Same                                                                             | 24 hours after the last download, at most 1 GiB in total, oldest first. Stored as plain files on the server's disk.                  |
| Image links in the pull request comment. They are signed, not encrypted, and carry the installation id, owner, repository, run id, artifact id and file path. Anyone who has a link can open that image.                                                                                                              | When the report is posted                                                               | Same                                                                             | They expire, after 14 days at most. You can shorten that in the config.                                                              |
| What the App writes on GitHub: check runs, one comment per pull request, reactions and, after an approval, a commit with the new baseline images. The author of that commit is the person who approved, with their GitHub name and no-reply address.                                                                  | When a maintainer approves, or when a report is posted                                  | Same. An approval needs write access, which the App checks with GitHub first.    | GitHub stores these in your repository, not us. The commit stays in the repository's history, and we cannot delete it.               |
| Setup page: your GitHub login, the installation id, the account the App is installed on and its Marketplace plan. The sign-in token is used for three calls to GitHub and then revoked. It is not stored.                                                                                                             | After you install the App and sign in with GitHub on the setup page                     | Confirming that the installation is yours (Art. 6(1)(b))                         | The cookie lasts 10 minutes. The login and plan names also appear in the logs.                                                       |
| Marketplace events: the account login, type and id, the plan name and id, the effective date and the login of the sender                                                                                                                                                                                              | When someone selects, changes or cancels a plan on GitHub Marketplace                   | Providing the plan you chose (Art. 6(1)(b))                                      | In the technical logs only.                                                                                                          |
| Technical logs. The App and the reverse proxy in front of it log each request: time, client IP address, user agent, the address that was requested (for an image this includes the signed link), status and response time. The App also logs the events it handled with repository names and run ids, and its errors. | Always                                                                                  | Security, preventing abuse and fixing errors (legitimate interest, Art. 6(1)(f)) | We aim to keep them no longer than 14 days. They are rotated by size, so older lines are overwritten sooner when the server is busy. |
| The client address, to limit how often one client can request images                                                                                                                                                                                                                                                  | Every image request                                                                     | Keeping the service available (legitimate interest)                              | In memory only, until the App restarts.                                                                                              |

The App sets one cookie, on its setup page (see "Cookies and local storage"). It has no accounts, no database, no analytics, no advertising and no payment data. GitHub handles any payment for a Marketplace plan.

We do not sell this data, do not use it for advertising, and do not use your screenshots or code to train models. The App reads your images only to build the report and to apply an approval.

### Image links and GitHub's image proxy

GitHub shows the images in a pull request through its own image proxy, which may keep a copy for its own purposes. We cannot delete that copy, and an expired link does not remove it.

### Where the data is

The App runs on a server in Warsaw, Poland (see "Who processes it for us"). GitHub sends us events and receives the comments and commits from its own infrastructure, under its own terms.

### Uninstalling and deleting

When you uninstall the App, GitHub stops sending us events. The App keeps no account for you, so there is nothing to close: the cached files are gone within 24 hours and the logs are overwritten as described above. Check runs, comments and commits that the App already made stay in your repository, under your control. To delete or look at anything sooner, or to use any of your rights, write to us (see "Your rights").

### Security

Image links are signed and expire. Only people with write access to the repository can approve a baseline, and the App checks that with GitHub each time. It refuses paths outside the snapshot folders, symbolic links and files such as `.github/`. The App does not store the short-lived tokens that GitHub issues to it in a database or on disk.

### Children

The site and the App are for developers and are not directed at children.

## Your rights

You can ask us for access to your data, correction, erasure, restriction, a portable copy, or object to our use based on legitimate interest. If processing rests on consent, you can withdraw it at any time with no penalty. Write to pixsame@frsource.org; we reply within one month. You can also complain to the Polish data protection authority (UODO, uodo.gov.pl) or the authority in your own country.

Giving us your data is voluntary. Without it, we cannot answer you or add you to the waitlist.

## The software

The open-source plugins (Cypress, Playwright) run locally or in your CI and **currently send nothing to us**: no telemetry, no analytics. If we ever add telemetry, it will be opt-in, off by default, described in the README (what is sent, why, how to switch it off), and this policy will be updated before it ships.

If you run your own copy of the GitHub App, we receive nothing from it: it sends no telemetry and contacts only GitHub. You are then the controller of that instance and of what it processes, and this policy does not apply to it.

The pixsame platform is not available yet. When it launches, it will have its own terms and privacy information, published here first.

## Changes

If we change this policy in a way that matters, we update the date above and tell people on the waitlist by email at least 30 days before it applies. Older versions are available on request.
