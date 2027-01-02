/**
 * The changelog, newest first.
 *
 * This used to be a literal array inside Changelog.jsx, which is why it was
 * eight days stale: updating it meant editing a React component, so it only
 * happened when someone remembered. It is data, so it lives here now and the
 * page just renders it.
 *
 * Shape:
 *   { date: 'Month D, YYYY', items: [{ title, body, list?: string[] }] }
 *
 * Follow September 19 and 20, 2026. Give each change its own dated entry
 * and a descriptive headline. Explain what got in the way and what changed
 * in a short paragraph. Add practical details as bullets when useful.
 * Write like Ben talking to an artist manager. Skip sales copy, invented
 * stories and em dashes. Keep the limits of what was verified clear.
 *
 * Two rules worth keeping:
 *
 * 1. Write for someone using the product, not someone who wrote it. "You can
 *    now see how many people a broadcast will reach before sending it" - not
 *    "added count_campaign_recipients()".
 *
 * 2. Never edit or delete a past entry to reflect a later change. The July 25
 *    entry announces a template picker that no longer exists; the August 4 entry
 *    records its removal. A changelog that quietly rewrites itself is worth
 *    nothing to anyone trying to work out when their experience changed.
 *
 * Add an entry as part of shipping, not afterwards.
 */
export const CHANGELOG = [
    {
      date: 'January 2, 2027',
      items: [
        {
          title: 'Who near the venue clicked an email?',
          body: 'Say you can email 48 people within 10 miles of the venue. You want to follow up with the 12 who clicked a link. In Contacts, apply the radius and check Only contacts who clicked. Name the list and choose Write a follow-up.',
          list: [
            'Veloce checks up to three recent email broadcasts. Three clicks from the same fan still count as one person. Automated clicks can count, too.',
            'The list requires email and tracking permission. If someone opts out of either, they drop off the list.',
          ],
        },
      ],
    },
    {
      date: 'January 2, 2027',
      items: [
        {
          title: 'Who gets the LA presale code?',
          body: 'You add a second night in LA. How many more fans could you email if you went from 10 miles to 25? Move the slider on the homepage to find out. Open the demo and it keeps the radius you picked.',
          list: [
            'The map uses 200 fictional contacts. You can see how many are nearby, how many you can email and how many of those fans clicked a link in the last three emails.',
            'In the separate four-person example, unsubscribe Ben and download the sample CSV to see how the opt-out travels with the contact.',
          ],
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'Which download emails got a click?',
          body: 'I wanted to see who clicked the download link without going through each request. In Capture Forms, open Recent download emails and choose Download click. You can check open signals separately.',
          list: [
            'The filters cover up to 10 recent requests linked to current contacts. You can see how many have email status and how many had measurement turned on.',
            'The form total includes repeat requests and submissions from contacts you’ve since removed.',
          ],
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'What happened after someone requested a file?',
          body: 'I could see when someone filled out my résumé form, but I couldn’t tell what happened to the email. Open Capture Forms and choose Recent download emails to see when the provider accepted each request.',
          list: [
            'If the visitor allows measurement, you can see the first open signal and the first download click. Mail apps can load images and check links automatically.',
            'A one-time download stays a one-time download. The visitor gets the file either way, and older requests keep their original history.',
          ],
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'One phone field in a contact download',
          body: 'I found an old phone field that could stop a contact download after a database rebuild. I removed it from the download. If you use the JSON file, look for the number under phone_number.',
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'One example from the product page to the email list',
          body: 'Next Stop opened with a ticket presale for 200 contacts, then showed a tour shirt and a different group of fans. Now the demo follows the shirt through the email review and explains why a fan who picks two cities counts once. Go back and your keyboard focus returns to the city comparison.',
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'Back to your WordPress form',
          body: 'If you opened Veloce from WordPress and had to sign in, you landed on Overview. Veloce Forms 0.2.1 takes you to Capture Forms so you can copy your link and get back to the page you were editing.',
        },
      ],
    },
    {
      date: 'January 1, 2027',
      items: [
        {
          title: 'Check a stalled broadcast before sending another copy',
          body: 'Your email provider can accept a presale email just before the connection drops. If a broadcast still says Sending, open Check delivery. You’ll see what to look for in your provider’s activity and when to leave the broadcast alone.',
        },
      ],
    },
    {
      date: 'December 31, 2026',
      items: [
        {
          title: 'CSV warnings keep contact details out of view',
          body: 'If a birthday is in the wrong format, the warning tells you which row to check and shows the format to use. You can share a screenshot of the warning without sharing the birthday.',
        },
      ],
    },
    {
      date: 'December 31, 2026',
      items: [
        {
          title: 'See how many fans two cities share',
          body: 'You can email 72 fans in Los Angeles and 54 in Anaheim. That adds up to 84 people because 42 chose both cities. The demo now shows the math when you review the audience, and you can go back to compare another city.',
        },
      ],
    },
    {
      date: 'December 31, 2026',
      items: [
        {
          title: 'Sign up with WordPress.com',
          body: 'Choose WordPress.com when you create your Veloce account, then use it again to sign in. Veloce asks for your profile and email. You decide where to add a signup form on your site.',
          list: [
            'Already use Veloce with the same email? Keep signing in the way you usually do. Matching email addresses won’t link the two accounts.',
          ],
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Google signup is easier to find on a phone',
          body: 'Google used to sit below the entire email form. It’s now at the top, and the optional Squarespace setup guide has a smaller checkbox row.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Start with your Squarespace signup button',
          body: 'Check “I use Squarespace” when you create your Veloce account. You’ll land in Capture Forms, where you can create a list and get the link for your button. You still sign up with email, Google or GitHub. Veloce never needs your Squarespace password.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'A backup link for an embedded form',
          body: 'If the form gets cut off on a phone, the signup button can disappear with it. The Squarespace guide shows where to put a separate “Open signup form” button so visitors still have a way in.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'A signup button for Squarespace',
          body: 'Want a “Get tour dates” button next to your shows? Open Embed on an active form and choose Install on Squarespace. Copy the link straight into your button. If your plan supports inline forms, you’ll find those instructions there too.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'A signup button when WordPress removes the form',
          body: 'Ever paste a form into WordPress and watch it disappear when you save? Open Install on WordPress in Capture Forms, copy the hosted link and put it behind a “Get tour dates” button. You can do that without installing a plugin.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'A WordPress block for your signup form',
          body: 'You can skip the HTML. Open an active form in Capture Forms and choose Install on WordPress. The test plugin adds a Veloce Form block. Paste your form link there, or copy the shortcode for the classic editor.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Room for an email address in a narrow column',
          body: '“Get file” fits beside an email field in places where “Download the complete Los Angeles live recording” won’t. The slim form now moves a long button below the field when it needs more room. Long confirmation messages and coupon codes wrap inside the form, too.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Take the download link with you',
          body: 'If the browser inside a social app won’t open your file, tap Copy download link and paste it into Safari or Chrome. If the app blocks copying too, I’ll show you the link so you can select it yourself. You don’t have to fill out the form twice.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Give website signups their own label',
          body: 'I could label a link for Instagram but the same form on my site showed up as untagged. New embed code and the WordPress link now include the Website label. To use it on an existing page, copy the new code and replace the old embed. You can also uncheck the label before copying.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'A little less space around the form',
          body: 'My résumé form sits inside a panel that already has padding. I wanted to bring the email field closer to the edge without squeezing the button against it. In Design, you can now adjust those two spaces separately. Choose Layout default to put either one back.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Skip the box around a signup form',
          body: 'My résumé form already sits inside a white panel. A second box around the email field and button felt like one too many. Check Borderless form in Design to remove the outside border, shadow and colored margin. The fields and button keep their outlines.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Keep the IP estimate and skip the location button',
          body: 'If someone’s asking for my résumé, I don’t need their exact location. In Capture Forms, leave IP enrichment on and uncheck Offer precise location sharing. Visitors still see what’s collected when they submit. Turn off IP enrichment to disable both options.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Try a signup form again without reloading the page',
          body: 'A dropped connection used to tell you the signup form had been removed. Now you can tap Try again right where the form belongs. If the connection drops after you tap the signup button, your answers stay put and the form won’t flag your email address as invalid.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Write a follow-up right after you save a click list',
          body: 'You just saved six people who clicked your presale email. Why go looking for the list again? Choose Write a follow-up in Analytics and I’ll open a blank email with that list selected. Check how many people can still get the email. Nothing gets saved or sent just by opening the editor.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'Was it every Tuesday or just one?',
          body: 'Six clicks on Tuesdays at 6pm could all be from the night you announced a show. Email activity now tells you how many different Tuesdays those clicks came from. You can also compare 6pm across the rest of the week in one tap. Repeat clicks count, so six clicks could still be one person.',
        },
      ],
    },
    {
      date: 'December 29, 2026',
      items: [
        {
          title: 'How did those contacts get on your list?',
          body: 'Say you added 60 contacts this week. You want to know how many used a signup form and how many came in with the CSV you uploaded on Monday. Overview now breaks those numbers out. If I can’t tell how someone got on the list, you’ll see them under Unknown. That can include older imports and imports without a record of permission.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Did you add more contacts in San Diego this time?',
          body: 'Say you added 18 contacts in San Diego in the last two weeks and 12 in the two weeks before that. Overview now shows the six extra contacts right under San Diego, even if additions slowed down across your whole list. You can also see how many contacts had a city on file both times. Imports count here, too.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Which cities are showing up on your list?',
          body: 'Say you added 60 contacts in two weeks. Only 45 have a city on file, and 18 of those say San Diego. Overview shows those numbers together so you can see what’s missing. Pick San Diego to check a venue in Audience Atlas. Imports count as additions, and a city alone doesn’t tell you who can receive email.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'How many people on the list can I email?',
          body: 'You saved four fans to a list and two could get your email. One unsubscribed overnight. Open the draft today and you’ll see one of four is eligible. You can refresh the count while you write. Broadcast review checks again before sending.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Why only two of four nearby fans can get your email',
          body: 'Four fans live within 25 miles of the venue. One unsubscribed and another hasn’t confirmed. Atlas shows two are eligible. Apply the area to see the breakdown. Saving the list keeps all four together, and Veloce checks permission again before sending.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Go from a city in your CSV to a venue search',
          body: 'Los Angeles tops your file. How many people could you email within 25 miles of a downtown show? Pick Los Angeles in the import results, check the city or enter the venue ZIP, then search the U.S. map. Choose a result and set the radius. Atlas checks the workspace, so the count can differ from your CSV. Your contact filters stay put until you apply the area.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Which cities show up most in your CSV?',
          body: 'Say Los Angeles shows up 200 times in your CSV. How many different email addresses is that? After an import, you’ll see the top three cities in the file, with each address counted once. If two rows disagree on where someone lives, I leave that address out of the city counts. Use Audience Atlas to check who you can email within 25 miles of a venue.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'When Resend doesn’t answer',
          body: 'Resend can accept an email just before the connection drops. Veloce used to mark some of those attempts as failed. Now a broadcast retry uses the same delivery ID for that person. If the answer is still unclear, check the broadcast’s delivery report before sending again.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Three ways to get started',
          body: 'If you already have a list, import it. If you’re starting from scratch, make a signup form. If you’re just looking around, try the LA presale with sample contacts. All three options are together on your first screen.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'See who you can email after an import',
          body: 'Say you have 200 contacts and import 40 new ones. That doesn’t mean you can email all 240. I kept the file results separate and added workspace totals for email eligibility and location coverage. If you have coordinates, you can go straight to Audience Atlas.',
        },
      ],
    },
    {
      date: 'December 28, 2026',
      items: [
        {
          title: 'Start with a signup form or a list',
          body: 'The first thing you saw in an empty workspace was a red warning about a missing email key. You can collect signups and write a draft before you connect a provider. I moved that reminder into Getting started and tucked away the empty reports.',
        },
      ],
    },
    {
      date: 'December 27, 2026',
      items: [
        {
          title: 'Who gets the presale code?',
          body: 'In the LA demo, 144 fans nearby can get email. Pick only the fans who clicked and the number at the top used to stay at 144. Now it shows the 36 you picked, just like the review screen.',
        },
      ],
    },
    {
      date: 'December 27, 2026',
      items: [
        {
          title: 'A clearer stop when sign-in is incomplete',
          body: 'If Google or GitHub sends you back and Veloce can’t tell which workspace or role to use, you’ll see a message asking you to sign in again. An incomplete sign-in leaves your existing session alone.',
        },
        {
          title: 'A way back from a blank page',
          body: 'During an update, I caught a page asking for a file that was already gone. If the first script fails to load, you’ll now see a Reload page button. It retries the same address when you’re ready.',
        },
        {
          title: 'Who gets the presale follow-up?',
          body: 'You save a list of six people who clicked and schedule a follow-up for Friday. A seventh person clicks Thursday night. They won’t join that list. I fixed the scheduling note that suggested they could and added a reminder when you pick a saved click list in the editor.',
        },
        {
          title: 'Skim a busy day in the changelog',
          body: 'I wrote 16 updates in one day. That’s a lot of scrolling if you just want to know what changed in Contacts. On days with five or more updates, you’ll see the headlines first. Open one or read the whole day. Search still shows the full text of every match.',
        },
        {
          title: 'Write to the contacts you picked',
          body: 'Say you imported 200 contacts and want to write to six of them. Check those six in Contacts, choose Add to List, then + New list from selection. You can do this on your phone, too.',
          list: ['Once all six are saved, choose Write a broadcast. The draft opens with that list selected. Check who qualifies for email before you send.'],
        },
        {
          title: 'One place to start with an empty list',
          body: 'I was pointing you to the same demo twice before you’d added a single contact. Now you can start with a signup form, import a CSV or try the LA example in Getting started. Once you have a contact on file, the audience overview and shortcuts show up.',
        },
        {
          title: 'How many signups came through a tagged link?',
          body: 'Say you put the same signup form in your Instagram Story and on a sign at the merch table. You get 40 submissions, but only 30 carry a tag Veloce recognizes. Capture Forms now shows that gap and separates missing tags from unfamiliar ones.',
          list: ['Choose Instagram Story and copy the link. Then choose QR code and copy that link for the sign. If someone texts the Story link to a friend, it still counts under Instagram Story.'],
        },
        {
          title: 'Did anyone actually click on Monday at 6pm?',
          body: 'Monday had the most clicks. Six in the evening was the busiest hour. Put those two numbers next to each other and I’d assume Monday at six was the big one. It could’ve been Tuesday. Email activity now shows the day and hour that led together, including ties.',
          list: ['Pick an hour to compare weekdays without tapping a tiny bar. Repeat clicks and automated activity can count, so use this to see what happened, not to pick a guaranteed send time.'],
        },
        {
          title: 'Why 12 clicks can leave you with six names',
          body: 'I added a follow-up to the LA example in Quickstart. It walks through how repeat clicks affect the count, who still qualifies and how to save the list. The FAQ covers what to check before you hit Save again if the confirmation never shows up.',
        },
        {
          title: 'Save the presale crowd as a list',
          body: 'Say six contacts from your LA presale email passed the click review. Give the list a name and save it within ten minutes. I check the addresses and permissions again before saving. If someone drops out and someone else takes their place, you’ll need a fresh review even if the count is still six.',
          list: ['Later clicks won’t add anyone. If a fan turns off tracking, they leave this list. They can still get ordinary emails they signed up for. Saving sends no email.'],
        },
        {
          title: 'How many contacts are behind those clicks?',
          body: 'Say a presale email gets 12 clicks. Three are repeats and one has no contact ID. That leaves eight linked records to check. In Analytics, open a broadcast under Top broadcasts and choose Review click audience to see how many still match the original address and pass the permission checks.',
          list: ['Owners and editors can run the review. Automated clicks can count, and the review won’t create a list or send an email.'],
        },
        {
          title: 'Who’s missing from the map?',
          body: 'If 180 of your 200 contacts have coordinates, the other 20 won’t show up in a radius search, even if you draw a bigger circle. Overview now shows that gap and takes you straight to the contacts to review. You’ll also see any invalid coordinates there.',
        },
        {
          title: 'A quiet month doesn’t mean you’re starting over',
          body: 'If you took a break between shows, the dashboard could walk you through setup all over again. Now a new workspace starts with a signup form or CSV import. Once you have contacts, the dashboard points out any issues with email eligibility or delivery setup.',
        },
        {
          title: 'A shorter menu for your workspace',
          body: 'I renamed Command Center to Overview. Capture Forms now sits with Contacts and Lists under Audience. You’ll find Broadcasts and Media together under Publishing, and Analytics and Deliverability under Reports. Your saved links still work.',
        },
        {
          title: 'See which signup links brought in new contacts',
          body: 'Say your tour signup form recorded 40 submissions. Thirty created contact records, nine came from existing contacts and one outcome is unknown. Open Analytics and select Review form performance to carry the same date range into Capture Forms. Each form shows those outcomes before you open its link breakdown.',
          list: [
            'Repeat submissions are counted separately from new records. Neither count tells you how many people agreed to receive email.',
          ],
        },
        {
          title: 'Give the fans who clicked first dibs',
          body: 'I put the choice right on the first screen of the LA demo. At 25 miles, you can preview the presale for all 144 eligible fans or check “Only fans who clicked” to start with 36.',
        },
        {
          title: 'Who’s close enough for a second LA show?',
          body: 'In the demo, 39 fans clicked an email. Twelve have a saved location within 10 miles of downtown LA. Widen the circle to 25 miles and you get 36. The other three have no location on file, so I left them out of the presale preview.',
        },
        {
          title: 'How many fans clicked twice?',
          body: 'The LA demo shows 41 clicks across three emails. Two fans clicked on two different emails, so that adds up to 39 people. Open Analytics and follow one fan into Audience Passport to see which emails they clicked.',
        },
        {
          title: 'When a fan asks you to delete everything',
          body: 'Taking someone off a mailing list is like crossing their name off a guest list. The box office still has the receipts. I took the permanent delete button out of the old admin screen while those requests need a separate review.',
          list: [
            'If someone asks to unsubscribe and have their records erased, handle the unsubscribe and keep the erasure request open for review.',
            'The individual download in the old admin screen covers the contact and linked campaign events. If Veloce can’t confirm the audit entry, the download stops.',
          ],
        },
        {
          title: 'Keep old tabs working after an update',
          body: 'Say you leave the docs open overnight. In the morning, you click Changelog and the page gets stuck looking for a file from yesterday. Now Veloce can tell when that file is gone and reload the tab once to get the latest version.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Check opt-outs before importing a list',
          body: 'If the same address shows up twice and only one row says unsubscribed, the import preview now points you to both rows. Importing leaves existing contacts alone. Check their email permission before you send.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Which rows in my CSV need a second look?',
          body: 'A duplicate count only got me halfway there. The private CSV check now points to rows you can compare in your spreadsheet. If an address appears as both subscribed and unsubscribed, the report flags the opt-out. The download still contains totals only.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Which city should I look at first?',
          body: 'I moved the private CSV check up to the homepage introduction. Pick a file or open the sample report to see which city shows up most often. The guide walks through an LA presale and how to compare signups from a merch table and an Instagram bio.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Find an update without scrolling through months of notes',
          body: 'I kept seeing the same date over and over. Each day now has one heading. Search for a word like “presale” or pick a month to find an older change.',
        },
        {
          title: 'Why can I email 144 of my 200 contacts?',
          body: 'The quickstart walks through a second night in LA, from drawing the circle to testing the ticket link. It also explains what happens if a fan signs up after you save the list.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Try a Los Angeles presale before adding contacts',
          body: 'I wanted to see who could get a presale code without importing a single contact. The demo starts with 200 fictional contacts and a 25-mile radius around downtown LA. Change the radius and review the email for the fans who qualify. You can try it from an empty dashboard, too.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Pending contacts stay off list emails',
          body: 'I saved five contacts from the map. Two were eligible for email, but the broadcast showed three. It was counting someone who hadn’t confirmed their email yet. They still belong on the list. Now the broadcast checks for confirmation and email permission before it counts or queues anyone on that list.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Write a broadcast from a saved list',
          body: 'I could draw a circle around Los Angeles, save everyone inside it to a list, then open a new broadcast and have to pick that list all over again. Now I can click “Write a broadcast” right after saving the list. I can see how many contacts match the map filters and how many are eligible for email. The draft opens with that list selected. If Veloce can’t verify the list, the editor stays closed.',
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'One-click unsubscribe for broadcasts sent through Resend',
          body: 'The unsubscribe link at the bottom of the email worked, but when I checked a broadcast in Gmail, the two headers that let you unsubscribe from your inbox were missing. I fixed that and sent another one to check.',
          list: [
            'Both headers came through in Gmail. Your email app decides whether to show the button.',
            'The link at the bottom still takes you to a page where you can unsubscribe or just turn off tracking.',
          ],
        },
      ],
    },
    {
      date: 'December 26, 2026',
      items: [
        {
          title: 'Unsubscribe from a giveaway email without opening a second page',
          body: 'If someone signed up for your list to get a download, their email app was given the same link you’d click in the footer. That page waits for a confirmation. The app now gets a separate link so it can process a one-click unsubscribe directly.',
        },
      ],
    },
    {
      date: "December 25, 2026",
      items: [
        {
          title: "Which list did I pick?",
          body: "I added the list name to the final review. If you change the test address, you’ll need to send another test before you can continue.",
        },
        {
          title: "Your first draft",
          body: "I fixed a bug that could save the subject and leave the message behind. Save Draft now keeps the subject, audience and email together on the first click.",
        },
        {
          title: "Why can’t I remove this contact?",
          body: "If someone opted out or didn’t give you permission to email them, I keep that record so a later CSV import can’t sign them up by mistake.",
        },
        {
          title: "Is sandbox mode off?",
          body: "I made Test Provider wait for an answer. If the check fails, hit Refresh status in Settings before trying again.",
        },
        {
          title: "Still waiting for the download email?",
          body: "If the form has a file link for you, tap “Didn’t get the email?” to open it without signing up again. I also added a heads-up in Capture Forms for links that look like they might expire.",
        },
        {
          title: "I already filled that in.",
          body: "Sometimes your browser filled in a signup form and Veloce missed the change. I fixed that. If your connection drops, you can also retry with the same answers without starting a second request.",
        },
        {
          title: "Did WordPress cut off your form?",
          body: "Open Embed in Capture Forms and pick your WordPress setup. I added a checklist for testing the page after you save it. If WordPress strips out the code, you can grab the form link there and put it on a button.",
        },
        {
          title: "Can you read the button?",
          body: "I added a quick fix for hard-to-read text in Capture Forms. You can reset one color without losing the others and preview what people see if they miss a field or can’t get their download.",
        },
        {
          title: "Did my test email go through?",
          body: "I fixed a case where Test Provider could report success after a failed send. Settings now tells you when your provider accepts the request. Check your inbox to confirm it arrived. If sandbox is on, you’ll see that before you click. I also separated saved settings from what the provider actually verified.",
        },
        {
          title: "What time was that in LA?",
          body: "I added a time zone picker to Email activity. Switch from New York to Los Angeles and you’ll see the same opens and clicks on West Coast time. A click just after midnight in New York shows up the night before in LA.",
        },
        {
          title: "Why didn’t the map change?",
          body: "I fixed a bug that could leave Audience Atlas showing the old count after you added or removed contacts. It also checks again if an import stops partway through, since some people may already be on your list.",
        },
        {
          title: "Who’s missing from the map?",
          body: "You can now open the list of contacts with missing or invalid coordinates right from Analytics. I also separated IP estimates from locations people shared and added a count of email-eligible contacts without tracking permission.",
        },
        {
          title: "Two fewer things to hunt for",
          body: "If you already have a list, click Import CSV in Getting started. I’ll open the importer for you. When you’re ready to send, Review sending setup takes you straight to Email delivery in Settings. I also hid the import and add buttons for people with view-only access.",
        },
        {
          title: "How many people are actually in this file?",
          body: "I added a preview so you can see how many different email addresses you’ve got before you import. It flags repeats, missing or invalid emails and columns Veloce won’t use. The check runs in your browser. Once you import, Contacts refreshes with your filters still in place.",
        },
        {
          title: "What happens when I remove a contact?",
          body: "Their notes, tags and list memberships go with them. Their email address can still be in an old signup form or campaign report. I put that in the confirmation window so you know what stays before you click Remove.",
        },
        {
          title: "Before you hit send again",
          body: "If a broadcast still says Sending, open Broadcasts and click Check delivery. I added a count of attempts still waiting for an answer after 15 minutes and the time of the oldest one. Check that against your email provider’s activity. The button won’t send anything.",
        },
        {
          title: "Did that email go out?",
          body: "If the provider says no on the first try, that email shouldn’t sit there saying pending. I fixed that. A timeout is trickier. The email might have gone out, so I keep it pending for review if a retry gets rejected or someone unsubscribes before we try again.",
        },
        {
          title: "Same email, different capital letters",
          body: "Somebody unsubscribes. A few months later you import an old list and their email is in all caps. That shouldn’t sign them back up. I fixed both CSV importers so they keep the contact you already have and leave their email preferences alone.",
        },
      ],
    },
    {
      date: "December 24, 2026",
      items: [
        {
          title: "What’s in a contact download?",
          body: "I narrowed the contact download to specific fields and added a note about what’s left out. Confirmation and unsubscribe tokens stay out of the file. If someone requests all their data, the download is only part of that review.",
        },
      ],
    },
    {
      date: "December 24, 2026",
      items: [
        {
          title: "What if some people on my list opted out?",
          body: "I don’t want one checkbox signing those people back up. If your CSV has columns Veloce doesn’t recognize, like a subscription status, I stop the import when that box is checked. Leave it unchecked to add new contacts without giving them marketing permission. People already on your list stay as they are.",
        },
        {
          title: "Can I email everyone on this list?",
          body: "Having someone’s email address doesn’t mean they signed up. I cleaned up the wording in Contacts and made it clearer that the permission box applies to the whole file.",
        },
        {
          title: "A signup form, not a widget",
          body: "I cleaned up the form builder language, made signup reporting easier to understand and removed a promise about how quickly you can install a form.",
        },
        {
          title: "Who needs this email?",
          body: "I moved the audience ahead of provider setup in the quickstart. Pick a radius around an LA venue, see who you can email and then set up sending. The dashboard also explains what you can try in the demo without sending anything.",
        },
        {
          title: "A second night in LA",
          body: "I swapped out the last-minute venue change on the homepage. You’ve added a second show in LA and you want to get a presale code to your fans. Try changing the reach of your post and see how many fans you can still email.",
        },
        {
          title: "Fixed the Sandbox shortcut",
          body: "Searching for “sandbox” used to send you to Settings. There was nothing to turn on there. I fixed the shortcut so it opens the demo, where you can pick a radius around LA and review a broadcast. The contacts are fictional. Nothing gets sent and your workspace settings stay put.",
        },
        {
          title: "Was it the Story or the link in your bio?",
          body: "I wanted to know which Instagram link actually got people on the list. You can use one form and label each link before you copy it. Compare your bio, Stories, email and other placements to see how many signups were new and how many matched existing contacts. You can also see the top cities for new contacts. Atlas shows the full audience. If someone forwards a link, it keeps its original label.",
        },
        {
          title: "You can still sign up without sharing your location",
          body: "If your browser blocks location sharing or sends back bad coordinates, you can try again or finish signing up. The form only sends your precise coordinates if you choose to share them.",
        },
        {
          title: "Getting the download on your phone",
          body: "If the email didn’t go out, fans can open the file right there on the form when there’s a download link. If there’s no link either, the form tells them how to get help. I also added a check for links you paste into the editor.",
        },
        {
          title: "Fixed a city search issue in Atlas",
          body: "If you typed a new city or ZIP before the last search finished, the old suggestions could pop back up. Now they clear as you type and stay gone if you clear the search.",
        },
        {
          title: "The pin stays where you put it",
          body: "Drop a pin or drag it and the area updates right away. A slow lookup for the place name can’t move another pin or bring back an area you cleared.",
        },
        {
          title: "What time are people actually clicking?",
          body: "I wanted to see when most of the activity happens. In Analytics you can switch between opens and clicks, then pick an hour to compare days of the week. Times are local to you. If someone clicks twice, that counts twice.",
        },
        {
          title: "Did everyone make it onto the list?",
          body: "When you save a filtered audience or a group of contacts to a list, Veloce checks each batch. If the connection drops or only some contacts get added, you’ll see how many went through and where to finish.",
        },
      ],
    },
    {
      date: "December 18, 2026",
      items: [
        {
          title: "One last check before the download goes out",
          body: "I added another check for the email address and opt-out status right before a capture form sends a download. If that check fails, the form keeps the submission and skips the email.",
        },
        {
          title: "The side-by-side comparison fits on your phone",
          body: "You can see post views and the number of people you can email together on one screen. Tap to see who qualifies. I also put the steps from signup to show night in one guide.",
        },
        {
          title: "How many more fans would another city add?",
          body: "In Next Stop you can compare interest by city and see who you can email. Pick one city or combine a few. A fan who shows up in two cities only counts once. You can also try a local alert in two spots on two sample storefronts, match the page style or keep your own button color, and save the placement. It’s a demo. No Shopify store is connected and no email goes out.",
        },
        {
          title: "What if the venue changes?",
          body: "I put a fictional LA show on the homepage so you can try losing access to a social account, change a post’s reach and see what happens to your email audience when someone unsubscribes. There’s also a CSV with four sample contacts you can download.",
        },
        {
          title: "Who’s opted into tracking?",
          body: "Of the people you can email, how many allow tracking today? Audience Passport now shows that count. I added a note in Analytics explaining why past open and click rates include all reported sends, even the ones without tracking.",
        },
        {
          title: "How many old submissions are sitting in your forms?",
          body: "Workspace owners can pick 30, 90, 180 or 365 days in Capture Forms and see how many submissions are older than that, including ones with no contact attached. It’s just a count. Nothing gets deleted.",
        },
        {
          title: "What does “confirmed” mean?",
          body: "A signup or import can mark a contact as confirmed without verifying their inbox. I made that clearer in contact details, imports and the guides. You can also unsubscribe a sample contact on the homepage and watch the count change without touching your own list.",
        },
      ],
    },
    {
      date: "December 17, 2026",
      items: [
        {
          title: "A phone number doesn’t mean “text me”",
          body: "You can still ask for a number while texting is off. Older text-only forms say they’re unavailable. Filling out a form again leaves the saved number and text preferences alone.",
        },
        {
          title: "Did the form go through?",
          body: "I changed when the form says you’re all set. It waits for your answers to save and for you to make it onto the list, if required. If you lose your connection, retrying the same answers on the same open form won’t double up the submission or delivery. You’ll also see whether a download request was saved and whether the email actually went out.",
        },
        {
          title: "Keep the emails, skip the tracking",
          body: "New contacts get a separate, optional tracking checkbox on email signup forms. It starts unchecked. Signing up again leaves existing choices alone. Already subscribed? The unsubscribe link also lets you turn off tracking and stay on the list.",
        },
        {
          title: "Why your open and click counts might drop",
          body: "New opens, clicks and downloads only count with tracking permission. Older links still work but don’t record activity. Clicking an email link no longer changes your saved location, and “view in browser” opens a general copy of the broadcast.",
        },
        {
          title: "Still using an old signup link?",
          body: "The standalone signup page is closed. Use the publisher’s current form. Older confirmation emails now ask you to confirm, and you’ll need to contact the publisher for files promised through those old links. Current forms still deliver downloads.",
        },
        {
          title: "What does a scheduled time mean?",
          body: "That’s the earliest Veloce can start processing your broadcast. Delivery can take longer. I also fixed unsubscribes for people already on the suppression list so opting out still removes marketing permission. Bulk list cleanup for owners is paused to protect contacts and opt-out history.",
        },
        {
          title: "What’s on hold with automations",
          body: "I paused creating and running custom automations, automatic confirmation reminders, removal of pending contacts after seven days and automatic cleanup. Your contacts, opt-outs, saved automations and history are still there. Settings separates paused workflows from activity you ran yourself. Reviewed broadcasts, initial confirmations and requested form deliveries work separately.",
        },
        {
          title: "A click doesn’t tell you why someone clicked",
          body: "Contact cards now separate saved tags from recent opens and clicks. I kept the old tags and stopped updating the automatic labels. Recent activity is calculated when you ask for it, where tracking is allowed.",
        },
        {
          title: "Before you turn a filter into a list",
          body: "Filtered actions wait for an exact count. If pages come back incomplete, repeat contacts or change totals while the list is being built, Veloce stops. The limit is 25,000 contacts, and the audience can still change. CSV exports follow your editing permissions.",
        },
        {
          title: "Less scrolling before you can try the demo",
          body: "I trimmed the intro and made the section picker smaller on phones. All ten tools are still there, including the map example in Atlas. The demo walks you through broadcast review without sending anything.",
        },
        {
          title: "Contacts on a phone",
          body: "I put the name, email, status and distance, when available, up front. Open a contact for the other actions, including delete. Help now points you to Atlas, the Audience Receipt for your filters and the Passport report.",
        },
        {
          title: "Finding the same tool in two places",
          body: "Capture Forms, Audience Atlas and Audience Passport now go by the same names in Command Center and search. You’ll find them in the usual spots, and the sample contact passport is still there.",
        },
        {
          title: "What’s on your list right now?",
          body: "Analytics opens with Audience Passport. You can see how many contacts you have permission to email and how many have location data. I tucked printable reports and media kits into one panel. The same refresh checks, report limits and sharing review still apply.",
        },
      ],
    },
    {
      date: "December 16, 2026",
      items: [
        {
          title: "One last look before you export",
          body: "Audience Receipt shows the count, areas and location source you actually applied in Contacts. Moving a pin won’t change that count until you apply the filter. List and export actions wait for a count, and exports still ask you to confirm you’re handling personal data.",
        },
        {
          title: "How many people in that circle can you email?",
          body: "I gave the map in Contacts more room. Atlas separates everyone in the area from the people you can email. You’ll see when counts are loading or unavailable. Only verified totals show up. Apply the filter when you’re ready to use it.",
        },
        {
          title: "What’s the form for?",
          body: "Start with what you want to do, like growing a list or getting people to an event. You can still pick a familiar form type and go through setup, permissions, design and review.",
        },
        {
          title: "Building a form on your phone",
          body: "I shortened the step menu, added icons for form types and made field errors easier to find and read. Publishing creates the link even if the name uses a different alphabet. Only people with editing access can edit or delete forms. Delete is off on its own and asks you to confirm. Existing embeds haven’t changed.",
        },
        {
          title: "Double-checking the media kit before it goes out",
          body: "The export check uses the numbers you’re looking at. Leaving a workspace cancels old requests. I added tests for refreshed reports, viewer permissions, blocked print windows and switching tabs.",
        },
        {
          title: "Fewer requests from tabs you left open",
          body: "Analytics, live activity and Deliverability wait for one request to finish before starting another. They pause in hidden tabs, refresh stale numbers when you return and cancel old requests when you leave or change filters. Deliverability also stopped reusing saved results based on workspace alone. Broadcast delivery hasn’t changed.",
        },
        {
          title: "Try searching for “media kit”",
          body: "Search also finds Capture Intelligence, market comparisons and the sample workspace. I fixed the Contacts link, added a close button and kept keyboard focus inside search while it’s open. Help and shortcuts use the same names you see in the workspace and fit better on phones.",
        },
        {
          title: "You can start before you set up email",
          body: "I replaced the repeated setup cards with one guide for new workspaces and anyone still setting up delivery. Try the demo, collect signups and see who you can email. Set up sending when you’re ready. The guide flags what’s still unknown without making extra requests or sending anything.",
        },
        {
          title: "From signups to a map to a report",
          body: "I grouped those three steps in Command Center. You can still filter by the quality of your location data. Form editing links follow your workspace permissions.",
        },
        {
          title: "What would you send a promoter?",
          body: "Build a printable media kit in Analytics or from a market comparison you’ve applied. Pick a purpose, preview the rounded-down counts and confirm you’re ready to share before opening the PDF view. Counts under 20 and small or narrowly filtered markets stay hidden. There’s no public link.",
        },
        {
          title: "Save a form report or market comparison as a PDF",
          body: "You can print results for one form or compare areas without counting the same person twice. Analytics reports also include recorded form activity. The PDF explains where the numbers came from and their limits. It leaves out contact details and uses your browser.",
        },
        {
          title: "Take your Analytics report with you",
          body: "Pick a date range and open a printable Veloce report with current audience coverage, recorded campaign activity and notes on what the numbers mean. Save it as a PDF from your browser. No contact details or outside services are involved.",
        },
        {
          title: "How many contacts are behind those signups?",
          body: "Capture Intelligence shows submissions and distinct contacts still linked to a form over 7, 30 or 90 days. You can check how many are eligible for email, how many contacts have usable coordinates and where the location data came from. These are totals only, with gaps labeled. No raw IPs or contact details. A submission alone doesn’t prove you gained a new subscriber.",
        },
        {
          title: "What does the provider check tell me?",
          body: "I split sender details, delivery and branding into separate panels. Save changes before testing. The check tells you what’s configured, without promising delivery. Saved SES keys stay hidden like the other provider keys. I also removed schedule and performance claims the automation cards couldn’t verify.",
        },
        {
          title: "Editing a scheduled broadcast",
          body: "Bring it back to drafts first, then review it again. Sent broadcasts stay read-only. I tightened up the broadcast cards and made the editor, narrow preview and phone review easier to use. You still need a verified test, a fresh recipient count and a final confirmation.",
        },
        {
          title: "Where did everything go?",
          body: "The menu follows Audience, Acquisition, Messaging, Reporting and Workspace. On phones you can see your current section and open search or help from the header. I made button borders, type and tap targets consistent across the workspace. The public site and embedded forms look the same.",
        },
        {
          title: "Set the radius before you get to the map",
          body: "I moved the controls above the map. You can use the keyboard and see what’s still a draft before you hit Apply. Pins now work when latitude or longitude is zero. On phones, Contacts shows confirmation status and spells out the health labels.",
        },
        {
          title: "Changed your mind about sharing your location?",
          body: "You can cancel or remove your device location before submitting a form. A late response won’t put it back. The form makes it clear when your location is ready to share and when the form actually went through. The IP notice stays visible. I also tightened up the Capture Forms layout.",
        },
        {
          title: "Fewer swipes through Contacts",
          body: "Page controls are above the table. Pick 10, 25 or 50 rows and select contacts on that page. I labeled approximate distances and tightened up Command Center and Analytics, including what you see when growth is zero. Filters and calculations haven’t changed.",
        },
        {
          title: "Put some dates on the tour",
          body: "After you apply and compare a few areas, give the plan a temporary name and add dates if you have them. Open each stop’s contacts in a new tab with the same area and location source filters, or download the totals from Audience Compare. Adding a date won’t schedule a broadcast.",
        },
        {
          title: "How many fans are in both cities?",
          body: "Clear unrelated filters and apply a few circles in Contacts. You’ll see local counts, overlap and how many different people you can email across those areas. The comparison uses your location source filter. It shows totals and doesn’t give you permission to send.",
        },
        {
          title: "The numbers I’d want to see first",
          body: "Command Center puts total contacts, who you can email and how many people you can map together. Jump straight to the map or check missing locations and unknown sources. Those links start fresh without your last radius. Provider setup and recorded engagement are separate from email eligibility.",
        },
        {
          title: "What’s in that CSV?",
          body: "Audience Discovery checks for duplicates, missing fields, subscription labels and location coverage in your browser. No account, upload or outside lookup. The report you download leaves out contact details and place names. A label in a spreadsheet can’t verify consent.",
        },
        {
          title: "Try building an audience from scratch",
          body: "Pick a goal in Audience Blueprint. Compare sample audiences by area, check where location or permission is missing and take that exact group into a practice broadcast review. The demo runs locally. You can download the fictional totals without contact details.",
        },
        {
          title: "Where did that location come from?",
          body: "Filter by IP estimate, location shared by the visitor, unknown source or missing coordinates. That choice follows you through Contacts, saved filters, radius counts and filtered exports. Background pins still show the whole workspace. If a radius is invalid, Veloce stops instead of widening your audience.",
        },
        {
          title: "Take a closer look at a sample contact",
          body: "Audience Passport shows how someone joined, what they agreed to and where their location came from. In Audience Health, compare how complete the data is and open a contact from the group you’re looking at. Both use the same fictional audience and run locally.",
        },
        {
          title: "Five tour stops, one list",
          body: "Tour Planner shows who you could email near each sample stop and where the audiences overlap. Take the combined list into a practice review and each fan counts once. It runs locally without a map service or a real send.",
        },
        {
          title: "Try moving the radius",
          body: "In Audience Lens, pick a sample campaign, change the radius and filter by location source. See who’s close by and who you can email, then take that group into broadcast review. It’s a local demo with fictional contacts. No account, map service or email send.",
        },
      ],
    },
    {
      date: "December 15, 2026",
      items: [
        {
          title: "Where did this location come from?",
          body: "I separated recent form submissions from the location saved on the contact. You can tell an IP estimate from a location someone shared. Older records say when the source is unknown. Workspace owners can see the recorded IP address.",
        },
        {
          title: "Location estimates on new forms",
          body: "New forms now estimate location from the IP address by default. You can turn that off. The form explains what it collects when someone submits it, and sharing device location is still optional. Existing forms keep their settings.",
        },
        {
          title: "Did you test this version?",
          body: "The server checks that the test matches the saved draft. If the draft changed or the review expired, you’ll need to go through review again before sending or scheduling. Take a scheduled broadcast off the calendar before editing it.",
        },
        {
          title: "A new contact isn’t always net growth",
          body: "Analytics separates who you can email and map today from activity during the dates you picked. Open and click rates need measured sends. New contacts and download clicks are labeled as such, since a fan can click more than once. I also fixed a bug where a slow report could replace the one you just picked.",
        },
        {
          title: "One last look at the form",
          body: "Set up the form, choose permissions and fields, then work on the design. Before publishing you can check the list, location settings, layout and preview. Each public form keeps its own answers and guards against double submissions. The radius panel respects reduced motion and stops animating when you leave.",
        },
        {
          title: "Getting the first broadcast out",
          body: "I updated the guide, provider setup and FAQ to cover permission, missing locations, test sends and what the reports can tell you. Overview has a four-step checklist for each account and workspace. On phones you can jump straight to the docs page you need.",
        },
        {
          title: "Try a broadcast without sending one",
          body: "Filter a fictional audience, pick an area, customize a working form preview and walk through broadcast review. The Analytics numbers are labeled as examples. Nothing goes out.",
        },
        {
          title: "How the pieces fit together",
          body: "I kept “Stop Renting Your Audience” and added a walk-through from a signup form to a local list, broadcast review and Analytics. Try filtering the sample contacts. Being eligible for email doesn’t guarantee delivery.",
        },
      ],
    },
    {
      date: "December 14, 2026",
      items: [
        {
          title: "Before you hit Send",
          body: "Check the test address, audience and timing. If the recipient count or targeting changes, you’ll need another review. Changing the styling or plain-text version also expires the test. Drafts stay in their workspace and the editor locks while Veloce prepares the review.",
        },
        {
          title: "How often does your form get filled out?",
          body: "Compare recorded loads, submissions and submissions per load over 7, 30 or 90 days. Missing numbers don’t show up as zero. You can still edit the form if the report won’t load.",
        },
        {
          title: "What fans see on their phones",
          body: "The preview uses the same layout, colors, fields and thank-you message as the published form, including slim and compact layouts. Switch between phone and desktop widths without adding a contact. In this version, new forms had location collection turned off by default. Forms with it enabled explained IP estimates and asked for precise coordinates only if the visitor chose to share them.",
        },
        {
          title: "Who can you email inside the circle?",
          body: "The map separates contacts with coordinates, people inside your areas and those eligible for email there. If two circles overlap, each person counts once. You’ll see when location data or counts are missing.",
        },
        {
          title: "Your map remembers where you left off",
          body: "Applied circles come back in Contacts and on the map in the same browser tab. Each account and workspace has its own selection. Saved filters bring back the dates and the map. You’ll see area matches and email eligibility separately.",
        },
        {
          title: "How many of those contacts can you email?",
          body: "When the count is available, Overview shows confirmed contacts you can email alongside the full list. I also made keyboard focus, help and errors easier to follow, added keyboard access to the show-password button and updated empty and loading screens.",
        },
        {
          title: "When a radius count is an estimate",
          body: "If a live count isn’t available, the map tells you whether the estimate comes from clusters or the contacts already loaded. Change the area and it checks again.",
        },
        {
          title: "Fixed a reload loop",
          body: "If your browser asks for an old file after an update, Veloce limits how often it retries so a bad connection won’t keep reloading the page. Search, shortcuts and help now load when you open the dashboard.",
        },
        {
          title: "I brought the sidebar back",
          body: "I gave the dashboard a little more room and toned down the borders across Overview, Contacts, Broadcasts, Analytics, Deliverability, Settings, Capture Forms and Media.",
          list: [
            "The desktop sidebar is back, and the mobile menu supports keyboard navigation and closes with Escape.",
            "Keyboard focus returns to the menu button when you close it. Destructive confirmations default to Cancel, and animations respect reduced-motion preferences.",
          ],
        },
        {
          title: "What happens if someone’s already on your list?",
          body: "Importing a CSV keeps existing contacts and their permission settings intact. Imports and bulk actions show what was added and what was skipped. You can’t accidentally remove suppressed contacts with a regular delete.",
          list: [
            "Quoted CSV fields can contain line breaks without being split into separate contacts.",
            "Contact status filters distinguish confirmed, pending and suppressed records more clearly.",
          ],
        },
        {
          title: "What if a send gets interrupted?",
          body: "I tightened up how the editor saves drafts and keeps the review in sync. If delivery gets interrupted or the result is unclear, Veloce won’t just try again blindly.",
          list: [
            "Changes to the content can require a fresh test before sending.",
            "The delivery process rechecks recipient eligibility and consent.",
          ],
        },
        {
          title: "Missing numbers shouldn’t look like zero",
          body: "Analytics and Deliverability flag missing or incomplete activity. I also fixed the form submission count so it checks the database total, even when only part of the list loads.",
          list: [
            "Reports no longer quietly present truncated data as complete.",
            "A workspace with no sending history is not given a misleading deliverability score.",
          ],
        },
        {
          title: "Changing a logo shouldn’t touch your email settings",
          body: "Saving branding or provider settings only updates what you changed. Saved credentials stay put unless you change them. If settings fail to load, you’ll see that instead of an empty setup screen.",
          list: [
            "Sending settings can be changed by workspace owners.",
            "The Security tab checks whether two-factor authentication is already enabled. Account security changes and recovery-code handling have additional safeguards.",
          ],
        },
        {
          title: "Go back a step without losing your form",
          body: "The builder keeps your draft, checks that your list is available and prevents two saves from running at once. Switching form types clears giveaway content the new form can’t use.",
        },
        {
          title: "Find that file by name",
          body: "Search Media by filename or filter by file type. Delete asks for confirmation, storage totals refresh after changes and shared links are labeled as public.",
        },
      ],
    },
    {
      date: 'December 13, 2026',
      items: [
        {
          title: "When Settings can’t load",
          body: "If the team list or audit log fails to load, Settings tells you what happened. It used to leave the last view on screen.",
        },
      ],
    },
    {
      date: 'September 20, 2026',
      items: [
        {
          title: 'See how much bandwidth your giveaways are using',
          body: 'Media now shows two meters instead of one. Storage is how much room your files take up. Downloads is what those files cost to hand out, which is the number that matters if a giveaway takes off, and each file shows how many times it has been claimed this month.',
        },
      ],
    },
    {
      date: 'September 20, 2026',
      items: [
        {
          title: 'Media: see everything you have uploaded in one place',
          body: 'Uploaded files were only visible inside the capture form builder, which meant you could see them at the moment you were about to use one and nowhere else. There is now a Media page under Growth.',
          list: [
            'Images show a thumbnail; everything else shows its type, so the grid is scannable rather than a wall of identical icons.',
            'Each file says which capture forms are giving it away, and files in use cannot be deleted by accident.',
            'Filter by images, audio, documents or archives, copy a direct link, and see how much of your space is left.',
            'MP3, text and CSV were always accepted, but the upload hint did not list them and made them look unsupported. It does now.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'Export a list from the list itself',
          body: 'Opening a list showed you who was in it and gave you no way to take them with you, so the only route was to rebuild the same list as a Contacts filter and hope the two agreed. There is now an Export button on the list.',
          list: [
            'The file is named after the list, so a folder of exports is readable.',
            'Same columns and the same spreadsheet safety as the Contacts export.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'The location filter no longer hides behind a dropdown',
          body: 'The map is one of the most useful things in Contacts and it was tucked inside a collapsed bar that looked like an advanced setting, so most people never found it. It now says what it does and opens on its own whenever a location filter is already applied.',
          list: [
            'Coming back to Contacts with a radius applied shows the map, instead of a filtered list with no visible reason.',
            'The demo page shows the map straight away rather than making you go looking for it.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'Upload the file you are giving away, instead of hosting it yourself',
          body: 'A lead magnet used to need a link to a file you hosted somewhere else, which meant a Drive share or your own site, and a broken link only showed up for the person who had already handed over their email address. You can now upload the file to your library and pick it when building the widget.',
          list: [
            'Files are reusable: upload once, give it away from as many widgets as you like.',
            'Pasting a link still works, and is still the better option if you have a large list.',
            'Deleting a file that a live widget is still handing out is refused, so you cannot break a giveaway by tidying up.',
            'Up to 10 MB per file, 100 MB per account.',
          ],
        },
      ],
    },
    {
      date: 'September 18, 2026',
      items: [
        {
          title: 'The watermark across the radius map is gone',
          body: 'Our map provider started requiring an account key and stamped "API key required" diagonally across every tile until they got one. The map itself never stopped working, but it looked broken. It is now keyed, so the tiles are clean again.',
        },
      ],
    },
    {
      date: 'September 12, 2026',
      items: [
        {
          title: 'The radius filter counts your whole audience, not just the page on screen',
          body: 'The map and the "subscribers in range" figure were both worked out from the fifty contacts the table had loaded, so on a large list they described a sample. Drop a pin on a city with five hundred contacts in it and it could report two. Both now come from your full list.',
          list: [
            'The count is exact, and no longer marked with a "~" unless it genuinely is an estimate.',
            'The map plots everywhere your contacts are, with each circle sized by how many are there, so a city of five hundred no longer looks like a city of four. Hover one for the exact figure and its health split.',
            'A radius covering more than a thousand contacts used to quietly stop counting at a thousand. It no longer does.',
          ],
        },
      ],
    },
    {
      date: 'September 11, 2026',
      items: [
        {
          title: 'The docs no longer say SMS works, because it does not yet',
          body:
            'The FAQ answered "Can I send SMS messages too?" with "Yes", and the feature list ' +
            'presented SMS and RCS as things you could use today. Neither was true: SMS sending ' +
            'is switched off, and RCS was never built. Those pages now say what is actually ' +
            'available, and the privacy policy and terms have been corrected the same way.',
          list: [
            'Signup forms do already collect phone numbers and SMS consent, so the audience is being built',
            'Sending stays off until 10DLC registration clears with the carriers, which is a separate approval process',
            'RCS is on the roadmap and nowhere else',
          ],
        },
      ],
    },
    {
      date: 'September 10, 2026',
      items: [
        {
          title: 'Phone numbers are kept in one place, in one format',
          body:
            'Contacts were storing phone numbers in two different places depending on how they joined: ' +
            'numbers from a signup form went one way, numbers from an import or added by hand went another. ' +
            'The Contacts table papered over it by reading both. Everything now lives in one field, saved in ' +
            'international format, so a number means the same thing wherever it came from.',
          list: [
            'Adding a contact with a number that cannot be read now tells you, instead of saving the contact without it',
            'Importing a CSV now lists any numbers it could not read, separately from rows it skipped entirely',
            'Numbers are stored as +15125550199 whether you type them that way or not',
          ],
        },
      ],
    },
    {
      date: 'August 21, 2026',
      items: [
        {
          title: 'Send to an area, properly',
          body: 'Filter your contacts by radius, then turn the result into a list and send to it. Choosing "Geo-Targeted" on a broadcast used to show a map that quietly did nothing - the radius was never applied and the broadcast went to your whole audience. That option has been removed rather than half-fixed.',
          list: [
            'Contacts, then draw a radius, then "Create list from these" - the list appears in the audience picker on a broadcast',
            'A list can be checked before you send, which a map cannot',
          ],
        },
        {
          title: 'The radius filter actually filters',
          body: 'Applying a radius showed the right count and then listed everybody. Two requests were racing and the unfiltered one usually won. It now shows the contacts inside the radius, and the export and list buttons act on exactly that set.',
          list: [
            'Selecting more than one area now searches all of them. Only the first was used, so adding a second area could empty your list entirely',
            'Picking 25 miles gave you 10 - the radius was being dropped on the way to the server',
            'Export CSV takes your current filter instead of always exporting everyone',
            'Contacts outside the radius are dimmed on the map, so it is clear what is selected',
          ],
        },
        {
          title: 'Smaller fixes',
          body: 'A pass over things that were wrong rather than merely rough.',
          list: [
            'The joined-after and joined-before filters were two unlabelled empty boxes',
            'The calendar view was showing the table underneath it',
            'Pages no longer get cut off on a phone',
            'Feedback, Newsletter, Event RSVP and SMS capture forms can be created - four of the six types could not be saved',
            'A coupon form now has somewhere to put the coupon code',
          ],
        },
      ],
    },
    {
      date: 'August 17, 2026',
      items: [
        {
          title: 'Choose when a broadcast sends',
          body: 'The last step of sending now asks when. Send now goes out immediately; schedule picks a date and time, shown in your own timezone. Previously there was no way to say when you wanted something to send.',
          list: [
            'A scheduled broadcast can be put back to draft any time before it goes',
            'Scheduled sends are now picked up within five minutes of the time you set, rather than once a day',
          ],
        },
        {
          title: 'Send now actually sends',
          body: 'Pressing Send did not send. It marked the broadcast as pending and handed it to a job that ran once a day at midnight UTC, so anything sent after that hour waited until the following night with nothing on screen to say so. Send now sends, and tells you how many it reached.',
        },
        {
          title: 'Your dashboard numbers are back',
          body: 'Audience, Broadcasts Sent, Avg Open Rate and Avg Click Rate all showed a dash on the overview page regardless of what was in the account. The figures were being read from the wrong place and never reached the cards. Recent activity was blank for the same reason.',
        },
        {
          title: 'A large send can no longer be sent twice',
          body: 'A broadcast too big to finish in one pass is completed in the background. Two internal corrections here: that follow-up could not record its own progress, and a send running longer than the interval between checks could be picked up a second time while the first was still going, which would have delivered it twice to the same people. Neither had been reached yet, as no send has been large enough.',
        },
      ],
    },
    {
      date: 'August 16, 2026',
      items: [
        {
          title: 'Broadcasts to a list work',
          body: 'Choosing a list as the audience failed with "Failed to create campaign", and picking Geo-Targeted made the draft stop saving. Both were the database rejecting a value the picker offered. Both audiences now work, and a rejected value says which one it was instead of reporting a generic failure.',
        },
        {
          title: 'Test sends arrive',
          body: 'Send yourself a test reported success and delivered nothing - it was wired to a provider that had never been configured. It now sends through your workspace provider with your branding, so the test looks like the real thing, and it tells you when the provider rejects it rather than claiming it was sent.',
        },
        {
          title: 'Preview without leaving the editor',
          body: 'Send Me A Preview is now in the editor itself. The split view also updates as you type - it painted once and then went stale, which is why it seemed to need clicking around to refresh.',
          list: [
            'The subject line suggester has been removed. It assembled confident-sounding lines out of the most common word in your draft, which is the wrong kind of help for the one line that decides whether the rest gets read',
          ],
        },
        {
          title: 'Analytics counts everyone',
          body: 'Subscriber growth read at most a thousand contacts and counted those, so on a large list the chart was flat and new signups were invisible. It is now counted by the database with no ceiling.',
          list: [
            'Capture form submissions and downloads now appear in analytics - they had no campaign attached, so they were excluded from every figure on the page',
            'The live activity feed works, and shows only your own workspace',
          ],
        },
        {
          title: 'Unsubscribing takes effect immediately',
          body: 'A large broadcast is delivered in batches over time. Someone who unsubscribed while one was in flight was still sent it, because the recipient list was fixed when the send started. Opting out now applies to a broadcast already on its way, not just the next one.',
        },
        {
          title: 'Contacts',
          body: 'The phone column is now shown, Export CSV has moved somewhere findable, and each export button says which set of contacts it means.',
          list: [
            'Ticking rows and exporting now exports those rows, rather than everything matching the current filter',
          ],
        },
        {
          title: 'Capture forms',
          body: 'Adding someone to a list is now an explicit choice on the form rather than something that happened automatically. A form that hands over a file and a form that signs someone up for future mail are different promises.',
          list: [
            'The delivery email can be edited per form - subject, message, and where the download button goes',
            'A headline field was added to that email',
            'The download stays behind the email when the email was sent, and is still offered on screen when it was not',
            'Embedded forms size themselves correctly - no clipped email field, no giant placeholder while loading, and they fill the width the page gives them',
          ],
        },
        {
          title: 'Signing in with Google and GitHub',
          body: 'Both were broken by an internal rename and now work again.',
        },
        {
          title: 'Marketing consent is enforced',
          body: 'Consent is recorded when contacts are imported, and automated emails now respect the same rules broadcasts do. Automations could previously mail people that a broadcast would have skipped.',
        },
      ],
    },
    {
      date: 'August 10, 2026',
      items: [
        {
          title: 'Capture forms now send the download they promise',
          body: 'A lead magnet form told people to check their inbox for their download link, and no email was ever sent. The link is now emailed as soon as the form is submitted, and it also appears on screen straight away so it arrives whether or not the email does.',
          list: [
            'If the email cannot be sent, the form says so instead of claiming it is on its way',
            'Opening the link is recorded, so you can see who claimed a download',
          ],
        },
        {
          title: 'Confirmation emails were never being sent',
          body: 'Signups through a capture form or an embedded form should receive a confirmation email. None of them ever did, because the sending was wired to a provider that had never been configured. It now uses the same provider setup as everything else.',
        },
        {
          title: 'Unsubscribes are remembered',
          body: 'Unsubscribing deleted the contact outright. That meant re-importing a list could quietly put someone back on it and start emailing them again. An unsubscribe is now kept as a permanent record: the contact stops receiving everything immediately, and stays that way even if the same address is imported later.',
          list: [
            'Their history is no longer erased, so past broadcast results stay accurate',
            'Use the delete option on a contact if you need their data removed entirely',
          ],
        },
        {
          title: 'Signing up could get stuck',
          body: 'The security check on the signup and sign-in forms could hang without ever finishing, leaving Create Account greyed out with no way forward. It now gives up after a short wait and lets you continue.',
        },
        {
          title: 'Passwords need at least 12 characters',
          body: 'The minimum was six. New passwords need twelve, and a passphrase is a good way to get there. Existing passwords keep working, and signing in is unaffected.',
        },
        {
          title: 'Smaller corrections',
          body: 'A pass over the marketing site and documentation for things that were inaccurate rather than merely rough.',
          list: [
            'Setup instructions asked for full-access provider keys; they now ask for send-only permissions, which is all Veloce uses',
            'Documentation links for features that had no page were removed rather than quietly showing the introduction',
            'The homepage "get notified" form was posting to a workspace that does not exist, so it never captured anyone',
            'Removed audience and campaign figures that were not real',
            'Pages now open at the top when you navigate to them',
          ],
        },
      ],
    },
    {
      date: 'August 4, 2026',
      items: [
        {
          title: 'Radius search actually works',
          body: 'Filtering contacts by distance from a point returned an error every time it was tried. It works now. Radius is measured consistently between filtering and sending, so the people you see are the people who get the broadcast.',
          list: [
            'Imported contacts need latitude and longitude columns to appear in a radius search - the CSV template now includes them',
            'Contacts who sign up through a capture form get their location automatically',
          ],
        },
        {
          title: 'Your brand colours and logo are used',
          body: 'Setting a logo and brand colours in Settings previously changed nothing anywhere. They now appear in the broadcasts you send and on the public web version of a broadcast.',
        },
        {
          title: 'Capture forms fit the page they are on',
          body: 'Embedded forms resize themselves to their content instead of using a fixed height guessed when you copied the code. That fixes forms being cut off on narrow screens and leaving empty space on wide ones. Re-copy your embed code to pick this up.',
        },
        {
          title: 'Lists and saved filters are no longer both called segments',
          body: 'A list is a group you put contacts into and they stay there. A saved filter re-runs itself every time you apply it. Both were called segments, which made it unclear which one you were looking at. Saved filters now show when one is applied and can be cleared or removed.',
        },
        {
          title: 'The template picker has been removed',
          body: 'New broadcasts open on an empty editor. The picker interrupted writing more than it helped, and saved templates went with it. (Announced July 25.)',
        },
      ],
    },
    {
      date: 'August 3, 2026',
      items: [
        {
          title: 'Sending now has steps',
          body: 'Writing and sending used to be one button and one confirmation. It is now write, preview, send yourself a test, confirm who is receiving it, then send.',
          list: [
            'A test send is required before the final send, and editing the content afterwards asks for a fresh one',
            'The recipient count is real - it is produced by the same rule that picks who actually receives the broadcast',
            'The old confirmation showed an invented recipient count, an invented cost, and named the wrong email provider',
          ],
        },
        {
          title: 'Security activity on your dashboard',
          body: 'Sign-ins, contact exports and imports, deletions, credential changes and team changes are now recorded and shown to account owners.',
        },
        {
          title: 'Exports return everyone',
          body: 'Exporting contacts silently stopped at 1,000 rows. Exports are also now limited to editors and owners, and are safe to open directly in a spreadsheet.',
        },
        {
          title: 'The contacts map stays behind the menu',
          body: 'The map on the Contacts page covered the navigation bar when scrolling up.',
        },
      ],
    },
    {
      date: 'August 2, 2026',
      items: [
        {
          title: 'Bring your own Resend or SendGrid account',
          body: 'Your provider API key is saved against your workspace, so your broadcasts send from your own account and your own sending reputation. Previously the key field looked like it saved and did not.',
        },
        {
          title: 'Deliverability tells you what is missing',
          body: 'The deliverability page reported a generic failure when it simply had no sender email to check. It now says so, and links to where to set one.',
        },
      ],
    },
    {
      date: 'July 25, 2026',
      items: [
        {
          title: 'Deeper analytics, faster answers',
          body: 'Click an hour on the activity heatmap to filter the day-by-day breakdown down to just that hour. Drag across the growth chart to compare any range against the period overall, and an always-visible average line makes trends easier to spot at a glance.',
        },
        {
          title: 'Start from a template',
          body: 'New broadcasts now offer a starting point instead of a blank editor - pick the built-in two-voice template or any of your own saved templates.',
        },
      ],
    },
    {
      date: 'July 23, 2026',
      items: [
        {
          title: 'More ways to send',
          body: 'Amazon SES now works alongside Resend and SendGrid, sending raw MIME so one-click unsubscribe headers are preserved, with automatic fallback to your backup provider on transient errors. Every option is named clearly wherever you look - the homepage, previews, and docs - so choosing is about your audience, not guesswork.',
        },
        {
          title: 'Better brand consistency',
          body: 'Fixed a theme mismatch that was silently rendering headings and the Veloce wordmark in the wrong font. Everything now displays in Bebas Neue across the site.',
        },
        {
          title: 'Improved accessibility',
          body: 'Focus rings and the demo button are now visible on dark sections, and the "Skip to content" link lands on the main content instead of nowhere.',
        },
        {
          title: 'A clearer demo experience',
          body: '"Watch Demo" is now "See Live Demo" - it opens an interactive product tour, not a video.',
        },
        {
          title: 'New newsletter example',
          body: 'Added a conversational, two-voice sample template with alternating speakers and a geo-personalized greeting, ready to preview and adapt for event announcements.',
        },
      ],
    },
    {
      date: 'July 22, 2026',
      items: [
        {
          title: 'More reliable campaigns',
          body: 'Campaign sending now runs through a durable per-recipient queue. If something interrupts a send, Veloce picks up where it left off instead of starting over.',
        },
        {
          title: 'Better error messages',
          body: 'Signup issues now tell you exactly what happened and what to do next, instead of a generic error banner.',
        },
        {
          title: 'Stability improvements',
          body: 'Fixed modal focus handling, a color-palette crash, and a contrast issue affecting secondary text.',
        },
      ],
    },
    {
      date: 'July 21, 2026',
      items: [
        {
          title: 'Introducing Deliverability Center',
          body: 'A new dashboard for understanding and improving email health. Check your domain setup, monitor authentication, and get recommendations for improving deliverability.',
          list: [
            'SPF, DKIM, DMARC, and MX checks',
            'Deliverability health scoring',
            'Domain verification tools',
            'Actionable, prioritized recommendations',
          ],
        },
        {
          title: 'Stronger foundations',
          body: 'Expanded TypeScript coverage across the app and improved API reliability.',
        },
      ],
    },
    {
      date: 'July 20, 2026',
      items: [
        {
          title: 'A stronger sending foundation',
          body: 'Rebuilt the email infrastructure to make providers interchangeable, with automatic fallback when one fails, smarter retry handling, and clearer send activity tracking.',
        },
        {
          title: 'Better testing tools',
          body: 'Added Sandbox Mode so you can test campaigns without sending real emails - preview engagement, analytics, and campaign behavior before going live.',
        },
        {
          title: 'Faster platform performance',
          body: 'Improved database performance, API consistency, and demo setup.',
        },
      ],
    },
    {
      date: 'July 19, 2026',
      items: [
        {
          title: 'Veloce becomes Audience OS',
          body: 'The product is shifting from a newsletter tool into a complete audience ownership platform. Updated language and navigation across the app:',
          list: [
            'Newsletters → Broadcasts',
            'Subscribers → Contacts',
            'Lists → Segments',
            'Widgets → Capture Forms',
          ],
        },
        {
          title: 'Better visibility',
          body: 'Added error monitoring, improved analytics, login tracking, and cleaner audience insights.',
        },
        {
          title: 'Cleaner experience',
          body: 'Removed unused systems, simplified navigation, and improved overall stability.',
        },
      ],
    },
    {
      date: 'July 18, 2026',
      items: [
        {
          title: 'Stronger security',
          body: 'Completed a security pass across the platform, including better protection for user data, safer authentication flows, improved API security, and updated dependencies.',
        },
        {
          title: 'Smarter capture forms',
          body: 'Forms now adapt based on what you are collecting - coupons reveal coupon codes, feedback forms collect responses, and lead magnets deliver downloads.',
        },
        {
          title: 'Better location tools',
          body: 'Improved geo-targeting with draggable map markers, saved location settings, and better location accuracy.',
        },
      ],
    },
    {
      date: 'July 17, 2026',
      items: [
        {
          title: 'Better onboarding',
          body: 'Added transactional emails for account creation and password resets.',
        },
        {
          title: 'Improved messaging tools',
          body: 'Added RCS previews, SMS improvements, location-based campaigns, and provider setup guidance.',
        },
        {
          title: 'Better imports',
          body: 'CSV imports now include clearer templates and guidance.',
        },
      ],
    },
    {
      date: 'July 16, 2026',
      items: [
        {
          title: 'More control over capture forms',
          body: 'Added full styling customization for widgets - colors, appearance, size, and embed behavior.',
        },
        {
          title: 'Audience targeting improvements',
          body: 'Added multi-location targeting, saved segments, and subscriber counts by area.',
        },
        {
          title: 'SMS and RCS foundations',
          body: 'Built the infrastructure for richer messaging beyond email.',
        },
      ],
    },
    {
      date: 'July 15, 2026',
      items: [
        {
          title: 'Better campaign infrastructure',
          body: 'Reworked campaign sending for reliability and scale, with improved queue handling, progress tracking, and better failure recovery.',
        },
        {
          title: 'Own your archive',
          body: 'Sent newsletters can now live as public pages, giving your content a longer life beyond the inbox.',
        },
        {
          title: 'Stronger positioning',
          body: 'Updated the product experience around audience ownership instead of just newsletters.',
        },
      ],
    },
    {
      date: 'July 14, 2026',
      items: [
        {
          title: 'Building the foundation',
          body: 'Added reusable UI components, improved SEO, and strengthened campaign workflows.',
          list: [
            'Component library',
            'Template saving',
            'Provider testing',
            'Structured metadata',
            'Improved search',
          ],
        },
      ],
    },
    {
      date: 'July 13, 2026',
      items: [
        {
          title: 'Email + SMS together',
          body: 'Veloce now supports multi-channel communication.',
          list: [
            'Email campaigns',
            'SMS campaigns',
            'RCS previews',
            'Location-based messaging',
            'Campaign analytics',
          ],
        },
      ],
    },
    {
      date: 'July 12, 2026',
      items: [
        {
          title: 'Better audience targeting',
          body: 'Added geographic filters, a campaign calendar, subject line suggestions, and subscriber search. Also improved workspace security and launched Landing Page V3.',
        },
      ],
    },
  ]
