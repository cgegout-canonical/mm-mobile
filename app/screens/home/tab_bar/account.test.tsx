// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {BOTTOM_TAB_PROFILE_PHOTO_SIZE, BOTTOM_TAB_STATUS_SIZE} from '@constants/view';
import {renderWithEverything, renderWithIntl} from '@test/intl-test-helper';
import TestHelper from '@test/test_helper';

import {Account, default as AccountWithDatabaseObservable} from './account';

import type Database from '@nozbe/watermelondb/Database';

jest.mock('@components/profile_picture', () => 'ProfilePicture');

const currentUser = TestHelper.fakeUserModel({
    id: 'user1',
    username: 'testuser',
});

describe('Account', () => {
    it('should render ProfilePicture with correct props', () => {
        const {getByTestId} = renderWithIntl(
            <Account
                currentUser={currentUser}
            />,
        );

        const profilePicture = getByTestId('account-profile-picture');

        expect(profilePicture.props.author).toEqual(expect.objectContaining({id: 'user1', username: 'testuser'}));
        expect(profilePicture.props.showStatus).toBe(true);
        expect(profilePicture.props.size).toBe(BOTTOM_TAB_PROFILE_PHOTO_SIZE);
        expect(profilePicture.props.statusSize).toBe(BOTTOM_TAB_STATUS_SIZE);
    });
});

describe('Account with database observable', () => {
    let database: Database;

    beforeAll(async () => {
        const server = await TestHelper.setupServerDatabase();
        database = server.database;
    });

    it('should render with the correct fake user when observing data from the database', () => {
        const wrapper = renderWithEverything(
            <AccountWithDatabaseObservable/>, {database});

        const profilePicture = wrapper.getByTestId('account-profile-picture');

        expect(profilePicture.props.author.email).toContain('@simulator.amazonses.com');
    });
});
