import HostedFormLink from './HostedFormLink'

export default function SquarespaceInstall({ url, guided = false }: { url: string, guided?: boolean }) {
  return (
    <details open={guided} className="min-w-0 border border-neutral-300 p-3 text-sm bg-white">
      <summary className="cursor-pointer font-semibold py-2">Install on Squarespace</summary>
      <div className="space-y-3 pt-2">
        <p>On Basic or unsure of your plan? A button opens your signup form without adding code to your site.</p>
        <HostedFormLink key={url} url={url} platform="Squarespace" />
        <ol className="list-decimal pl-5 space-y-2">
          <li>Edit your Squarespace page and add a <strong>Button</strong> block. On a tour page, try “Get tour dates”.</li>
          <li>Choose <strong>Attach Link</strong>, select <strong>URL</strong> and paste the link above. Save the page.</li>
        </ol>
        <details className="border-y border-neutral-300 py-2">
          <summary className="cursor-pointer font-semibold py-2">Show the form on the page instead</summary>
          <div className="space-y-2 py-2">
            <p>Use this option only if your plan supports iframes and JavaScript. <a className="underline" href="https://support.squarespace.com/hc/en-us/articles/206543167-Code-blocks" target="_blank" rel="noopener noreferrer">Check Squarespace code support</a></p>
            <p>Choose <strong>Copy Code</strong> above. Add a <strong>Code</strong> block to the page, set Mode to HTML and turn Display Source off. Paste the full code and save.</p>
            <p>For a backup, add a separate Button block below the Code block. Label it “Open signup form” and paste the same hosted URL. Visitors can still sign up if the form is blocked or cut off.</p>
            <p>An inline form shares the visitor’s IP address with Veloce when it loads. A button waits until they follow the link.</p>
          </div>
        </details>
        <p>Changing the headline later? Edit this same form in Veloce. The original link and embed load your changes the next time someone opens the page. Button text on your site stays in Squarespace.</p>
        <p className="font-semibold">Check the published page</p>
        <p>Open it signed out on a phone and a computer. Try the button with Tab and Enter. Check the form title and make sure the submit button stays visible after a validation error. Submissions are real.</p>
        <p>Check again after a plan change. If the form disappears, shows code or gets cut off, replace the Code block with the button above.</p>
      </div>
    </details>
  )
}
