# Delivery review exercise

Use the isolated browser run in scripts/check-first-run.py. It intercepts provider and API requests. No real broadcast or sign-in is needed. The exercise tests the operator interface, not delivery to a mailbox.

## Scenario

A presale broadcast still says Sending. The provider may have accepted a request before the connection dropped. A second copy could give the same person two emails.

## What an operator should do

1. Open Broadcasts. An owner or editor can choose **Check delivery** on a sending broadcast. A viewer cannot run this check.
2. If an attempt needs review, keep the broadcast on hold. Check the provider’s activity for the same workspace, broadcast and time window. Use the original message or attempt identifier where available. A timestamp alone cannot establish a match.
3. If the check fails, the outcome is unknown. Use **Check again** to read the status. Do not create a replacement broadcast or resend an uncertain message.
4. A zero count only rules out unresolved dispatches older than 15 minutes for the current job. It does not confirm receipt, rule out a recent timeout or establish that a retry is safe.
5. Record the outcome in the restricted incident log. Escalate unresolved or conflicting evidence to the operator responsible for sending. A provider acceptance is not an inbox receipt. Any later authorized retry must respect current opt-outs.

## Pass criteria

At both browser widths, the owner and editor see the warning, an unavailable response and the time-qualified zero result in sequence. The viewer never sees the control. Every review request targets the displayed workspace and broadcast. The test fails on any API write. A controlled inbox and real provider activity must still be verified before live campaigns.
