// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {tapUntilGone, timeouts, wait} from '@support/utils';
import {waitFor} from 'detox';

class Alert {
    // alert titles
    confirmSendingNotificationsTitle = element(by.text('Confirm sending notifications to entire channel'));
    archivePrivateChannelTitle = element(by.text('Archive Private Channel'));
    archivePublicChannelTitle = element(by.text('Archive Public Channel'));
    channelNowPrivateTitle = (channelDisplayName: string) => {
        const title = `${channelDisplayName} is now a private channel.`;

        return element(by.text(title));
    };
    convertToPrivateChannelTitle = (channelDisplayName: string) => {
        const title = `Convert ${channelDisplayName} to a private channel?`;

        return element(by.text(title));
    };
    deletePostTitle = element(by.text('Delete Post'));
    invalidSslCertTitle = element(by.text('Invalid SSL certificate'));
    leaveChannelTitle = element(by.text('Leave channel'));
    logoutTitle = (serverDisplayName: string) => {
        const title = `Are you sure you want to log out of ${serverDisplayName}?`;

        return element(by.text(title));
    };
    markAllAsReadTitle = element(by.text('Are you sure you want to mark all threads as read?'));
    messageLengthTitle = element(by.text('Message Length'));
    notificationsCannotBeReceivedTitle = element(by.text('Notifications could not be received from this server'));
    removeServerTitle = (serverDisplayName: string) => {
        const title = `Are you sure you want to remove ${serverDisplayName}?`;

        return element(by.text(title));
    };
    logoutNotCompleteTitle = element(by.text('Logout not complete'));
    termsDeclinedTitle = element(by.text('You must accept the terms of service'));
    removedFromTeamTitle = element(by.text('Removed from team'));
    unarchivePrivateChannelTitle = element(by.text('Unarchive Private Channel'));
    unarchivePublicChannelTitle = element(by.text('Unarchive Public Channel'));

    // Alert.alert('', msg) from alertErrorWithFallback — empty title, message only.
    invalidServerResponse = element(by.text('Received invalid response from the server.'));

    // alert buttons
    cancelButton = element(by.text('CANCEL'));
    confirmButton = element(by.text('CONFIRM'));
    doneButton = element(by.text('DONE'));
    deleteButton = element(by.text('DELETE'));
    deleteScheduledMessageButton = element(by.text('DELETE'));
    leaveButton = element(by.text('LEAVE'));
    logoutButton = element(by.text('LOG OUT'));
    logoutButton2 = element(by.text('LOG OUT'));
    logoutButton3 = element(by.text('LOG OUT'));
    markReadButton = element(by.text('MARK READ'));
    noButton = element(by.text('NO'));
    noButton2 = element(by.text('NO'));
    okButton = element(by.text('OK'));
    okayButton = element(by.text('Okay'));
    removeButton = element(by.text('REMOVE'));
    removeButton1 = element(by.text('REMOVE'));
    removeButton2 = element(by.text('REMOVE'));
    removeButton3 = element(by.text('REMOVE'));
    yesButton = element(by.text('YES'));
    yesButton2 = element(by.text('YES'));
    continueAnywayButton = element(by.text('CONTINUE ANYWAY'));
    sendButton = element(by.text('SEND'));
    saveButton = element(by.text('SAVE'));

    // alert titles for channel removal/archival dialogs
    removedFromChannelTitle = element(by.text('Removed from channel'));
    archivedChannelTitle = element(by.text('Archived channel'));

    dismissChannelRemoveOrArchiveAlert = async (timeout: number = timeouts.FOUR_SEC): Promise<boolean> => {
        try {
            await waitFor(this.removedFromChannelTitle).toBeVisible().withTimeout(timeout);
            await this.okButton.tap();
            return true;
        } catch { /* not present */ }

        try {
            await waitFor(this.archivedChannelTitle).toBeVisible().withTimeout(timeout);
            await this.okButton.tap();
            return true;
        } catch { /* not present */ }

        return false;
    };

    /**
     * Dismiss the "Logout not complete" alert if it is up.
     *
     * The app raises it from logout() whenever the server-side logout request fails, which on
     * CI happens when the iOS QUIC connection to the test server dies mid-request
     * (NSURLErrorDomain -1005). It is a native Alert.alert, so dismissKnownModals cannot reach
     * it: left up it dims the screen, fails every visibility threshold, and survives into the
     * next test. "Continue Anyway" completes the logout locally, which is what the tests assert.
     *
     * Returns whether an alert was actually dismissed, so callers can distinguish a recovered
     * retry from a genuine failure.
     */
    dismissLogoutNotCompleteIfPresent = async (timeout: number = timeouts.TWO_SEC): Promise<boolean> => {
        try {
            await waitFor(this.logoutNotCompleteTitle).toBeVisible().withTimeout(timeout);
        } catch {
            return false; // Server logout succeeded, or the alert has not been raised.
        }

        try {
            await this.continueAnywayButton.tap();
        } catch {
            return false;
        }
        await wait(timeouts.HALF_SEC);
        return true;
    };

    dismissMessageLengthAlert = async () => {
        try {
            await waitFor(this.messageLengthTitle).toBeVisible().withTimeout(timeouts.FOUR_SEC);
        } catch {
            return; // Alert not shown — nothing to dismiss.
        }

        try {
            await tapUntilGone(element(by.text('OK')), this.messageLengthTitle);
        } catch {
            // Fall back to the accessibility-layer button id, re-tapping until the
            // title is gone or the last attempt rethrows.
            await tapUntilGone(this.okButton, this.messageLengthTitle);
        }

    };
}

const alert = new Alert();
export default alert;
