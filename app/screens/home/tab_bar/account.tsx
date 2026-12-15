// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import React from 'react';
import {StyleSheet} from 'react-native';

import ProfilePicture from '@components/profile_picture';
import {CanonicalPanel} from '@constants/canonical';
import {BOTTOM_TAB_ICON_SIZE, BOTTOM_TAB_STATUS_SIZE} from '@constants/view';
import {observeCurrentUser} from '@queries/servers/user';

import type {WithDatabaseArgs} from '@typings/database/database';
import type UserModel from '@typings/database/models/servers/user';

const styles = StyleSheet.create({
    status: {
        backgroundColor: CanonicalPanel.background,
        borderColor: CanonicalPanel.background,
        bottom: 0,
        right: 0,
    },
});

export const Account = ({currentUser}: {currentUser?: UserModel}) => (
    <ProfilePicture
        testID='account-profile-picture'
        author={currentUser}
        showStatus={true}
        size={BOTTOM_TAB_ICON_SIZE}
        statusSize={BOTTOM_TAB_STATUS_SIZE}
        statusStyle={styles.status}
    />
);

const withCurrentUser = withObservables([], ({database}: WithDatabaseArgs) => ({
    currentUser: observeCurrentUser(database),
}));

export default withDatabase(withCurrentUser(Account));
