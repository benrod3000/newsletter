=== Veloce Forms ===
Tags: newsletter, signup form, email marketing, downloads, subscribers
Requires at least: 6.3
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.2.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Add a newsletter signup or offer a file download with a Veloce form. Paste one public link into a block or shortcode.

== Description ==

Got a live recording you want to share with fans? Put a download form on the show page. Want people to hear about the next date? Give them a clear choice to join your list.

Create and publish a form in [Veloce](https://newsletter.brod3000.com/dashboard/widgets), then paste its public link into the Veloce Form block. You need a Veloce account to create a form. You can [create an account here](https://newsletter.brod3000.com/signup).

* Embed a form that resizes as its contents change.
* Keep a direct link below the form for visitors who prefer a separate page.
* Choose link-only mode to skip the embedded form.
* Use a shortcode in the classic editor.

== Installation ==

1. Install and activate Veloce Forms. Open Settings > Veloce Forms for instructions.
2. In Veloce, open Capture Forms. Publish a form and copy its public link.
3. Insert the Veloce Form block in a post or page and paste the link. Never enter a password or API key.
4. Preview on a phone and a computer. Check your permission text, delivery settings and fallback link. Submissions in Preview are real.
5. Publish the page when ready.

== Frequently Asked Questions ==

= Can I use the classic editor? =

Yes. Replace FORM_ID with the ID from your published link.

[veloce_form url="https://newsletter.brod3000.com/w/FORM_ID"]

= Why does the link work but the form is blank? =

Check whether the site blocks external frames. Switch the block to Show only a link if the site cannot load the embed.

= Does a download request subscribe someone to my newsletter? =

A file request alone does not establish marketing permission. Review the subscription choice on your Veloce form before publishing.

== External services ==

[Veloce](https://newsletter.brod3000.com/) hosts forms, processes submissions, manages subscriptions and handles configured download delivery. WordPress saves the public form URL in the page content. The plugin does not store responses in WordPress.

When an embedded form loads, the visitor's browser contacts Veloce and sends request data including IP address, browser details and the form URL with any source label. Link-only mode skips this embed. Following the link opens Veloce directly.

On submission Veloce receives the fields entered, such as email, permission choices, IP address and available approximate location. Some forms offer optional device location, subject to browser permissions. Review your configuration and privacy notice before publishing.

* [Terms of service](https://newsletter.brod3000.com/terms)
* [Privacy notice](https://newsletter.brod3000.com/privacy)

== Screenshots ==

1. A sample live session download form on a phone.
2. The same form showing a direct download after a simulated request.
3. The sample form at desktop width.

== Changelog ==

= 0.2.1 =
* Continue to Capture Forms after signing in from the plugin.

= 0.2.0 =
* Added setup instructions and a Capture Forms shortcut. Invalid pasted text stays out of saved block settings.

= 0.1.0 =
* Added the signup block, link-only display and classic editor shortcode.
