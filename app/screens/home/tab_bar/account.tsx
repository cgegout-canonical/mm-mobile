// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import React from 'react';

import ProfilePicture from '@components/profile_picture';
import {BOTTOM_TAB_PROFILE_PHOTO_SIZE, BOTTOM_TAB_STATUS_SIZE} from '@constants/view';
import {observeCurrentUser} from '@queries/servers/user';

import type {WithDatabaseArgs} from '@typings/database/database';
import type UserModel from '@typings/database/models/servers/user';

export const Account = ({currentUser}: {currentUser?: UserModel}) => (
    <ProfilePicture
        testID='account-profile-picture'
        author={currentUser}
        showStatus={true}
        size={BOTTOM_TAB_PROFILE_PHOTO_SIZE}
        statusSize={BOTTOM_TAB_STATUS_SIZE}
    />
);

const withCurrentUser = withObservables([], ({database}: WithDatabaseArgs) => ({
    currentUser: observeCurrentUser(database),
}));

export default withDatabase(withCurrentUser(Account));
