// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {StyleSheet, Text} from 'react-native';

import CallbackStore from '@store/callback_store';
import {renderWithIntlAndTheme} from '@test/intl-test-helper';

import Table from './index';

jest.mock('@screens/navigation', () => ({
    navigateBack: jest.fn(),
}));

describe('Table screen', () => {
    afterEach(() => {
        CallbackStore.removeCallback();
    });

    it('should keep Android flex tables on flex:1', () => {
        CallbackStore.setCallback(() => <Text>{'cell'}</Text>);

        const {getByTestId} = renderWithIntlAndTheme(
            <Table
                renderAsFlex={true}
                width={576}
            />,
        );

        expect(StyleSheet.flatten(getByTestId('table.scroll_view').props.contentContainerStyle)).toEqual({
            flex: 1,
        });
    });

    it('should keep the explicit width for non-flex tables', () => {
        CallbackStore.setCallback(() => <Text>{'cell'}</Text>);

        const {getByTestId} = renderWithIntlAndTheme(
            <Table
                renderAsFlex={false}
                width={1536}
            />,
        );

        expect(StyleSheet.flatten(getByTestId('table.scroll_view').props.contentContainerStyle)).toEqual({
            width: 1536,
        });
    });
});
