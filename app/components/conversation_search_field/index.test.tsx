// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {fireEvent} from '@testing-library/react-native';
import React from 'react';

import {Screens} from '@constants';
import {navigateToScreen} from '@screens/navigation';
import {renderWithIntlAndTheme} from '@test/intl-test-helper';

import ConversationSearchField from './index';

jest.mock('@screens/navigation', () => ({navigateToScreen: jest.fn()}));

it('opens the full conversation finder independently of unread membership', () => {
    const {getByRole} = renderWithIntlAndTheme(<ConversationSearchField/>);
    fireEvent.press(getByRole('button', {name: 'Search people and channels'}));
    expect(navigateToScreen).toHaveBeenCalledWith(Screens.FIND_CHANNELS, expect.objectContaining({theme: expect.anything()}));
});
