// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {fireEvent} from '@testing-library/react-native';
import React from 'react';
import {DeviceEventEmitter} from 'react-native';

import {Navigation, Preferences, Screens} from '@constants';
import {navigateToScreen} from '@screens/navigation';
import {renderWithIntl} from '@test/intl-test-helper';
import TestHelper from '@test/test_helper';

import AccountOptions from './index';

jest.mock('./custom_status', () => 'CustomStatus');
jest.mock('./logout', () => 'Logout');
jest.mock('./settings', () => 'Settings');
jest.mock('./user_presence', () => 'UserPresence');
jest.mock('./your_profile', () => 'YourProfile');
jest.mock('@screens/navigation', () => ({navigateToScreen: jest.fn()}));

it('opens workspace and keeps search, mentions and saved messages available from Profile', () => {
    const listener = jest.fn();
    const subscription = DeviceEventEmitter.addListener(Navigation.NAVIGATE_TO_TAB, listener);
    try {
        const {getByTestId} = renderWithIntl(
            <AccountOptions
                user={TestHelper.fakeUserModel({id: 'my-id'})}
                theme={Preferences.THEMES.denim}
                enableCustomUserStatuses={false}
                isTablet={false}
            />,
        );
        fireEvent.press(getByTestId('account.workspace.option'));
        expect(navigateToScreen).toHaveBeenCalledWith(Screens.WORKSPACE);
        fireEvent.press(getByTestId('account.search.option'));
        fireEvent.press(getByTestId('account.mentions.option'));
        fireEvent.press(getByTestId('account.saved_messages.option'));
        expect(listener.mock.calls).toEqual([[{screen: Screens.SEARCH}], [{screen: Screens.MENTIONS}], [{screen: Screens.SAVED_MESSAGES}]]);
    } finally {
        subscription.remove();
    }
});
